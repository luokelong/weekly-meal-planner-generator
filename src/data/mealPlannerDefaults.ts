import type {
  DayMeals,
  EnabledSlots,
  ExtraBlankLines,
  GroceryCategory,
  GroceryItem,
  LayoutMode,
  MealPlannerFormState,
  MealSlotKey,
  PaperSize,
  ThemeId,
} from '../types/print';

export const TOOL_TITLE = 'Weekly Meal Planner Generator';
export const TOOL_SUBTITLE = '7-day meal schedule & auto-sorted grocery list';
export const TOOL_SLUG = 'weekly-meal-planner-generator';

export const MAX_TITLE_LENGTH = 60;
export const MAX_MEAL_TEXT_LENGTH = 90;
export const MAX_GROCERY_NAME_LENGTH = 60;
export const MAX_GROCERY_ITEMS = 60;

export interface MealSlotMeta {
  key: MealSlotKey;
  label: string;
  shortLabel: string;
  placeholder: string;
}

export const MEAL_SLOTS: MealSlotMeta[] = [
  {
    key: 'breakfast',
    label: 'Breakfast',
    shortLabel: 'Breakfast',
    placeholder: 'e.g., Greek yogurt with berries',
  },
  {
    key: 'lunch',
    label: 'Lunch',
    shortLabel: 'Lunch',
    placeholder: 'e.g., Mediterranean chicken bowl',
  },
  {
    key: 'dinner',
    label: 'Dinner',
    shortLabel: 'Dinner',
    placeholder: 'e.g., Herb-roasted salmon & broccoli',
  },
  {
    key: 'snacks',
    label: 'Snacks',
    shortLabel: 'Snacks',
    placeholder: 'e.g., Apple slices & almond butter',
  },
];

export interface GroceryCategoryMeta {
  key: GroceryCategory;
  label: string;
}

export const GROCERY_CATEGORIES: GroceryCategoryMeta[] = [
  { key: 'produce', label: 'Produce' },
  { key: 'dairy', label: 'Dairy' },
  { key: 'meat', label: 'Meat' },
  { key: 'pantry', label: 'Pantry' },
  { key: 'household', label: 'Household' },
];

export const EXTRA_BLANK_OPTIONS: ExtraBlankLines[] = [0, 4, 6, 10];

const VALID_THEME_IDS = new Set<ThemeId>([
  'ink-saver',
  'farmhouse-kitchen',
  'fresh-market',
  'bistro-classic',
]);

const VALID_CATEGORIES = new Set<GroceryCategory>(
  GROCERY_CATEGORIES.map((c) => c.key)
);

const VALID_EXTRA_BLANKS = new Set<ExtraBlankLines>(EXTRA_BLANK_OPTIONS);

const WEEKDAY_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;
const WEEKDAY_LONG = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
] as const;
const MONTH_SHORT = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
] as const;

function pad2(n: number): string {
  return n < 10 ? `0${n}` : String(n);
}

export function formatIsoDate(date: Date): string {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

export function parseIsoDate(iso: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso.trim());
  if (!match) {
    return null;
  }
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const dt = new Date(year, month - 1, day);
  if (
    dt.getFullYear() !== year ||
    dt.getMonth() !== month - 1 ||
    dt.getDate() !== day
  ) {
    return null;
  }
  return dt;
}

export function getDefaultWeekStartDate(): string {
  const now = new Date();
  const dayOfWeek = now.getDay(); // 0 = Sun, 1 = Mon ...
  const diffToMonday = dayOfWeek === 0 ? 1 : 1 - dayOfWeek;
  const monday = new Date(now.getFullYear(), now.getMonth(), now.getDate() + diffToMonday);
  return formatIsoDate(monday);
}

export interface WeekDayInfo {
  index: number;
  weekdayShort: string;
  weekdayLong: string;
  dateShort: string;
  dayNumber: string;
}

export function getWeekDays(weekStartDate: string): WeekDayInfo[] {
  const parsed = parseIsoDate(weekStartDate) ?? parseIsoDate(getDefaultWeekStartDate())!;
  return Array.from({ length: 7 }, (_, index) => {
    const d = new Date(parsed.getFullYear(), parsed.getMonth(), parsed.getDate() + index);
    return {
      index,
      weekdayShort: WEEKDAY_SHORT[d.getDay()],
      weekdayLong: WEEKDAY_LONG[d.getDay()],
      dateShort: `${MONTH_SHORT[d.getMonth()]} ${d.getDate()}`,
      dayNumber: String(d.getDate()),
    };
  });
}

export function formatWeekRange(weekStartDate: string): string {
  const parsed = parseIsoDate(weekStartDate);
  if (!parsed) {
    return '7-Day Weekly Schedule';
  }
  const end = new Date(parsed.getFullYear(), parsed.getMonth(), parsed.getDate() + 6);
  const startMonth = MONTH_SHORT[parsed.getMonth()];
  const endMonth = MONTH_SHORT[end.getMonth()];
  if (parsed.getFullYear() === end.getFullYear()) {
    if (parsed.getMonth() === end.getMonth()) {
      return `${startMonth} ${parsed.getDate()} – ${end.getDate()}, ${end.getFullYear()}`;
    }
    return `${startMonth} ${parsed.getDate()} – ${endMonth} ${end.getDate()}, ${end.getFullYear()}`;
  }
  return `${startMonth} ${parsed.getDate()}, ${parsed.getFullYear()} – ${endMonth} ${end.getDate()}, ${end.getFullYear()}`;
}

