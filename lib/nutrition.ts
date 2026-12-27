// Menu suggestions from what the customer has at home. Every number comes from the API.
import { ApiError, describeError, request } from "./api";

export type Goal = "mass" | "cut" | "maintain";
export type Targets = {
  goal: string;
  restingKcal: number;
  maintenanceKcal: number;
  kcal: number;
  floorKcal: number;
  floorApplied: boolean;
  proteinG: number;
  fatG: number;
  minFatG: number;
  carbsG: number;
};
export type Profile = {
  sex: "male" | "female";
  age: number;
  heightCm: number;
  weightKg: number;
  activity: "mostly_sitting" | "on_feet" | "physical";
  diet: "any" | "vegetarian" | "vegan";
  kosher: boolean;
  allergens: string[];
  excludedBasics: number[];
  goal: Goal | null;
  mealsPerDay: number | null;
};
export type ProfileInput = Omit<Profile, "goal" | "mealsPerDay"> & { declared: boolean };
export type Overview = {
  /** false while the feature is switched off or not open to this customer: the tab is hidden */
  available: boolean;
  consent: boolean;
  consentVersion: string;
  profile: Profile | null;
  targets: Partial<Record<Goal, Targets>>;
  remainingToday: number;
  dailyLimit: number;
};
export type Food = { id: number; name: string; category: string; role: string; basic: boolean; state: "raw" | "cooked" | "asis" };
export type Missing = { group: string; have: number; need: number; suggestions: Food[] };
export type Pantry = { items: Food[]; basics: { food: Food; checked: boolean }[]; ready: boolean; missing: Missing[] };
export type Item = {
  foodId: number | null;
  name: string;
  role: string;
  state: "raw" | "cooked" | "asis";
  grams: number;
  measure: string | null;
  kcal: number;
  protein: number;
};
export type Meal = { title: string; steps: string[]; items: Item[] };
export type Menu = {
  id: string;
  goal: Goal;
  target: Targets;
  totals: { kcal: number; protein: number; fat: number; carbs: number };
  onTarget: boolean;
  favorite: boolean;
  createdAt: string;
  meals: Meal[];
};
export type Shortage = { kind: string; reachableProteinG: number | null; targetProteinG: number; suggestions: Food[] };
export type MenuResult = { menu: Menu | null; shortage: Shortage | null };
export type RemoveReason = "once" | "never" | "ran_out";

const json = (method: string, body: unknown): RequestInit => ({ method, body: JSON.stringify(body) });
const BASE = "/me/nutrition";

export const nutritionApi = {
  overview: () => request<Overview>(BASE),
  consent: (version: string) => request<Overview>(`${BASE}/consent`, json("POST", { version })),
  saveProfile: (input: ProfileInput) => request<Overview>(`${BASE}/profile`, json("PUT", input)),
  search: (q: string, category?: string) =>
    request<Food[]>(`${BASE}/foods?${new URLSearchParams({ q, ...(category ? { category } : {}) })}`),
  requestFood: (text: string) => request<void>(`${BASE}/foods/request`, json("POST", { text })),
  pantry: () => request<Pantry>(`${BASE}/pantry`),
  savePantry: (foodIds: number[], excludedBasics: number[]) =>
    request<Pantry>(`${BASE}/pantry`, json("PUT", { foodIds, excludedBasics })),
  parse: (text: string) => request<{ matches: Food[]; unmatched: string[] }>(`${BASE}/pantry/parse`, json("POST", { text })),
  dislikes: () => request<Food[]>(`${BASE}/dislikes`),
  saveDislikes: (foodIds: number[]) => request<Food[]>(`${BASE}/dislikes`, json("PUT", { foodIds })),
  generate: (goal: Goal, meals: number) => request<MenuResult>(`${BASE}/generate`, json("POST", { goal, meals })),
  latest: () => request<MenuResult>(`${BASE}/plan`),
  swap: (planId: string, position: number) => request<MenuResult>(`${BASE}/plans/${planId}/meals/${position}/swap`, { method: "POST" }),
  remove: (planId: string, foodId: number, reason: RemoveReason) =>
    request<MenuResult>(`${BASE}/plans/${planId}/remove`, json("POST", { foodId, reason })),
  favorites: () => request<Menu[]>(`${BASE}/favorites`),
  setFavorite: (planId: string, favorite: boolean) => request<void>(`${BASE}/plans/${planId}/favorite`, json("PUT", { favorite })),
};

