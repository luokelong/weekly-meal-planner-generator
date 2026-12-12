import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Calendar,
  ChevronLeft,
  ChevronRight,
  Download,
  Lock,
  Plus,
  X,
} from 'lucide-react';
import { WorkspaceLayout } from './components/WorkspaceLayout';
import { MealPlannerCanvas, THEME_OPTIONS } from './components/MealPlannerCanvas';
import type {
  GroceryCategory,
  HostContext,
  HostTier,
  LayoutMode,
  MealPlannerFormState,
  MealSlotKey,
  PaperSize,
  ToastNotice,
} from './types/print';
import {
  DEFAULT_HOST_CONTEXT,
  PAPER_CONFIGS,
  exportSvgStream,
  formatBytes,
  isStandaloneWindow,
  subscribeHostInit,
} from './utils/printBridge';
import { buildStorageKey, usePersistedFormState } from './utils/formStorage';
import {
  EXTRA_BLANK_OPTIONS,
  GROCERY_CATEGORIES,
  MAX_GROCERY_ITEMS,
  MAX_GROCERY_NAME_LENGTH,
  MAX_MEAL_TEXT_LENGTH,
  MAX_TITLE_LENGTH,
  MEAL_SLOTS,
  TOOL_SLUG,
  TOOL_SUBTITLE,
  TOOL_TITLE,
  createBlankTemplateState,
  createDefaultFormState,
  createEmptyDayMeals,
  formatWeekRange,
  getWeekDays,
  groupGroceriesByCategory,
  sanitizeMealPlannerState,
} from './data/mealPlannerDefaults';

const FORM_STORAGE_KEY = buildStorageKey(TOOL_SLUG, 1);

function toSafeFilename(rawTitle: string): string {
  const slug = rawTitle
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
  return `${slug || TOOL_SLUG}.pdf`;
}