export function createEmptyDayMeals(): DayMeals {
  return {
    breakfast: '',
    lunch: '',
    dinner: '',
    snacks: '',
  };
}

export const SAMPLE_MEALS: DayMeals[] = [
  {
    breakfast: 'Overnight oats with blueberries',
    lunch: 'Turkey & avocado sourdough wrap',
    dinner: 'Lemon herb salmon & roasted broccoli',
    snacks: 'Honeycrisp apple & almonds',
  },
  {
    breakfast: 'Greek yogurt parfait & granola',
    lunch: 'Leftover salmon quinoa bowl',
    dinner: 'Chicken fajita skillet with peppers',
    snacks: 'Carrots & roasted red pepper hummus',
  },
  {
    breakfast: 'Spinach & feta scrambled eggs',
    lunch: 'Tomato basil soup & grilled cheese',
    dinner: 'Garlic butter shrimp pasta',
    snacks: 'Clementines & sharp cheddar',
  },
  {
    breakfast: 'Avocado toast with poached egg',
    lunch: 'Mediterranean chickpea salad',
    dinner: 'Sheet-pan honey mustard chicken',
    snacks: 'Mixed berries & cottage cheese',
  },
  {
    breakfast: 'Banana peanut butter smoothie',
    lunch: 'Chicken & greens harvest salad',
    dinner: 'Homemade Margherita flatbread pizza',
    snacks: 'Sea salt popcorn',
  },
  {
    breakfast: 'Buttermilk pancakes & maple syrup',
    lunch: 'Pesto mozzarella panini',
    dinner: 'Slow-cooked beef chili & cornbread',
    snacks: 'Grapes & dark chocolate squares',
  },
  {
    breakfast: 'Veggie omelet & toasted English muffin',
    lunch: 'Warm chili bowl & side greens',
    dinner: 'Roast chicken, potatoes & green beans',
    snacks: 'Trail mix & pear slices',
  },
];

export const SAMPLE_GROCERIES: GroceryItem[] = [
  { id: 'g-1', name: 'Baby spinach (1 large tub)', category: 'produce' },
  { id: 'g-2', name: 'Broccoli crowns (2 heads)', category: 'produce' },
  { id: 'g-3', name: 'Bell peppers (3 assorted)', category: 'produce' },
  { id: 'g-4', name: 'Avocados (3 ripe) & lemons (2)', category: 'produce' },
  { id: 'g-5', name: 'Blueberries & Honeycrisp apples', category: 'produce' },
  { id: 'g-6', name: 'Plain Greek yogurt (32 oz)', category: 'dairy' },
  { id: 'g-7', name: 'Pasture-raised eggs (1 dozen)', category: 'dairy' },
  { id: 'g-8', name: 'Crumbled feta & fresh mozzarella', category: 'dairy' },
  { id: 'g-9', name: 'Atlantic salmon fillets (1.5 lb)', category: 'meat' },
  { id: 'g-10', name: 'Boneless chicken breasts (2 lb)', category: 'meat' },
  { id: 'g-11', name: 'Peeled raw shrimp (1 lb)', category: 'meat' },
  { id: 'g-12', name: 'Sourdough loaf & flatbreads', category: 'pantry' },
  { id: 'g-13', name: 'Rolled oats, quinoa & penne pasta', category: 'pantry' },
  { id: 'g-14', name: 'Olive oil, canned chickpeas & salsa', category: 'pantry' },
  { id: 'g-15', name: 'Parchment paper & dish soap', category: 'household' },
];

export function createDefaultFormState(): MealPlannerFormState {
  return {
    title: 'Weekly Meal Plan',
    weekStartDate: getDefaultWeekStartDate(),
    layoutMode: 'combined',
    paperSize: 'letter',
    themeId: 'ink-saver',
    enabledSlots: {
      breakfast: true,
      lunch: true,
      dinner: true,
      snacks: true,
    },
    meals: SAMPLE_MEALS.map((day) => ({ ...day })),
    groceries: SAMPLE_GROCERIES.map((item) => ({ ...item })),
    extraBlankLines: 4,
  };
}

export function createBlankTemplateState(
  current: MealPlannerFormState
): MealPlannerFormState {
  return {
    ...current,
    meals: Array.from({ length: 7 }, () => createEmptyDayMeals()),
    groceries: [],
    extraBlankLines: 10,
  };
}

