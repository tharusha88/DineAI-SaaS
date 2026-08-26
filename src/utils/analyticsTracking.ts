/**
 * Frictionless Anonymous Personalization & Dietary Profiling Matrix
 * 
 * Tracks guest menu interactions, dietary filter toggles, click counts,
 * and category preferences locally without requiring user registration.
 */

export interface GuestProfileMatrix {
  guestToken: string;
  clickCounts: Record<string, number>; // itemId -> count
  categoryClicks: Record<string, number>; // category -> count
  dietaryPreferences: string[]; // e.g. ['Vegan', 'Spicy', 'Popular']
  lastInteraction: string;
}

const STORAGE_KEY = 'dineai_guest_profile';

export function getGuestProfile(): GuestProfileMatrix {
  if (typeof window === 'undefined') {
    return {
      guestToken: '',
      clickCounts: {},
      categoryClicks: {},
      dietaryPreferences: [],
      lastInteraction: new Date().toISOString(),
    };
  }

  const token = localStorage.getItem('dineai_guest_token') || 'anonymous_guest';
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        guestToken: token,
        clickCounts: parsed.clickCounts || {},
        categoryClicks: parsed.categoryClicks || {},
        dietaryPreferences: parsed.dietaryPreferences || [],
        lastInteraction: parsed.lastInteraction || new Date().toISOString(),
      };
    }
  } catch (e) {
    console.error('Error parsing guest profile matrix:', e);
  }

  return {
    guestToken: token,
    clickCounts: {},
    categoryClicks: {},
    dietaryPreferences: [],
    lastInteraction: new Date().toISOString(),
  };
}

export function trackItemClick(itemId: string, category?: string) {
  if (typeof window === 'undefined') return;

  const profile = getGuestProfile();
  profile.clickCounts[itemId] = (profile.clickCounts[itemId] || 0) + 1;
  if (category) {
    profile.categoryClicks[category] = (profile.categoryClicks[category] || 0) + 1;
  }
  profile.lastInteraction = new Date().toISOString();

  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(profile));
  } catch (e) {
    console.error('Error saving guest profile:', e);
  }
}

export function toggleDietaryPreference(pref: string) {
  if (typeof window === 'undefined') return;

  const profile = getGuestProfile();
  const exists = profile.dietaryPreferences.includes(pref);
  if (exists) {
    profile.dietaryPreferences = profile.dietaryPreferences.filter((p) => p !== pref);
  } else {
    profile.dietaryPreferences.push(pref);
  }

  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(profile));
  } catch (e) {
    console.error('Error updating dietary preference:', e);
  }
}