const MESSAGES: Record<string, string> = {
  daily_limit: "הגעתם למגבלת התפריטים להיום. אפשר להמשיך מחר. שינוי כמויות (\"לא אוהב\", \"נגמר לי\") עדיין עובד.",
  nutrition_busy: "יש עומס כרגע. נסו שוב בעוד דקה.",
  nutrition_failed: "לא הצלחנו להרכיב תפריט מהמצרכים האלה. נסו שוב, או הוסיפו עוד מצרכים.",
  nutrition_unavailable: "התזונה לא זמינה כרגע.",
  nutrition_age: "חישוב יעדים ותפריטים זמין מגיל 18.",
  pantry_not_enough: "חסרים עוד מצרכים כדי להרכיב תפריט.",
  meal_needs_swap: "בלי המצרך הזה יש ארוחה שכבר לא עובדת. אפשר להחליף אותה, או לבקש תפריט אחר.",
  cannot_rebalance: "בלי המצרך הזה אי אפשר להגיע לכמות מספקת. הוסיפו מצרכים או בקשו תפריט אחר.",
  menu_outdated: "התפריט כבר לא מתאים להגדרות שלכם. בנו תפריט חדש.",
  invalid_profile: "אחד הפרטים מחוץ לטווח. בדקו גיל, גובה ומשקל.",
  invalid_text: "הטקסט ארוך מדי או ריק.",
};

export function describeNutritionError(error: unknown): string {
  return (error instanceof ApiError && MESSAGES[error.code]) || describeError(error);
}

export const ALLERGENS: [string, string][] = [
  ["gluten", "גלוטן"],
  ["milk", "חלב"],
  ["egg", "ביצים"],
  ["fish", "דגים"],
  ["soy", "סויה"],
  ["peanut", "בוטנים"],
  ["tree_nuts", "אגוזים"],
  ["sesame", "שומשום"],
  ["mustard", "חרדל"],
  ["celery", "סלרי"],
  ["sulphite", "סולפיטים"],
  ["lupin", "תורמוס"],
  ["fava", "פול (G6PD)"],
];

export const CATEGORIES: [string, string][] = [
  ["PROTEIN", "חלבון"],
  ["CARB", "פחמימה"],
  ["PRODUCE", "ירקות ופירות"],
  ["FAT", "שומנים"],
  ["DAIRY", "מוצרי חלב"],
  ["PANTRY", "שימורים ורטבים"],
];

export const GROUP_NAMES: Record<string, string> = { PROTEIN: "מקור חלבון", CARB: "פחמימה", PRODUCE: "ירק או פרי", FAT: "מקור שומן" };

export const GOALS: { id: Goal; title: string; text: string }[] = [
  { id: "mass", title: "מסה", text: "מעט מעל מה שהגוף שורף, לבניית שריר" },
  { id: "cut", title: "חיטוב", text: "מעט מתחת, עם הרבה חלבון" },
  { id: "maintain", title: "שמירה", text: "בערך כמו שהגוף שורף" },
];

/** "לפני בישול" / "מבושל" when the food's name does not already say which. */
export function stateNote(item: { name: string; state: string; role: string }): string {
  // raw or cooked only changes the weight that matters for protein and starch sources
  if (item.state === "asis" || (item.role !== "P" && item.role !== "C") || /[(]|מבושל|יבש|לפני בישול/.test(item.name)) return "";
  return item.state === "raw" ? "לפני בישול" : "מבושל";
}
