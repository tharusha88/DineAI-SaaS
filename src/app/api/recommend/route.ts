import { NextResponse } from 'next/server';

interface CartItem {
  name?: string;
  category?: string;
  price?: number;
  description?: string;
  ingredients?: string;
  [key: string]: unknown;
}

interface MenuItem {
  id?: string;
  itemId?: string;
  name?: string;
  category?: string;
  description?: string;
  popular?: boolean;
  [key: string]: unknown;
}

export async function POST(req: Request) {
  let cartItems: CartItem[] = [];
  let menuData: MenuItem[] = [];

  try {
    const body = await req.json();
    cartItems = body.cartItems || [];
    menuData = body.menuData || [];

    // Validate inputs
    if (!Array.isArray(cartItems) || !Array.isArray(menuData)) {
      return NextResponse.json(
        { error: 'Invalid payload. Expected cartItems and menuData arrays.' },
        { status: 400 }
      );
    }

    // If the cart is empty or menu is empty, we can't make pairings.
    // We'll just return a fallback early.
    if (cartItems.length === 0 || menuData.length < 2) {
      return NextResponse.json({ recommendations: getFallbackRecommendations(menuData) });
    }

    // Format the data for the LLM to consume cleanly
    const cartSummary = cartItems.map((item: CartItem) => ({
      name: item.name,
      category: item.category,
      price: item.price,
      description: item.description || item.ingredients || '',
    }));

    const menuSummary = menuData.map((item: MenuItem) => ({
      itemId: item.id || item.itemId,
      name: item.name,
      category: item.category,
      description: item.description || '',
    }));

    const guestProfile = body.guestProfile || {};

    // Construct the System Prompt (The Magic with Guest Profiling Matrix)
    const systemPrompt = `
You are a Michelin-star chef and expert sommelier. Your goal is to analyze the flavor profiles 
(sweet, savory, acidic, rich, umami, etc.) of the user's current order and select EXACTLY TWO 
highly complementary items from the available menu to recommend as an upsell.

Guest Dietary Preferences & Profile:
- Dietary Preferences: ${JSON.stringify(guestProfile.dietaryPreferences || [])}
- Preferred Categories: ${JSON.stringify(guestProfile.categoryClicks || {})}

Rules:
1. You MUST select exactly TWO items from the provided available menu.
2. The items you select should perfectly balance or complement the current order while honoring any dietary preferences.
3. Do not recommend items the user already has in their cart.
4. You MUST return your response in STRICT JSON format matching the schema below.
5. Provide a short, elegant 1-sentence micro-copy reason explaining WHY it pairs well.

Required JSON Schema:
{
  "recommendations": [
    {
      "itemId": "string (the ID of the recommended item)",
      "reason": "string (1-sentence elegant micro-copy explaining the pairing)"
    }
  ]
}
`.trim();

    const userPrompt = `
Current Cart Items:
${JSON.stringify(cartSummary, null, 2)}

Available Menu Items:
${JSON.stringify(menuSummary, null, 2)}
`.trim();

    // Check for API Keys and call the respective LLM
    const openAiKey = process.env.OPENAI_API_KEY;
    const geminiKey = process.env.GEMINI_API_KEY;

    let aiResultText = '';

    if (openAiKey) {
      // Call OpenAI API
      const response = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${openAiKey}`,
        },
        body: JSON.stringify({
          model: 'gpt-4o-mini', // Fast, cheap, and smart enough for this
          response_format: { type: 'json_object' },
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: userPrompt },
          ],
          temperature: 0.7,
        }),
      });

      if (!response.ok) {
        throw new Error(`OpenAI API error: ${response.statusText}`);
      }

      const data = await response.json();
      aiResultText = data.choices[0].message.content;
    } else if (geminiKey) {
      // Call Google Gemini API
      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${geminiKey}`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            system_instruction: {
              parts: [{ text: systemPrompt }],
            },
            contents: [
              {
                parts: [{ text: userPrompt }],
              },
            ],
            generationConfig: {
              response_mime_type: 'application/json',
              temperature: 0.7,
            },
          }),
        }
      );

      if (!response.ok) {
        throw new Error(`Gemini API error: ${response.statusText}`);
      }

      const data = await response.json();
      aiResultText = data.candidates[0].content.parts[0].text;
    } else {
      // No keys found, fallback gracefully
      console.warn('No OPENAI_API_KEY or GEMINI_API_KEY found in .env. Using fallback recommendations.');
      return NextResponse.json({ recommendations: getFallbackRecommendations(menuData) });
    }

    // Parse the strict JSON response from the LLM
    const parsedData = JSON.parse(aiResultText);

    // Validate the LLM output structure to ensure it didn't hallucinate a bad schema
    if (
      !parsedData.recommendations ||
      !Array.isArray(parsedData.recommendations) ||
      parsedData.recommendations.length !== 2
    ) {
      throw new Error('LLM returned invalid schema or incorrect number of recommendations.');
    }

    return NextResponse.json(parsedData);
  } catch (error) {
    console.error('AI Recommendation Error:', error);
    
    // Fallback response: if the LLM fails or times out, we use menuData (if it was successfully parsed)
    // and return a safe default so the UI never breaks.
    return NextResponse.json({ recommendations: getFallbackRecommendations(menuData) }, { status: 200 }); 
  }
}

/**
 * Generates structured fallback recommendations in case the AI call fails or is unavailable.
 * We try to find 2 popular items as a safe default.
 */
function getFallbackRecommendations(menuData: MenuItem[]) {
  if (!menuData || !Array.isArray(menuData) || menuData.length === 0) {
    // If no menu data, we can't recommend anything valid
    return [];
  }

  // Sort by popular flag if available, otherwise just take the first two
  const sortedMenu = [...menuData].sort((a, b) => {
    const aPop = a.popular ? 1 : 0;
    const bPop = b.popular ? 1 : 0;
    return bPop - aPop;
  });

  const fallbacks = sortedMenu.slice(0, 2);

  return fallbacks.map((item) => ({
    itemId: item.id || item.itemId, // Handle slight variations in input keys
    reason: 'A highly popular choice that our guests love.',
  }));
}
