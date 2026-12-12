export type PaperSize = 'letter' | 'a4';

export interface PaperConfig {
  id: PaperSize;
  shortLabel: string;
  label: string;
  widthPt: number;
  heightPt: number;
  marginPt: number;
}

export type ThemeId =
  | 'ink-saver'
  | 'farmhouse-kitchen'
  | 'fresh-market'
  | 'bistro-classic';

export interface ThemeOption {
  id: ThemeId;
  name: string;
  description: string;
  isPro: boolean;
  swatchClasses: [string, string, string];
}

export type LayoutMode = 'combined' | 'two-page';

export type MealSlotKey = 'breakfast' | 'lunch' | 'dinner' | 'snacks';

export type GroceryCategory =
  | 'produce'
  | 'dairy'
  | 'meat'
  | 'pantry'
  | 'household';

export type ExtraBlankLines = 0 | 4 | 6 | 10;

export type DayMeals = Record<MealSlotKey, string>;

export type EnabledSlots = Record<MealSlotKey, boolean>;

export interface GroceryItem {
  id: string;
  name: string;
  category: GroceryCategory;
}

export interface MealPlannerFormState extends Record<string, unknown> {
  title: string;
  weekStartDate: string;
  layoutMode: LayoutMode;
  paperSize: PaperSize;
  themeId: ThemeId;
  enabledSlots: EnabledSlots;
  meals: DayMeals[];
  groceries: GroceryItem[];
  extraBlankLines: ExtraBlankLines;
}

export type HostTier = 'free' | 'pro';

export interface HostContext {
  tier: HostTier;
  remainingQuota: number;
}

export interface ExportMeta {
  pageSize: PaperSize;
  widthPt: number;
  heightPt: number;
  filename: string;
  isProTheme: boolean;
}

export interface ExportPayload extends ExportMeta {
  svgs: string[];
}

export type ExportMode = 'ios' | 'android' | 'iframe' | 'standalone';

export interface ExportResult {
  mode: ExportMode;
  pageCount: number;
  totalBytes: number;
  payload: ExportPayload;
}

export interface ToastNotice {
  id: number;
  title: string;
  detail: string;
  tone: 'success' | 'info' | 'error';
}