export default function App() {
  const defaultFormState = useMemo(() => createDefaultFormState(), []);
  const [formState, setFormState] = usePersistedFormState<MealPlannerFormState>(
    FORM_STORAGE_KEY,
    defaultFormState,
    sanitizeMealPlannerState
  );

  const {
    title,
    weekStartDate,
    layoutMode,
    paperSize,
    themeId,
    enabledSlots,
    meals,
    groceries,
    extraBlankLines,
  } = formState;

  const pageCount = layoutMode === 'two-page' ? 2 : 1;

  // Ephemeral UI state (never persisted to localStorage)
  const [activeDayIndex, setActiveDayIndex] = useState<number>(0);
  const [newGroceryName, setNewGroceryName] = useState<string>('');
  const [newGroceryCategory, setNewGroceryCategory] =
    useState<GroceryCategory>('produce');

  const [hostContext, setHostContext] = useState<HostContext>(DEFAULT_HOST_CONTEXT);
  const showDevTierToggle = useMemo(
    () => import.meta.env.DEV && isStandaloneWindow(),
    []
  );
  const [devTierOverride, setDevTierOverride] = useState<HostTier | null>(null);
  const [toast, setToast] = useState<ToastNotice | null>(null);

  const svgRefs = useRef<(SVGSVGElement | null)[]>([]);
  const toastTimerRef = useRef<number | null>(null);

  const updateFormField = useCallback(
    <K extends keyof MealPlannerFormState>(
      field: K,
      value: MealPlannerFormState[K]
    ) => {
      setFormState((prev) =>
        prev[field] === value ? prev : { ...prev, [field]: value }
      );
    },
    [setFormState]
  );

  useEffect(() => {
    return subscribeHostInit((incoming) => {
      setHostContext(incoming);
    });
  }, []);

  // Keep ref array trimmed cleanly when pageCount changes (1-page vs 2-page)
  useEffect(() => {
    svgRefs.current.length = pageCount;
  }, [pageCount]);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const showToast = useCallback((notice: Omit<ToastNotice, 'id'>) => {
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    setToast({ id: Date.now(), ...notice });
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
      toastTimerRef.current = null;
    }, 5500);
  }, []);

  const dismissToast = useCallback(() => {
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
      toastTimerRef.current = null;
    }
    setToast(null);
  }, []);

  const handleRegisterSvg = useCallback(
    (pageIndex: number, el: SVGSVGElement | null) => {
      svgRefs.current[pageIndex] = el;
    },
    []
  );

  const handleReset = useCallback(() => {
    setFormState(createDefaultFormState());
    setActiveDayIndex(0);
    setNewGroceryName('');
    showToast({
      tone: 'info',
      title: 'Sample planner restored',
      detail: 'Restored sample 7-day meals, auto-sorted groceries, US Letter, and Ink Saver theme.',
    });
  }, [setFormState, showToast]);

  const handleBlankTemplate = useCallback(() => {
    setFormState((prev) => createBlankTemplateState(prev));
    showToast({
      tone: 'info',
      title: 'Blank template ready',
      detail: 'Cleared meals and grocery items while keeping categorized write-in checkboxes.',
    });
  }, [setFormState, showToast]);

  const handleToggleSlot = useCallback(
    (slotKey: MealSlotKey) => {
      setFormState((prev) => {
        const currentlyOn = prev.enabledSlots[slotKey];
        const activeCount = MEAL_SLOTS.filter((s) => prev.enabledSlots[s.key]).length;
        if (currentlyOn && activeCount <= 1) {
          showToast({
            tone: 'info',
            title: 'At least one meal slot required',
            detail: 'Keep one or more meal slots active to display the 7-day schedule.',
          });
          return prev;
        }
        return {
          ...prev,
          enabledSlots: {
            ...prev.enabledSlots,
            [slotKey]: !currentlyOn,
          },
        };
      });
    },
    [setFormState, showToast]
  );

  const handleUpdateMeal = useCallback(
    (dayIdx: number, slotKey: MealSlotKey, value: string) => {
      const clipped = value.slice(0, MAX_MEAL_TEXT_LENGTH);
      setFormState((prev) => {
        const nextMeals = prev.meals.map((day, i) =>
          i === dayIdx ? { ...day, [slotKey]: clipped } : day
        );
        return { ...prev, meals: nextMeals };
      });
    },
    [setFormState]
  );

  const handleClearActiveDay = useCallback(() => {
    setFormState((prev) => ({
      ...prev,
      meals: prev.meals.map((day, i) =>
        i === activeDayIndex ? createEmptyDayMeals() : day
      ),
    }));
  }, [activeDayIndex, setFormState]);

  const handleAddGrocery = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault();
      const trimmed = newGroceryName.trim().slice(0, MAX_GROCERY_NAME_LENGTH);
      if (!trimmed) {
        return;
      }
      if (groceries.length >= MAX_GROCERY_ITEMS) {
        showToast({
          tone: 'info',
          title: 'Grocery list limit reached',
          detail: `Up to ${MAX_GROCERY_ITEMS} items fit cleanly on a printable sheet.`,
        });
        return;
      }
      const nextItem = {
        id: `g-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        name: trimmed,
        category: newGroceryCategory,
      };
      setFormState((prev) => ({
        ...prev,
        groceries: [...prev.groceries, nextItem],
      }));
      setNewGroceryName('');
    },
    [groceries.length, newGroceryCategory, newGroceryName, setFormState, showToast]
  );

  const handleChangeGroceryCategory = useCallback(
    (id: string, category: GroceryCategory) => {
      setFormState((prev) => ({
        ...prev,
        groceries: prev.groceries.map((item) =>
          item.id === id ? { ...item, category } : item
        ),
      }));
    },
    [setFormState]
  );

  const handleRemoveGrocery = useCallback(
    (id: string) => {
      setFormState((prev) => ({
        ...prev,
        groceries: prev.groceries.filter((item) => item.id !== id),
      }));
    },
    [setFormState]
  );

  const handleClearGroceries = useCallback(() => {
    setFormState((prev) => ({
      ...prev,
      groceries: [],
    }));
  }, [setFormState]);

  const paper = PAPER_CONFIGS[paperSize];
  const activeTheme =
    THEME_OPTIONS.find((option) => option.id === themeId) ?? THEME_OPTIONS[0];
  const effectiveTier: HostTier =
    showDevTierToggle && devTierOverride !== null ? devTierOverride : hostContext.tier;
  const showProLock = activeTheme.isPro && effectiveTier === 'free';

  const weekDays = useMemo(() => getWeekDays(weekStartDate), [weekStartDate]);
  const weekRangeLabel = useMemo(
    () => formatWeekRange(weekStartDate),
    [weekStartDate]
  );
  const activeSlotMetas = useMemo(
    () => MEAL_SLOTS.filter((slot) => enabledSlots[slot.key]),
    [enabledSlots]
  );
  const groupedGroceries = useMemo(
    () => groupGroceriesByCategory(groceries).filter((g) => g.items.length > 0),
    [groceries]
  );

  const activeDayInfo = weekDays[activeDayIndex] ?? weekDays[0];
  const activeDayMeals = meals[activeDayIndex] ?? createEmptyDayMeals();
  const activeDayHasContent = activeSlotMetas.some(
    (s) => activeDayMeals[s.key].trim().length > 0
  );

  const handleExport = () => {
    const activeRefs = svgRefs.current.slice(0, pageCount);
    const result = exportSvgStream(activeRefs, {
      pageSize: paper.id,
      widthPt: paper.widthPt,
      heightPt: paper.heightPt,
      filename: toSafeFilename(title),
      isProTheme: activeTheme.isPro,
    });

    if (result.pageCount === 0) {
      showToast({
        tone: 'error',
        title: 'No printable vector sheets found',
        detail: 'Unable to serialize SVG stream from the preview stage.',
      });
      return;
    }

    const sizeLabel = formatBytes(result.totalBytes);
    const proFlag = activeTheme.isPro ? 'Pro theme' : 'Free theme';

    if (result.mode === 'standalone') {
      showToast({
        tone: 'success',
        title: 'Vector SVG stream generated',
        detail: `${result.pageCount} ${result.pageCount === 1 ? 'page' : 'pages'} · ${paper.shortLabel} · ${proFlag} · ${sizeLabel}`,
      });
    } else if (result.mode === 'iframe') {
      showToast({
        tone: 'info',
        title: 'Sent to PrintReady host',
        detail: `${result.pageCount} ${result.pageCount === 1 ? 'page' : 'pages'} · ${paper.shortLabel} · ${sizeLabel}`,
      });
    } else if (result.mode === 'android') {
      showToast({
        tone: 'info',
        title: 'Sent to Android print bridge',
        detail: `${result.pageCount} ${result.pageCount === 1 ? 'page' : 'pages'} · ${paper.shortLabel} · ${sizeLabel}`,
      });
    } else {
      showToast({
        tone: 'info',
        title: 'Sent to iOS print bridge',
        detail: `${result.pageCount} ${result.pageCount === 1 ? 'page' : 'pages'} · ${paper.shortLabel} · ${sizeLabel}`,
      });
    }
  };

  const headerActions = (
    <>
      <span className="text-xs font-medium text-slate-500 sm:hidden">Paper Size</span>

      <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
        {showDevTierToggle ? (
          <div
            role="group"
            aria-label="Simulate host tier"
            className="inline-flex items-center gap-0.5 p-1 bg-slate-200/70 sm:bg-slate-100 border border-slate-200/90 sm:border-slate-200/80 rounded-xl shrink-0"
          >
            {(['free', 'pro'] as const).map((tierValue) => {
              const active = effectiveTier === tierValue;
              return (
                <button
                  key={tierValue}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setDevTierOverride(tierValue)}
                  className={`min-h-[28px] sm:min-h-[30px] px-2.5 py-1 rounded-lg text-xs font-medium capitalize transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-slate-900 ${
                    active
                      ? 'bg-white text-slate-900 shadow-[0_1px_2px_rgba(15,23,42,0.08)]'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tierValue}
                </button>
              );
            })}
          </div>
        ) : null}

        {/* Paper Size Selector (top bar across desktop & mobile) */}
        <div
          role="group"
          aria-label="Paper size"
          className="inline-flex items-center gap-0.5 p-1 bg-slate-200/70 sm:bg-slate-100 border border-slate-200/90 sm:border-slate-200/80 rounded-xl shrink-0"
        >
          {(['letter', 'a4'] as PaperSize[]).map((sizeKey) => {
            const cfg = PAPER_CONFIGS[sizeKey];
            const isSelected = paperSize === sizeKey;
            return (
              <button
                key={sizeKey}
                type="button"
                aria-pressed={isSelected}
                onClick={() => updateFormField('paperSize', sizeKey)}
                className={`min-h-[28px] sm:min-h-[30px] px-2.5 sm:px-3 py-1 rounded-lg text-xs font-medium whitespace-nowrap transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-slate-900 ${
                  isSelected
                    ? 'bg-white text-slate-900 shadow-[0_1px_2px_rgba(15,23,42,0.08)]'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {cfg.shortLabel}
              </button>
            );
          })}
        </div>
      </div>
    </>
  );

  const primaryAction = (
    <button
      type="button"
      onClick={handleExport}
      className="w-full lg:w-auto min-h-[42px] lg:min-h-[40px] px-4 py-2 rounded-xl bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800 active:bg-slate-950 shadow-xs transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap touch-manipulation cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
    >
      {showProLock ? (
        <Lock className="w-4 h-4 text-slate-300 shrink-0" aria-hidden="true" />
      ) : (
        <Download className="w-4 h-4 text-slate-200 shrink-0" aria-hidden="true" />
      )}
      <span className="truncate">Download Vector PDF</span>
    </button>
  );

  const controls = (
    <>
      {/* 1. Schedule & Layout */}
      <section aria-labelledby="section-schedule" className="space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="section-schedule" className="text-xs font-semibold text-slate-900">
            1. Schedule &amp; Layout
          </h2>
          <div className="flex items-center gap-1.5 text-xs">
            <button
              type="button"
              onClick={handleBlankTemplate}
              className="font-medium text-slate-500 hover:text-slate-900 transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-slate-900 rounded px-1 py-0.5"
            >
              Blank Template
            </button>
            <span aria-hidden="true" className="text-slate-300">
              ·
            </span>
            <button
              type="button"
              onClick={handleReset}
              className="font-medium text-slate-400 hover:text-slate-900 transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-slate-900 rounded px-1 py-0.5"
            >
              Reset
            </button>
          </div>
        </div>

        {/* Planner Title */}
        <div className="space-y-1.5 min-w-0">
          <div className="flex items-center justify-between gap-2">
            <label htmlFor="planner-title" className="text-xs font-medium text-slate-700">
              Planner Title
            </label>
            <span className="text-[11px] text-slate-400 font-mono font-tabular">
              {title.length}/{MAX_TITLE_LENGTH}
            </span>
          </div>
          <input
            id="planner-title"
            type="text"
            value={title}
            maxLength={MAX_TITLE_LENGTH}
            onChange={(e) => updateFormField('title', e.target.value)}
            placeholder="Weekly Meal Plan"
            className="w-full min-w-0 min-h-[40px] px-3 py-2 text-base lg:text-sm text-slate-900 bg-slate-50/70 border border-slate-300 rounded-xl placeholder:text-slate-400 hover:border-slate-400 focus:bg-white focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10 focus:outline-none transition-colors"
          />
        </div>

        {/* Week Starting Date */}
        <div className="space-y-1.5 min-w-0">
          <div className="flex items-center justify-between gap-2 min-w-0">
            <label
              htmlFor="week-start-date"
              className="text-xs font-medium text-slate-700 shrink-0"
            >
              Week Starting Date
            </label>
            <span className="text-[11px] text-slate-500 font-tabular truncate min-w-0">
              {weekRangeLabel}
            </span>
          </div>
          <div className="relative w-full min-w-0">
            <input
              id="week-start-date"
              type="date"
              value={weekStartDate}
              onChange={(e) => {
                if (e.target.value) {
                  updateFormField('weekStartDate', e.target.value);
                }
              }}
              className="date-input-field h-[42px] lg:h-[40px] px-3 pr-10 py-0 text-base lg:text-sm text-slate-900 bg-slate-50/70 border border-slate-300 rounded-xl hover:border-slate-400 focus:bg-white focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10 focus:outline-none transition-colors font-tabular"
            />
            <Calendar
              className="date-input-custom-icon w-4 h-4 text-slate-500 pointer-events-none absolute right-3 top-1/2 -translate-y-1/2"
              aria-hidden="true"
            />
          </div>
        </div>

        {/* Page Layout Toggle */}
        <div className="space-y-1.5 min-w-0">
          <span className="text-xs font-medium text-slate-700 block">Page Layout</span>
          <div
            role="group"
            aria-label="Page layout mode"
            className="grid grid-cols-2 gap-1 p-1 bg-slate-100 border border-slate-200/80 rounded-xl"
          >
            {(
              [
                { id: 'combined', label: '1-Page Combined', sub: 'Tear-off strip' },
                { id: 'two-page', label: '2-Page Full Size', sub: '2 full sheets' },
              ] as { id: LayoutMode; label: string; sub: string }[]
            ).map((opt) => {
              const selected = layoutMode === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => updateFormField('layoutMode', opt.id)}
                  className={`min-w-0 px-2.5 py-2 rounded-lg text-left transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-slate-900 ${
                    selected
                      ? 'bg-white text-slate-900 shadow-[0_1px_2px_rgba(15,23,42,0.08)]'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <span className="block text-xs font-semibold leading-tight truncate">
                    {opt.label}
                  </span>
                  <span className="block text-[11px] text-slate-500 leading-tight mt-0.5 truncate">
                    {opt.sub}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Toggleable Meal Slots */}
        <div className="space-y-1.5 min-w-0">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-slate-700">Meal Slots</span>
            <span className="text-[11px] text-slate-400 font-tabular">
              {activeSlotMetas.length} of 4 shown
            </span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
            {MEAL_SLOTS.map((slot) => {
              const isOn = enabledSlots[slot.key];
              return (
                <button
                  key={slot.key}
                  type="button"
                  aria-pressed={isOn}
                  onClick={() => handleToggleSlot(slot.key)}
                  className={`min-w-0 min-h-[36px] px-2 py-1.5 rounded-lg text-xs font-medium border transition-colors truncate cursor-pointer focus-visible:outline-2 focus-visible:outline-slate-900 ${
                    isOn
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300 hover:text-slate-900'
                  }`}
                >
                  {slot.shortLabel}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      <div className="border-t border-slate-100" />

      {/* 2. 7-Day Weekly Meals */}
      <section aria-labelledby="section-meals" className="space-y-3 min-w-0">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="section-meals" className="text-xs font-semibold text-slate-900">
            2. 7-Day Meals
          </h2>
          <div className="flex items-center gap-2 text-[11px] text-slate-500 min-w-0">
            <span className="font-medium text-slate-700 truncate">
              {activeDayInfo.weekdayLong}, {activeDayInfo.dateShort}
            </span>
            {activeDayHasContent ? (
              <>
                <span aria-hidden="true" className="text-slate-300">
                  ·
                </span>
                <button
                  type="button"
                  onClick={handleClearActiveDay}
                  className="text-slate-400 hover:text-slate-900 transition-colors whitespace-nowrap cursor-pointer"
                >
                  Clear day
                </button>
              </>
            ) : null}
          </div>
        </div>

        {/* Compact 7-Day Switcher Strip */}
        <div
          role="tablist"
          aria-label="Select day of the week"
          className="grid grid-cols-7 gap-1 bg-slate-100 p-1 rounded-xl border border-slate-200/80"
        >
          {weekDays.map((day) => {
            const isSelected = activeDayIndex === day.index;
            const dayData = meals[day.index];
            const filledCount = activeSlotMetas.filter(
              (s) => (dayData?.[s.key] ?? '').trim().length > 0
            ).length;
            return (
              <button
                key={day.index}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => setActiveDayIndex(day.index)}
                className={`min-w-0 py-1.5 px-0.5 rounded-lg text-center transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-slate-900 ${
                  isSelected
                    ? 'bg-slate-900 text-white shadow-[0_1px_2px_rgba(15,23,42,0.12)]'
                    : 'text-slate-600 hover:bg-white/70 hover:text-slate-900'
                }`}
              >
                <span className="block text-[11px] font-semibold leading-tight truncate">
                  {day.weekdayShort}
                </span>
                <span
                  className={`block text-[10px] font-tabular leading-tight mt-0.5 ${
                    isSelected ? 'text-slate-300' : 'text-slate-400'
                  }`}
                >
                  {filledCount}/{activeSlotMetas.length}
                </span>
              </button>
            );
          })}
        </div>

        {/* Active Day Slot Inputs */}
        <div className="space-y-2.5">
          {activeSlotMetas.map((slot) => {
            const value = activeDayMeals[slot.key];
            const inputId = `meal-${activeDayIndex}-${slot.key}`;
            return (
              <div key={slot.key} className="space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <label htmlFor={inputId} className="text-xs font-medium text-slate-700">
                    {slot.label}
                  </label>
                  <span className="text-[11px] text-slate-400 font-mono font-tabular">
                    {value.length}/{MAX_MEAL_TEXT_LENGTH}
                  </span>
                </div>
                <input
                  id={inputId}
                  type="text"
                  value={value}
                  maxLength={MAX_MEAL_TEXT_LENGTH}
                  onChange={(e) =>
                    handleUpdateMeal(activeDayIndex, slot.key, e.target.value)
                  }
                  placeholder={slot.placeholder}
                  className="w-full min-h-[38px] px-3 py-1.5 text-base lg:text-sm text-slate-900 bg-slate-50/70 border border-slate-300 rounded-xl placeholder:text-slate-400 hover:border-slate-400 focus:bg-white focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10 focus:outline-none transition-colors"
                />
              </div>
            );
          })}
        </div>

        {/* Quick Prev / Next Day Navigation */}
        <div className="flex items-center justify-between pt-0.5">
          <button
            type="button"
            onClick={() => setActiveDayIndex((prev) => (prev + 6) % 7)}
            className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-slate-900 transition-colors cursor-pointer py-1 px-1.5 -ml-1.5 rounded-lg hover:bg-slate-100"
          >
            <ChevronLeft className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{weekDays[(activeDayIndex + 6) % 7].weekdayShort}</span>
          </button>
          <span className="text-[11px] text-slate-400 font-tabular">
            Day {activeDayIndex + 1} of 7
          </span>
          <button
            type="button"
            onClick={() => setActiveDayIndex((prev) => (prev + 1) % 7)}
            className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-slate-900 transition-colors cursor-pointer py-1 px-1.5 -mr-1.5 rounded-lg hover:bg-slate-100"
          >
            <span>{weekDays[(activeDayIndex + 1) % 7].weekdayShort}</span>
            <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>
      </section>

      <div className="border-t border-slate-100" />

      {/* 3. Auto-Sorted Grocery List */}
      <section aria-labelledby="section-groceries" className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 id="section-groceries" className="text-xs font-semibold text-slate-900">
            3. Auto-Sorted Grocery List
          </h2>
          <div className="flex items-center gap-1.5 text-[11px] text-slate-500 font-tabular">
            <span>
              {groceries.length} {groceries.length === 1 ? 'item' : 'items'}
            </span>
            {groceries.length > 0 ? (
              <>
                <span aria-hidden="true" className="text-slate-300">
                  ·
                </span>
                <button
                  type="button"
                  onClick={handleClearGroceries}
                  className="text-slate-400 hover:text-slate-900 transition-colors cursor-pointer"
                >
                  Clear list
                </button>
              </>
            ) : null}
          </div>
        </div>

        {/* Quick-Add Grocery Form */}
        <form onSubmit={handleAddGrocery} className="space-y-2">
          <div className="flex items-stretch gap-1.5">
            <input
              type="text"
              value={newGroceryName}
              maxLength={MAX_GROCERY_NAME_LENGTH}
              onChange={(e) => setNewGroceryName(e.target.value)}
              placeholder="Add item (e.g., Cherry tomatoes)"
              aria-label="New grocery item name"
              className="flex-1 min-w-0 min-h-[40px] px-3 py-2 text-base lg:text-sm text-slate-900 bg-slate-50/70 border border-slate-300 rounded-xl placeholder:text-slate-400 hover:border-slate-400 focus:bg-white focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10 focus:outline-none transition-colors"
            />
          </div>
          <div className="flex items-center gap-2 min-w-0">
            <select
              value={newGroceryCategory}
              onChange={(e) =>
                setNewGroceryCategory(e.target.value as GroceryCategory)
              }
              aria-label="Grocery category"
              className="flex-1 min-w-0 min-h-[40px] px-3 py-2 text-base lg:text-sm text-slate-900 bg-slate-50/70 border border-slate-300 rounded-xl hover:border-slate-400 focus:bg-white focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10 focus:outline-none transition-colors cursor-pointer"
            >
              {GROCERY_CATEGORIES.map((cat) => (
                <option key={cat.key} value={cat.key}>
                  {cat.label}
                </option>
              ))}
            </select>
            <button
              type="submit"
              disabled={!newGroceryName.trim() || groceries.length >= MAX_GROCERY_ITEMS}
              className="min-h-[40px] px-3.5 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 disabled:bg-slate-200 disabled:text-slate-400 disabled:cursor-not-allowed transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Add</span>
            </button>
          </div>
        </form>

        {/* Categorized Items Preview / Manager */}
        {groupedGroceries.length > 0 ? (
          <div className="max-h-56 overflow-y-auto divide-y divide-slate-100 border border-slate-200 rounded-xl bg-white">
            {groupedGroceries.map((group) => (
              <div key={group.category} className="px-3 py-2 space-y-1.5 min-w-0">
                <div className="flex items-center justify-between text-[11px] font-semibold text-slate-500">
                  <span>{group.label}</span>
                  <span className="font-tabular text-slate-400">
                    {group.items.length}
                  </span>
                </div>
                <ul className="space-y-1">
                  {group.items.map((item) => (
                    <li
                      key={item.id}
                      className="flex items-center gap-1.5 text-xs text-slate-800 py-0.5 min-w-0"
                    >
                      <span className="flex-1 min-w-0 truncate">{item.name}</span>
                      <select
                        value={item.category}
                        aria-label={`Change category for ${item.name}`}
                        onChange={(e) =>
                          handleChangeGroceryCategory(
                            item.id,
                            e.target.value as GroceryCategory
                          )
                        }
                        className="max-w-[112px] lg:max-w-none min-w-0 text-base lg:text-[11px] text-slate-500 bg-slate-50 border border-slate-200 rounded-md px-1.5 py-0.5 hover:border-slate-300 focus:border-slate-900 focus:outline-none cursor-pointer shrink-0"
                      >
                        {GROCERY_CATEGORIES.map((cat) => (
                          <option key={cat.key} value={cat.key}>
                            {cat.label}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        onClick={() => handleRemoveGrocery(item.id)}
                        aria-label={`Remove ${item.name}`}
                        className="p-1 text-slate-400 hover:text-slate-900 hover:bg-slate-100 rounded-md transition-colors cursor-pointer shrink-0"
                      >
                        <X className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-xs text-slate-500 bg-slate-50/80 border border-slate-200/80 rounded-xl px-3 py-2.5 leading-relaxed">
            No items added yet. Blank write-in checkboxes are automatically distributed
            across all 5 categories for handwriting.
          </p>
        )}

        {/* Extra Blank Write-In Checkboxes */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-slate-700">
              Extra Blank Checkboxes
            </span>
            <span className="text-[11px] text-slate-400">For handwritten add-ons</span>
          </div>
          <div
            role="group"
            aria-label="Extra blank checkboxes"
            className="grid grid-cols-4 gap-1 p-1 bg-slate-100 border border-slate-200/80 rounded-xl"
          >
            {EXTRA_BLANK_OPTIONS.map((count) => {
              const selected = extraBlankLines === count;
              return (
                <button
                  key={count}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => updateFormField('extraBlankLines', count)}
                  className={`min-h-[30px] py-1 rounded-lg text-xs font-medium font-tabular transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-slate-900 ${
                    selected
                      ? 'bg-white text-slate-900 shadow-[0_1px_2px_rgba(15,23,42,0.08)]'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {count === 0 ? 'None' : `+${count}`}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      <div className="border-t border-slate-100" />

      {/* 4. Print Themes */}
      <section aria-labelledby="section-theme" className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 id="section-theme" className="text-xs font-semibold text-slate-900">
            4. Print Themes
          </h2>
          <span className="text-[11px] text-slate-500 whitespace-nowrap">
            Live preview
          </span>
        </div>

        <div role="radiogroup" aria-label="Print theme" className="space-y-2.5">
          {THEME_OPTIONS.map((option) => {
            const isSelected = themeId === option.id;
            return (
              <button
                key={option.id}
                type="button"
                role="radio"
                aria-checked={isSelected}
                onClick={() => updateFormField('themeId', option.id)}
                className={`w-full p-3 rounded-xl border-2 text-left transition-colors flex items-center gap-3 cursor-pointer focus-visible:outline-2 focus-visible:outline-slate-900 ${
                  isSelected
                    ? 'border-slate-900 bg-slate-50/90 shadow-[0_1px_2px_rgba(15,23,42,0.06)]'
                    : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/50'
                }`}
              >
                {/* Left Swatch Preview Tile */}
                <div
                  className="w-10 h-10 rounded-lg border border-slate-200 bg-white flex items-center justify-center shrink-0"
                  aria-hidden="true"
                >
                  <div className="flex items-center gap-1">
                    {option.swatchClasses.map((bgClass, idx) => (
                      <span
                        key={idx}
                        className={`w-2 h-5 rounded-xs border border-slate-900/10 block ${bgClass}`}
                      />
                    ))}
                  </div>
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 text-xs">
                    <span className="font-semibold text-slate-900 whitespace-nowrap">
                      {option.name}
                    </span>
                    <span aria-hidden="true" className="text-slate-300">
                      ·
                    </span>
                    <span
                      className={`text-[11px] font-medium whitespace-nowrap ${
                        option.isPro ? 'text-slate-700' : 'text-slate-500'
                      }`}
                    >
                      {option.isPro ? 'Pro' : 'Free'}
                    </span>
                  </div>
                  <p className="mt-0.5 text-[11px] text-slate-500 leading-snug">
                    {option.description}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </section>
    </>
  );

  const proNotice = showProLock ? (
    <div className="bg-amber-50/90 border-b border-amber-200/90 px-4 sm:px-6 py-2 flex items-center gap-2 text-xs text-amber-950">
      <Lock className="w-3.5 h-3.5 text-amber-700 shrink-0" aria-hidden="true" />
      <p className="leading-snug min-w-0">
        <span className="font-semibold">Pro Theme</span>
        <span aria-hidden="true" className="mx-1.5 text-amber-400">
          ·
        </span>
        <span>Free to preview, Pro required to download.</span>
      </p>
    </div>
  ) : undefined;

  const printGuide = (
    <section
      aria-labelledby="print-guide-heading"
      className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 text-xs text-slate-600"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 mb-3 border-b border-slate-100">
        <h2 id="print-guide-heading" className="text-sm font-semibold text-slate-900">
          Print &amp; Paper Guide
        </h2>
        <span className="text-[11px] text-slate-500 font-tabular">
          Recommended · 24–32 lb (90–120 gsm) matte paper
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 leading-relaxed">
        <div>
          <strong className="text-slate-900 font-semibold block mb-0.5">
            1. Print at 100% / Actual Size
          </strong>
          Select &ldquo;Actual Size&rdquo; in your PDF viewer and match your tray to{' '}
          {paper.shortLabel} so the 36 pt safe margins and checkboxes print cleanly.
        </div>
        <div>
          <strong className="text-slate-900 font-semibold block mb-0.5">
            2. Tear-Off Strip or 2-Page Set
          </strong>
          In 1-Page Combined mode, cut along the dashed scissor line to take the grocery
          strip shopping while keeping your weekly menu on the fridge.
        </div>
        <div>
          <strong className="text-slate-900 font-semibold block mb-0.5">
            3. Smooth Writing Surface
          </strong>
          Standard 24–32 lb uncoated paper prevents pen bleed-through when checking off
          aisles or jotting down extra groceries on blank checkboxes.
        </div>
      </div>
    </section>
  );

  return (
    <WorkspaceLayout
      toolTitle={TOOL_TITLE}
      toolSubtitle={TOOL_SUBTITLE}
      paper={paper}
      pageCount={pageCount}
      controls={controls}
      headerActions={headerActions}
      primaryAction={primaryAction}
      proNotice={proNotice}
      printGuide={printGuide}
      toast={toast}
      onDismissToast={dismissToast}
      renderPreview={(sheetWidthClass) => (
        <MealPlannerCanvas
          title={title}
          weekStartDate={weekStartDate}
          layoutMode={layoutMode}
          paper={paper}
          themeId={themeId}
          enabledSlots={enabledSlots}
          meals={meals}
          groceries={groceries}
          extraBlankLines={extraBlankLines}
          hostTier={effectiveTier}
          sheetWidthClass={sheetWidthClass}
          onRegisterSvg={handleRegisterSvg}
        />
      )}
    />
  );
}
