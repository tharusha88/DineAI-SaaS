'use server';

import { createServerClient } from '@/utils/supabase/server';
import { revalidatePath } from 'next/cache';

export async function processOrderToKDS(
    cartItemId: string,
    itemId: string,
    quantity: number,
    itemCategory: string
) {
    try {
        const supabase = await createServerClient();

        // 1. Cooking Load Balancer (Time-Window Aggregation)
        // Check if an existing batch in cooking_batches exists for this item_id with status = 'pending' created within the last 30 seconds.
        const timeWindow = new Date(Date.now() - 30 * 1000).toISOString();

        const { data: existingBatch, error: findBatchError } = await supabase
            .from('cooking_batches')
            .select('id, total_quantity')
            .eq('item_id', itemId)
            .eq('status', 'pending')
            .gte('created_at', timeWindow)
            .order('created_at', { ascending: false })
            .limit(1)
            .maybeSingle();

        if (findBatchError) {
            console.error('Error finding existing cooking batch:', findBatchError);
            return { success: false, error: 'Failed to search cooking batches.' };
        }

        if (existingBatch) {
            // If found: Update that batch's total_quantity by adding the incoming quantity.
            const newQuantity = (existingBatch.total_quantity || 0) + quantity;
            const { error: updateBatchError } = await supabase
                .from('cooking_batches')
                .update({ total_quantity: newQuantity })
                .eq('id', existingBatch.id);

            if (updateBatchError) {
                console.error('Error updating cooking batch quantity:', updateBatchError);
                return { success: false, error: 'Failed to update cooking batch quantity.' };
            }

            // Update cart_items for this cartItemId to set batch_id to this batch's ID and change its status to 'ordered'.
            const { error: updateCartItemError } = await supabase
                .from('cart_items')
                .update({ batch_id: existingBatch.id, status: 'ordered' })
                .eq('id', cartItemId);

            if (updateCartItemError) {
                console.error('Error updating cart item batch association:', updateCartItemError);
                return { success: false, error: 'Failed to link cart item to existing batch.' };
            }
        } else {
            // If not found (Chef Routing Framework): Fetch all chefs from kitchen_staff where is_online = true.
            const { data: chefs, error: chefsError } = await supabase
                .from('kitchen_staff')
                .select('id, culinary_tags, current_queue_weight')
                .eq('is_online', true);

            if (chefsError) {
                console.error('Error fetching online chefs:', chefsError);
                return { success: false, error: 'Failed to retrieve kitchen staff details.' };
            }

            if (!chefs || chefs.length === 0) {
                return { success: false, error: 'No online chefs are currently available.' };
            }

            // Filter them to check if culinary_tags contains the itemCategory.
            let matchingChefs = chefs.filter(chef =>
                chef.culinary_tags && chef.culinary_tags.includes(itemCategory)
            );

            // If no chef matches the tag, fallback to all online chefs.
            if (matchingChefs.length === 0) {
                matchingChefs = chefs;
            }

            // From this pool, select the chef with the lowest current_queue_weight.
            matchingChefs.sort((a, b) => (a.current_queue_weight || 0) - (b.current_queue_weight || 0));
            const selectedChef = matchingChefs[0];

            // Create a new row in cooking_batches with status = 'pending', the initial total_quantity, and the selected chef_id.
            const { data: newBatch, error: createBatchError } = await supabase
                .from('cooking_batches')
                .insert({
                    item_id: itemId,
                    total_quantity: quantity,
                    chef_id: selectedChef.id,
                    status: 'pending'
                })
                .select('id')
                .single();

            if (createBatchError || !newBatch) {
                console.error('Error creating new cooking batch:', createBatchError);
                return { success: false, error: 'Failed to create new cooking batch.' };
            }

            // Increment that selected chef's current_queue_weight by 1 in kitchen_staff.
            const { error: incrementChefError } = await supabase
                .from('kitchen_staff')
                .update({ current_queue_weight: (selectedChef.current_queue_weight || 0) + 1 })
                .eq('id', selectedChef.id);

            if (incrementChefError) {
                console.error('Error incrementing chef queue weight:', incrementChefError);
                return { success: false, error: 'Failed to update chef workload queue.' };
            }

            // Update cart_items for this cartItemId to link it to the new batch_id and set its status to 'ordered'.
            const { error: updateCartItemError } = await supabase
                .from('cart_items')
                .update({ batch_id: newBatch.id, status: 'ordered' })
                .eq('id', cartItemId);

            if (updateCartItemError) {
                console.error('Error updating cart item with new batch ID:', updateCartItemError);
                return { success: false, error: 'Failed to link cart item to new batch.' };
            }
        }

        revalidatePath('/kds');
        return { success: true };
    } catch (err) {
        console.error('Unhandled error in processOrderToKDS:', err);
        return { success: false, error: 'An unexpected server error occurred.' };
    }
}

export async function completeCookingBatch(batchId: string, chefId: string) {
    try {
        const supabase = await createServerClient();

        // 1. Update the cooking_batches status to 'ready' for this batchId.
        const { error: updateBatchError } = await supabase
            .from('cooking_batches')
            .update({ status: 'ready' })
            .eq('id', batchId);

        if (updateBatchError) {
            console.error('Error updating cooking batch to ready:', updateBatchError);
            return { success: false, error: 'Failed to complete cooking batch.' };
        }

        // 2. Update all linked cart_items (where batch_id = batchId) status to 'served'.
        const { error: updateCartItemsError } = await supabase
            .from('cart_items')
            .update({ status: 'served' })
            .eq('batch_id', batchId);

        if (updateCartItemsError) {
            console.error('Error serving cart items linked to batch:', updateCartItemsError);
            return { success: false, error: 'Failed to update ordered items status.' };
        }

        // 3. Decrement that chef's current_queue_weight by 1 in kitchen_staff (ensure it never drops below 0).
        const { data: chef, error: chefError } = await supabase
            .from('kitchen_staff')
            .select('current_queue_weight')
            .eq('id', chefId)
            .maybeSingle();

        if (chefError) {
            console.error('Error fetching chef workload details:', chefError);
            return { success: false, error: 'Failed to check chef details.' };
        }

        if (chef) {
            const newWeight = Math.max(0, (chef.current_queue_weight || 0) - 1);
            const { error: updateChefError } = await supabase
                .from('kitchen_staff')
                .update({ current_queue_weight: newWeight })
                .eq('id', chefId);

            if (updateChefError) {
                console.error('Error updating chef workload queue weight:', updateChefError);
                return { success: false, error: 'Failed to update chef workload.' };
            }
        }

        revalidatePath('/kds');
        return { success: true };
    } catch (err) {
        console.error('Unhandled error in completeCookingBatch:', err);
        return { success: false, error: 'An unexpected server error occurred.' };
    }
}

export async function startCookingBatch(batchId: string) {
    try {
        const supabase = await createServerClient();
        const { error } = await supabase
            .from('cooking_batches')
            .update({ status: 'cooking' })
            .eq('id', batchId);

        if (error) {
            console.error('Error starting cooking batch:', error);
            return { success: false, error: 'Failed to start cooking batch.' };
        }

        revalidatePath('/kds');
        return { success: true };
    } catch (err) {
        console.error('Unhandled error in startCookingBatch:', err);
        return { success: false, error: 'An unexpected server error occurred.' };
    }
}