export function sanitizeMealPlannerState(
  raw: Record<string, unknown>,
  defaults: MealPlannerFormState
): MealPlannerFormState {
  const title =
    typeof raw.title === 'string'
      ? raw.title.slice(0, MAX_TITLE_LENGTH)
      : defaults.title;

  const weekStartDate =
    typeof raw.weekStartDate === 'string' && parseIsoDate(raw.weekStartDate) !== null
      ? raw.weekStartDate
      : defaults.weekStartDate;

  const layoutMode: LayoutMode =
    raw.layoutMode === 'combined' || raw.layoutMode === 'two-page'
      ? raw.layoutMode
      : defaults.layoutMode;

  const paperSize: PaperSize =
    raw.paperSize === 'letter' || raw.paperSize === 'a4'
      ? raw.paperSize
      : defaults.paperSize;

  const themeId: ThemeId =
    typeof raw.themeId === 'string' && VALID_THEME_IDS.has(raw.themeId as ThemeId)
      ? (raw.themeId as ThemeId)
      : defaults.themeId;

  const rawSlots =
    raw.enabledSlots && typeof raw.enabledSlots === 'object' && !Array.isArray(raw.enabledSlots)
      ? (raw.enabledSlots as Record<string, unknown>)
      : null;

  const enabledSlots: EnabledSlots = {
    breakfast:
      typeof rawSlots?.breakfast === 'boolean'
        ? rawSlots.breakfast
        : defaults.enabledSlots.breakfast,
    lunch:
      typeof rawSlots?.lunch === 'boolean'
        ? rawSlots.lunch
        : defaults.enabledSlots.lunch,
    dinner:
      typeof rawSlots?.dinner === 'boolean'
        ? rawSlots.dinner
        : defaults.enabledSlots.dinner,
    snacks:
      typeof rawSlots?.snacks === 'boolean'
        ? rawSlots.snacks
        : defaults.enabledSlots.snacks,
  };

  // Guarantee at least one slot stays enabled
  if (
    !enabledSlots.breakfast &&
    !enabledSlots.lunch &&
    !enabledSlots.dinner &&
    !enabledSlots.snacks
  ) {
    enabledSlots.dinner = true;
  }

  let meals: DayMeals[] = defaults.meals.map((d) => ({ ...d }));
  if (Array.isArray(raw.meals) && raw.meals.length === 7) {
    meals = raw.meals.map((entry, idx) => {
      const fallback = defaults.meals[idx] ?? createEmptyDayMeals();
      if (!entry || typeof entry !== 'object' || Array.isArray(entry)) {
        return { ...fallback };
      }
      const obj = entry as Record<string, unknown>;
      return {
        breakfast:
          typeof obj.breakfast === 'string'
            ? obj.breakfast.slice(0, MAX_MEAL_TEXT_LENGTH)
            : fallback.breakfast,
        lunch:
          typeof obj.lunch === 'string'
            ? obj.lunch.slice(0, MAX_MEAL_TEXT_LENGTH)
            : fallback.lunch,
        dinner:
          typeof obj.dinner === 'string'
            ? obj.dinner.slice(0, MAX_MEAL_TEXT_LENGTH)
            : fallback.dinner,
        snacks:
          typeof obj.snacks === 'string'
            ? obj.snacks.slice(0, MAX_MEAL_TEXT_LENGTH)
            : fallback.snacks,
      };
    });
  }

  let groceries: GroceryItem[] = defaults.groceries.map((g) => ({ ...g }));
  if (Array.isArray(raw.groceries)) {
    const cleaned: GroceryItem[] = [];
    for (let i = 0; i < raw.groceries.length && cleaned.length < MAX_GROCERY_ITEMS; i += 1) {
      const item = raw.groceries[i];
      if (!item || typeof item !== 'object' || Array.isArray(item)) {
        continue;
      }
      const obj = item as Record<string, unknown>;
      const name =
        typeof obj.name === 'string'
          ? obj.name.trim().slice(0, MAX_GROCERY_NAME_LENGTH)
          : '';
      const category = obj.category as GroceryCategory;
      if (!name || !VALID_CATEGORIES.has(category)) {
        continue;
      }
      const id =
        typeof obj.id === 'string' && obj.id.trim().length > 0
          ? obj.id.slice(0, 40)
          : `g-${i + 1}`;
      cleaned.push({ id, name, category });
    }
    groceries = cleaned;
  }

  const extraBlankLines: ExtraBlankLines =
    typeof raw.extraBlankLines === 'number' &&
    VALID_EXTRA_BLANKS.has(raw.extraBlankLines as ExtraBlankLines)
      ? (raw.extraBlankLines as ExtraBlankLines)
      : defaults.extraBlankLines;

  return {
    title,
    weekStartDate,
    layoutMode,
    paperSize,
    themeId,
    enabledSlots,
    meals,
    groceries,
    extraBlankLines,
  };
}

export function groupGroceriesByCategory(
  groceries: GroceryItem[]
): { category: GroceryCategory; label: string; items: GroceryItem[] }[] {
  return GROCERY_CATEGORIES.map((cat) => ({
    category: cat.key,
    label: cat.label,
    items: groceries.filter((item) => item.category === cat.key),
  }));
}
