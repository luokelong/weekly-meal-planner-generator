import React from 'react';
import type {
  DayMeals,
  EnabledSlots,
  ExtraBlankLines,
  GroceryCategory,
  GroceryItem,
  HostTier,
  LayoutMode,
  MealSlotKey,
  PaperConfig,
  ThemeId,
  ThemeOption,
} from '../types/print';
import {
  GROCERY_CATEGORIES,
  MEAL_SLOTS,
  formatWeekRange,
  getWeekDays,
  groupGroceriesByCategory,
} from '../data/mealPlannerDefaults';

export const THEME_OPTIONS: ThemeOption[] = [
  {
    id: 'ink-saver',
    name: 'Ink Saver',
    description: 'Minimalist B&W layout built for ultra-low ink usage',
    isPro: false,
    swatchClasses: ['bg-[#FFFFFF]', 'bg-[#111111]', 'bg-[#71717A]'],
  },
  {
    id: 'farmhouse-kitchen',
    name: 'Farmhouse Kitchen',
    description: 'Olive & cream flat headers with vector herb branch',
    isPro: true,
    swatchClasses: ['bg-[#FAF7F0]', 'bg-[#4A5D4E]', 'bg-[#8FA38B]'],
  },
  {
    id: 'fresh-market',
    name: 'Fresh Market',
    description: 'Soft coral & mint category pills with crisp grid',
    isPro: true,
    swatchClasses: ['bg-[#FFFFFF]', 'bg-[#E86F51]', 'bg-[#2A8C78]'],
  },
  {
    id: 'bistro-classic',
    name: 'Bistro Classic',
    description: 'Navy & antique gold menu rules with serif headings',
    isPro: true,
    swatchClasses: ['bg-[#FFFFFF]', 'bg-[#1D3557]', 'bg-[#B08943]'],
  },
];

interface ThemeVectorPalette {
  pageFill: string;
  headingFill: string;
  subtitleFill: string;
  bodyFill: string;
  mutedFill: string;
  ruleStrong: string;
  ruleLight: string;
  cutLineStroke: string;
  scissorStroke: string;
  checkboxStroke: string;
  checkboxFill: string;
  blankLineStroke: string;
  headerBandFill: string | null;
  headerBandText: string | null;
  headerBandSub: string | null;
  tableHeaderFill: string | null;
  tableHeaderText: string;
  dayAccentFill: string;
  dayBgTint: string | null;
  titleFont: string;
  bodyFont: string;
  metaFont: string;
}

const THEME_PALETTES: Record<ThemeId, ThemeVectorPalette> = {
  'ink-saver': {
    pageFill: '#FFFFFF',
    headingFill: '#111111',
    subtitleFill: '#52525B',
    bodyFill: '#18181B',
    mutedFill: '#71717A',
    ruleStrong: '#18181B',
    ruleLight: '#D4D4D8',
    cutLineStroke: '#52525B',
    scissorStroke: '#27272A',
    checkboxStroke: '#27272A',
    checkboxFill: '#FFFFFF',
    blankLineStroke: '#D4D4D8',
    headerBandFill: null,
    headerBandText: null,
    headerBandSub: null,
    tableHeaderFill: null,
    tableHeaderText: '#111111',
    dayAccentFill: '#111111',
    dayBgTint: null,
    titleFont: '"Helvetica", Arial, sans-serif',
    bodyFont: '"Helvetica", Arial, sans-serif',
    metaFont: '"Courier", monospace',
  },
  'farmhouse-kitchen': {
    pageFill: '#FAF7F0',
    headingFill: '#2B372D',
    subtitleFill: '#5A685B',
    bodyFill: '#2E342F',
    mutedFill: '#757E74',
    ruleStrong: '#4A5D4E',
    ruleLight: '#DBD5C7',
    cutLineStroke: '#7A8978',
    scissorStroke: '#4A5D4E',
    checkboxStroke: '#4A5D4E',
    checkboxFill: '#FFFFFF',
    blankLineStroke: '#D5CFC1',
    headerBandFill: '#4A5D4E',
    headerBandText: '#FAF7F0',
    headerBandSub: '#DCE4DA',
    tableHeaderFill: '#E9EFE6',
    tableHeaderText: '#2F3E32',
    dayAccentFill: '#4A5D4E',
    dayBgTint: '#F3EFE4',
    titleFont: '"Times", Georgia, serif',
    bodyFont: '"Helvetica", Arial, sans-serif',
    metaFont: '"Helvetica", Arial, sans-serif',
  },
  'fresh-market': {
    pageFill: '#FFFFFF',
    headingFill: '#1E293B',
    subtitleFill: '#2A8C78',
    bodyFill: '#1F2937',
    mutedFill: '#64748B',
    ruleStrong: '#2A8C78',
    ruleLight: '#E2E8F0',
    cutLineStroke: '#94A3B8',
    scissorStroke: '#E86F51',
    checkboxStroke: '#2A8C78',
    checkboxFill: '#FFFFFF',
    blankLineStroke: '#CBD5E1',
    headerBandFill: null,
    headerBandText: null,
    headerBandSub: null,
    tableHeaderFill: '#E6F5F0',
    tableHeaderText: '#1C6555',
    dayAccentFill: '#D85A3F',
    dayBgTint: '#FFF8F6',
    titleFont: '"Helvetica", Arial, sans-serif',
    bodyFont: '"Helvetica", Arial, sans-serif',
    metaFont: '"Helvetica", Arial, sans-serif',
  },
  'bistro-classic': {
    pageFill: '#FFFFFF',
    headingFill: '#1D3557',
    subtitleFill: '#8F6F35',
    bodyFill: '#1E293B',
    mutedFill: '#64748B',
    ruleStrong: '#1D3557',
    ruleLight: '#DCE3EC',
    cutLineStroke: '#8F9EB2',
    scissorStroke: '#1D3557',
    checkboxStroke: '#1D3557',
    checkboxFill: '#FFFFFF',
    blankLineStroke: '#CBD5E1',
    headerBandFill: null,
    headerBandText: null,
    headerBandSub: null,
    tableHeaderFill: '#EEF2F7',
    tableHeaderText: '#1D3557',
    dayAccentFill: '#1D3557',
    dayBgTint: '#F8FAFC',
    titleFont: '"Times", Georgia, serif',
    bodyFont: '"Helvetica", Arial, sans-serif',
    metaFont: '"Times", Georgia, serif',
  },
};

const FRESH_MARKET_CATEGORY_STYLES: Record<
  GroceryCategory | 'extras',
  { pillFill: string; pillText: string; checkStroke: string }
> = {
  produce: { pillFill: '#E3F5EF', pillText: '#1B6656', checkStroke: '#2A8C78' },
  dairy: { pillFill: '#FDEBE6', pillText: '#B9452A', checkStroke: '#E86F51' },
  meat: { pillFill: '#FDEBE6', pillText: '#B9452A', checkStroke: '#E86F51' },
  pantry: { pillFill: '#E3F5EF', pillText: '#1B6656', checkStroke: '#2A8C78' },
  household: { pillFill: '#FDEBE6', pillText: '#B9452A', checkStroke: '#E86F51' },
  extras: { pillFill: '#E3F5EF', pillText: '#1B6656', checkStroke: '#2A8C78' },
};

function estimateTextUnits(text: string): number {
  let units = 0;
  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    if ('iltfjrI1.,;:\'"|! '.includes(ch)) {
      units += 0.55;
    } else if ('mwMW@%#&'.includes(ch)) {
      units += 1.38;
    } else if (ch >= 'A' && ch <= 'Z') {
      units += 1.15;
    } else {
      units += 0.98;
    }
  }
  return units;
}

function wrapTextToWidth(
  text: string,
  maxWidthPt: number,
  fontSizePt: number,
  maxLines: number
): string[] {
  const cleaned = text.trim().replace(/\s+/g, ' ');
  if (!cleaned || maxLines <= 0) {
    return [];
  }
  const avgCharPt = fontSizePt * 0.53;
  const maxUnits = Math.max(4, maxWidthPt / avgCharPt);
  const words = cleaned.split(' ');
  const lines: string[] = [];
  let current = '';

  const pushTruncated = (line: string) => {
    let out = line;
    while (out.length > 1 && estimateTextUnits(`${out}…`) > maxUnits) {
      out = out.slice(0, -1).trimEnd();
    }
    lines.push(`${out}…`);
  };

  for (let i = 0; i < words.length; i += 1) {
    let word = words[i];
    if (estimateTextUnits(word) > maxUnits) {
      // Break an oversized single word safely
      while (word.length > 0) {
        if (lines.length === maxLines - 1) {
          const candidate = current ? `${current} ${word}` : word;
          pushTruncated(candidate);
          return lines;
        }
        let sliceLen = word.length;
        while (
          sliceLen > 1 &&
          estimateTextUnits(
            current ? `${current} ${word.slice(0, sliceLen)}` : word.slice(0, sliceLen)
          ) > maxUnits
        ) {
          sliceLen -= 1;
        }
        const chunk = word.slice(0, sliceLen);
        if (current) {
          lines.push(`${current} ${chunk}`);
          current = '';
        } else {
          lines.push(chunk);
        }
        word = word.slice(sliceLen);
      }
      continue;
    }

    const next = current ? `${current} ${word}` : word;
    if (estimateTextUnits(next) <= maxUnits) {
      current = next;
    } else {
      if (lines.length === maxLines - 1) {
        pushTruncated(current || word);
        return lines;
      }
      if (current) {
        lines.push(current);
      }
      current = word;
    }
  }

  if (current) {
    if (lines.length >= maxLines) {
      pushTruncated(lines.pop() ?? current);
    } else {
      lines.push(current);
    }
  }

  return lines.slice(0, maxLines);
}

function clampSingleLine(text: string, maxWidthPt: number, fontSizePt: number): string {
  const wrapped = wrapTextToWidth(text, maxWidthPt, fontSizePt, 1);
  return wrapped[0] ?? '';
}

/**
 * Pure vector botanical herb branch for Farmhouse Kitchen theme (flat fills/strokes only).
 */
function HerbBranchVector({
  x,
  y,
  scale = 1,
  stemColor,
  leafColor,
  leafLightColor,
}: {
  x: number;
  y: number;
  scale?: number;
  stemColor: string;
  leafColor: string;
  leafLightColor: string;
}) {
  return (
    <g transform={`translate(${x}, ${y}) scale(${scale})`}>
      {/* Gentle curved rosemary/olive stem */}
      <path
        d="M 0 18 C 16 14, 34 6, 56 2"
        fill="none"
        stroke={stemColor}
        strokeWidth={1.1}
        strokeLinecap="round"
      />
      <path
        d="M 12 14 C 19 8, 25 4, 33 1"
        fill="none"
        stroke={stemColor}
        strokeWidth={0.85}
        strokeLinecap="round"
      />
      {/* Paired botanical leaves */}
      <ellipse cx={12} cy={10} rx={5.2} ry={2.1} transform="rotate(-38 12 10)" fill={leafLightColor} />
      <ellipse cx={18} cy={17} rx={5.4} ry={2.1} transform="rotate(24 18 17)" fill={leafColor} />
      <ellipse cx={25} cy={6} rx={5.2} ry={2} transform="rotate(-32 25 6)" fill={leafColor} />
      <ellipse cx={30} cy={13} rx={5.5} ry={2.1} transform="rotate(18 30 13)" fill={leafLightColor} />
      <ellipse cx={38} cy={3} rx={5.2} ry={2} transform="rotate(-26 38 3)" fill={leafLightColor} />
      <ellipse cx={43} cy={9.5} rx={5.2} ry={2} transform="rotate(16 43 9.5)" fill={leafColor} />
      <ellipse cx={50} cy={1.5} rx={4.6} ry={1.8} transform="rotate(-18 50 1.5)" fill={leafColor} />
      <ellipse cx={57} cy={2} rx={4.2} ry={1.6} transform="rotate(-8 57 2)" fill={leafLightColor} />
    </g>
  );
}

/**
 * Pure vector scissor icon aligned along the vertical tear-off cut line.
 */
function VectorScissorIcon({
  cx,
  cy,
  strokeColor,
  bgFill,
}: {
  cx: number;
  cy: number;
  strokeColor: string;
  bgFill: string;
}) {
  return (
    <g transform={`translate(${cx}, ${cy})`}>
      {/* Clean mask behind icon so dashed cut line breaks cleanly */}
      <rect x={-7.5} y={-12} width={15} height={24} fill={bgFill} />
      {/* Scissor finger rings at top */}
      <circle
        cx={-3.4}
        cy={-6.4}
        r={2.5}
        fill="none"
        stroke={strokeColor}
        strokeWidth={1.05}
      />
      <circle
        cx={3.4}
        cy={-6.4}
        r={2.5}
        fill="none"
        stroke={strokeColor}
        strokeWidth={1.05}
      />
      {/* Crossing blades pointing downward along the cut line */}
      <line
        x1={-1.9}
        y1={-4.1}
        x2={3.8}
        y2={9.4}
        stroke={strokeColor}
        strokeWidth={1.1}
        strokeLinecap="round"
      />
      <line
        x1={1.9}
        y1={-4.1}
        x2={-3.8}
        y2={9.4}
        stroke={strokeColor}
        strokeWidth={1.1}
        strokeLinecap="round"
      />
      {/* Pivot screw */}
      <circle cx={0} cy={1.1} r={0.95} fill={strokeColor} />
    </g>
  );
}

interface GrocerySectionBlock {
  key: GroceryCategory | 'extras';
  label: string;
  items: GroceryItem[];
  blankRows: number;
}

function buildGrocerySections(
  groceries: GroceryItem[],
  extraBlankLines: ExtraBlankLines,
  isCombined: boolean
): GrocerySectionBlock[] {
  const grouped = groupGroceriesByCategory(groceries);
  const hasAnyItems = groceries.length > 0;

  if (!hasAnyItems) {
    // Blank handwriting template: distribute write-in checkboxes evenly across all 5 categories
    const totalBlanks = isCombined
      ? Math.max(extraBlankLines, 15)
      : Math.max(extraBlankLines, 25);
    const perCategory = Math.max(
      isCombined ? 3 : 5,
      Math.ceil(totalBlanks / GROCERY_CATEGORIES.length)
    );
    const sections: GrocerySectionBlock[] = GROCERY_CATEGORIES.map((cat) => ({
      key: cat.key,
      label: cat.label,
      items: [],
      blankRows: perCategory,
    }));
    if (!isCombined && extraBlankLines > 0) {
      sections.push({
        key: 'extras',
        label: 'Additional Items',
        items: [],
        blankRows: Math.max(4, Math.min(extraBlankLines, 8)),
      });
    }
    return sections;
  }

  const sections: GrocerySectionBlock[] = grouped
    .filter((group) => group.items.length > 0)
    .map((group) => ({
      key: group.category,
      label: group.label,
      items: group.items,
      blankRows: 0,
    }));

  if (extraBlankLines > 0) {
    sections.push({
      key: 'extras',
      label: 'More / Notes',
      items: [],
      blankRows: extraBlankLines,
    });
  }

  return sections;
}

export interface MealPlannerCanvasProps {
  title: string;
  weekStartDate: string;
  layoutMode: LayoutMode;
  paper: PaperConfig;
  themeId: ThemeId;
  enabledSlots: EnabledSlots;
  meals: DayMeals[];
  groceries: GroceryItem[];
  extraBlankLines: ExtraBlankLines;
  hostTier?: HostTier;
  sheetWidthClass?: string;
  onRegisterSvg: (pageIndex: number, el: SVGSVGElement | null) => void;
}

export function MealPlannerCanvas({
  title,
  weekStartDate,
  layoutMode,
  paper,
  themeId,
  enabledSlots,
  meals,
  groceries,
  extraBlankLines,
  hostTier = 'free',
  sheetWidthClass = 'sheet-fit-letter',
  onRegisterSvg,
}: MealPlannerCanvasProps) {
  const palette = THEME_PALETTES[themeId];
  const activeTheme =
    THEME_OPTIONS.find((option) => option.id === themeId) ?? THEME_OPTIONS[0];
  const showFreeWatermark = hostTier !== 'pro' && !activeTheme.isPro;

  const { widthPt, heightPt, marginPt } = paper;
  const innerX = marginPt;
  const innerY = marginPt;
  const innerW = widthPt - marginPt * 2;
  const innerH = heightPt - marginPt * 2;
  const centerX = widthPt / 2;
  const footerY = innerY + innerH - 5;
  const contentBottomY = footerY - 16;

  const displayTitle = (title.trim() || 'Weekly Meal Plan').slice(0, 60);
  const weekDays = getWeekDays(weekStartDate);
  const weekRangeLabel = `Week of ${formatWeekRange(weekStartDate)}`;

  const activeSlots = MEAL_SLOTS.filter((slot) => enabledSlots[slot.key]);
  const slotsToRender = activeSlots.length > 0 ? activeSlots : [MEAL_SLOTS[2]];
  const pageCount = layoutMode === 'two-page' ? 2 : 1;

  const aspectClass =
    paper.id === 'a4' ? 'aspect-[595.28/841.89]' : 'aspect-[612/792]';

  /**
   * Shared footer across all pages, strictly honoring the conditional watermark rule.
   */
  const renderFooter = (pageNumber: number) => (
    <g>
      <line
        x1={innerX}
        y1={footerY - 11}
        x2={innerX + innerW}
        y2={footerY - 11}
        stroke={palette.ruleLight}
        strokeWidth={0.5}
      />
      <text
        x={innerX}
        y={footerY}
        fill={palette.mutedFill}
        fontFamily={palette.metaFont}
        fontSize={7.5}
        dominantBaseline="alphabetic"
      >
        {weekRangeLabel}
      </text>

      {showFreeWatermark ? (
        <text
          x={centerX}
          y={footerY}
          fill="#9A9AA0"
          fontFamily={palette.bodyFont}
          fontSize={7.5}
          fontWeight={400}
          letterSpacing={0.35}
          textAnchor="middle"
          dominantBaseline="alphabetic"
        >
          PrintReadyTool.com
        </text>
      ) : null}

      <text
        x={innerX + innerW}
        y={footerY}
        fill={palette.mutedFill}
        fontFamily={palette.metaFont}
        fontSize={7.5}
        fontWeight={600}
        textAnchor="end"
        dominantBaseline="alphabetic"
      >
        {pageCount === 1 ? paper.shortLabel : `Page ${pageNumber} of ${pageCount}`}
      </text>
    </g>
  );

  /**
   * Shared section header renderer for either full width or left/right zones.
   */
  const renderZoneHeader = ({
    x,
    y,
    w,
    h,
    heading,
    subtext,
    compact = false,
    showHerb = false,
  }: {
    x: number;
    y: number;
    w: number;
    h: number;
    heading: string;
    subtext: string;
    compact?: boolean;
    showHerb?: boolean;
  }) => {
    const titleFontSize = compact ? 13 : 19;
    const subFontSize = compact ? 8 : 9.5;
    const textMaxW = showHerb ? w - 82 : w - (compact ? 14 : 24);
    const safeHeading = clampSingleLine(heading, textMaxW, titleFontSize);
    const safeSub = clampSingleLine(subtext, textMaxW, subFontSize);

    if (themeId === 'farmhouse-kitchen' && palette.headerBandFill) {
      return (
        <g>
          <rect
            x={x}
            y={y}
            width={w}
            height={h}
            rx={4}
            fill={palette.headerBandFill}
          />
          <text
            x={x + (compact ? 10 : 14)}
            y={y + (compact ? 22 : 28)}
            fill={palette.headerBandText ?? '#FAF7F0'}
            fontFamily={palette.titleFont}
            fontSize={titleFontSize}
            fontWeight={700}
            dominantBaseline="alphabetic"
          >
            {safeHeading}
          </text>
          <text
            x={x + (compact ? 10 : 14)}
            y={y + (compact ? 36 : 44)}
            fill={palette.headerBandSub ?? '#DCE4DA'}
            fontFamily={palette.bodyFont}
            fontSize={subFontSize}
            fontWeight={400}
            dominantBaseline="alphabetic"
          >
            {safeSub}
          </text>
          {showHerb ? (
            <HerbBranchVector
              x={x + w - (compact ? 58 : 74)}
              y={y + (compact ? 14 : 18)}
              scale={compact ? 0.8 : 1.05}
              stemColor="#C8D6C4"
              leafColor="#A8BCA4"
              leafLightColor="#DCE6D9"
            />
          ) : null}
        </g>
      );
    }

    if (themeId === 'fresh-market') {
      const splitW = w * 0.58;
      return (
        <g>
          {/* Crisp flat dual-tone top accent bar */}
          <rect x={x} y={y} width={splitW} height={3} rx={1.5} fill="#E86F51" />
          <rect
            x={x + splitW + 4}
            y={y}
            width={Math.max(0, w - splitW - 4)}
            height={3}
            rx={1.5}
            fill="#2A8C78"
          />
          <text
            x={x}
            y={y + (compact ? 23 : 29)}
            fill={palette.headingFill}
            fontFamily={palette.titleFont}
            fontSize={titleFontSize}
            fontWeight={700}
            dominantBaseline="alphabetic"
          >
            {safeHeading}
          </text>
          <text
            x={x}
            y={y + (compact ? 37 : 44)}
            fill={palette.subtitleFill}
            fontFamily={palette.bodyFont}
            fontSize={subFontSize}
            fontWeight={600}
            dominantBaseline="alphabetic"
          >
            {safeSub}
          </text>
          <line
            x1={x}
            y1={y + h}
            x2={x + w}
            y2={y + h}
            stroke={palette.ruleLight}
            strokeWidth={0.8}
          />
        </g>
      );
    }

    if (themeId === 'bistro-classic') {
      const diamondX = x + w - 8;
      const ruleY = y + h - 3;
      return (
        <g>
          {/* Classic double top hairline in navy & antique gold */}
          <line
            x1={x}
            y1={y + 1}
            x2={x + w}
            y2={y + 1}
            stroke="#1D3557"
            strokeWidth={1.25}
          />
          <line
            x1={x}
            y1={y + 3.5}
            x2={x + w}
            y2={y + 3.5}
            stroke="#B08943"
            strokeWidth={0.65}
          />
          <text
            x={x}
            y={y + (compact ? 24 : 30)}
            fill={palette.headingFill}
            fontFamily={palette.titleFont}
            fontSize={compact ? 14 : 20}
            fontWeight={700}
            dominantBaseline="alphabetic"
          >
            {safeHeading}
          </text>
          <text
            x={x}
            y={y + (compact ? 38 : 45)}
            fill={palette.subtitleFill}
            fontFamily={palette.bodyFont}
            fontSize={subFontSize}
            fontWeight={600}
            letterSpacing={0.35}
            dominantBaseline="alphabetic"
          >
            {safeSub}
          </text>
          {/* Bottom gold hairline with delicate vector diamond accent */}
          <line
            x1={x}
            y1={ruleY}
            x2={diamondX - 6}
            y2={ruleY}
            stroke="#B08943"
            strokeWidth={0.75}
          />
          <polygon
            points={`${diamondX},${ruleY - 2.6} ${diamondX + 2.6},${ruleY} ${diamondX},${ruleY + 2.6} ${diamondX - 2.6},${ruleY}`}
            fill="#B08943"
          />
          <line
            x1={diamondX + 6}
            y1={ruleY}
            x2={x + w}
            y2={ruleY}
            stroke="#B08943"
            strokeWidth={0.75}
          />
        </g>
      );
    }

    // Ink Saver minimalist header
    return (
      <g>
        <text
          x={x}
          y={y + (compact ? 21 : 27)}
          fill={palette.headingFill}
          fontFamily={palette.titleFont}
          fontSize={titleFontSize}
          fontWeight={700}
          dominantBaseline="alphabetic"
        >
          {safeHeading}
        </text>
        <text
          x={x}
          y={y + (compact ? 35 : 43)}
          fill={palette.subtitleFill}
          fontFamily={palette.bodyFont}
          fontSize={subFontSize}
          fontWeight={400}
          dominantBaseline="alphabetic"
        >
          {safeSub}
        </text>
        <line
          x1={x}
          y1={y + h}
          x2={x + w}
          y2={y + h}
          stroke={palette.ruleStrong}
          strokeWidth={1.15}
        />
      </g>
    );
  };

  /**
   * Renders the 7-day meal schedule grid inside a given bounding box.
   */
  const renderMealGrid = ({
    x,
    y,
    w,
    h,
    compact,
  }: {
    x: number;
    y: number;
    w: number;
    h: number;
    compact: boolean;
  }) => {
    const headerRowH = compact ? 20 : 24;
    const bodyH = h - headerRowH;
    const rowH = bodyH / 7;
    const dayColW = compact ? 44 : 62;
    const slotCount = slotsToRender.length;
    const slotColW = (w - dayColW) / slotCount;

    const cellFontSize = compact
      ? slotCount >= 4
        ? 7.2
        : slotCount === 3
          ? 7.8
          : 8.6
      : slotCount >= 4
        ? 8.4
        : slotCount === 3
          ? 9
          : 9.5;
    const lineHeight = cellFontSize * 1.32;
    const cellPadX = compact ? 4.5 : 7;
    const cellPadTop = compact ? 13 : 16;
    const maxLinesPerCell = Math.max(
      2,
      Math.floor((rowH - cellPadTop - 4) / lineHeight)
    );

    return (
      <g>
        {/* Table Column Header Row */}
        {palette.tableHeaderFill ? (
          <rect
            x={x}
            y={y}
            width={w}
            height={headerRowH}
            rx={themeId === 'farmhouse-kitchen' || themeId === 'fresh-market' ? 3 : 0}
            fill={palette.tableHeaderFill}
          />
        ) : (
          <line
            x1={x}
            y1={y + headerRowH}
            x2={x + w}
            y2={y + headerRowH}
            stroke={palette.ruleStrong}
            strokeWidth={0.85}
          />
        )}

        <text
          x={x + cellPadX}
          y={y + headerRowH / 2 + 3}
          fill={palette.tableHeaderText}
          fontFamily={palette.bodyFont}
          fontSize={compact ? 7.5 : 8.5}
          fontWeight={700}
          dominantBaseline="alphabetic"
        >
          DAY
        </text>

        {slotsToRender.map((slot, slotIdx) => {
          const colX = x + dayColW + slotIdx * slotColW;
          return (
            <text
              key={slot.key}
              x={colX + cellPadX}
              y={y + headerRowH / 2 + 3}
              fill={palette.tableHeaderText}
              fontFamily={palette.bodyFont}
              fontSize={compact ? 7.5 : 8.5}
              fontWeight={700}
              dominantBaseline="alphabetic"
            >
              {slot.label.toUpperCase()}
            </text>
          );
        })}

        {/* 7 Day Rows */}
        {weekDays.map((dayInfo, dayIdx) => {
          const rowY = y + headerRowH + dayIdx * rowH;
          const dayMeal = meals[dayIdx] ?? {
            breakfast: '',
            lunch: '',
            dinner: '',
            snacks: '',
          };

          return (
            <g key={dayInfo.index}>
              {/* Subtle tint behind Day label column on Pro themes */}
              {palette.dayBgTint ? (
                <rect
                  x={x}
                  y={rowY + 0.5}
                  width={dayColW - 1}
                  height={Math.max(0, rowH - 1)}
                  fill={palette.dayBgTint}
                />
              ) : null}

              {/* Day label + short date */}
              <text
                x={x + cellPadX}
                y={rowY + (compact ? 15 : 18)}
                fill={palette.dayAccentFill}
                fontFamily={palette.titleFont}
                fontSize={compact ? 8.8 : 10.5}
                fontWeight={700}
                dominantBaseline="alphabetic"
              >
                {dayInfo.weekdayShort}
              </text>
              <text
                x={x + cellPadX}
                y={rowY + (compact ? 25.5 : 30)}
                fill={palette.mutedFill}
                fontFamily={palette.bodyFont}
                fontSize={compact ? 6.8 : 8}
                fontWeight={400}
                dominantBaseline="alphabetic"
              >
                {dayInfo.dateShort}
              </text>

              {/* Meal cells for active slots */}
              {slotsToRender.map((slot, slotIdx) => {
                const colX = x + dayColW + slotIdx * slotColW;
                const rawValue = dayMeal[slot.key as MealSlotKey] ?? '';
                const wrapped = wrapTextToWidth(
                  rawValue,
                  slotColW - cellPadX * 2,
                  cellFontSize,
                  maxLinesPerCell
                );

                return (
                  <g key={slot.key}>
                    {wrapped.map((line, lineIdx) => (
                      <text
                        key={lineIdx}
                        x={colX + cellPadX}
                        y={rowY + cellPadTop + lineIdx * lineHeight}
                        fill={palette.bodyFill}
                        fontFamily={palette.bodyFont}
                        fontSize={cellFontSize}
                        fontWeight={400}
                        dominantBaseline="alphabetic"
                      >
                        {line}
                      </text>
                    ))}
                  </g>
                );
              })}

              {/* Minimalist horizontal row separator */}
              <line
                x1={x}
                y1={rowY + rowH}
                x2={x + w}
                y2={rowY + rowH}
                stroke={palette.ruleLight}
                strokeWidth={0.6}
              />
            </g>
          );
        })}

        {/* Crisp light vertical column dividers (restrained hairlines) */}
        <line
          x1={x + dayColW}
          y1={y + headerRowH}
          x2={x + dayColW}
          y2={y + h}
          stroke={palette.ruleLight}
          strokeWidth={0.65}
        />
        {slotsToRender.slice(1).map((slot, idx) => {
          const dividerX = x + dayColW + (idx + 1) * slotColW;
          return (
            <line
              key={slot.key}
              x1={dividerX}
              y1={y + headerRowH}
              x2={dividerX}
              y2={y + h}
              stroke={palette.ruleLight}
              strokeWidth={0.45}
            />
          );
        })}
      </g>
    );
  };

  /**
   * Renders a category header inside the grocery list according to the active theme.
   */
  const renderCategoryHeader = ({
    x,
    y,
    w,
    catKey,
    label,
    compact,
  }: {
    x: number;
    y: number;
    w: number;
    catKey: GroceryCategory | 'extras';
    label: string;
    compact: boolean;
  }) => {
    const labelText = label.toUpperCase();
    const fontSize = compact ? 7.2 : 8.2;

    if (themeId === 'fresh-market') {
      const style = FRESH_MARKET_CATEGORY_STYLES[catKey];
      const pillH = compact ? 13.5 : 15.5;
      const estimatedLabelW = estimateTextUnits(labelText) * (fontSize * 0.56);
      const pillW = Math.min(w, Math.max(compact ? 48 : 58, estimatedLabelW + 16));
      return (
        <g>
          <rect
            x={x}
            y={y}
            width={pillW}
            height={pillH}
            rx={pillH / 2}
            fill={style.pillFill}
          />
          <text
            x={x + 8}
            y={y + pillH / 2 + fontSize * 0.34}
            fill={style.pillText}
            fontFamily={palette.bodyFont}
            fontSize={fontSize}
            fontWeight={700}
            letterSpacing={0.4}
            dominantBaseline="alphabetic"
          >
            {labelText}
          </text>
        </g>
      );
    }

    if (themeId === 'farmhouse-kitchen') {
      const barH = compact ? 14 : 16;
      return (
        <g>
          <rect x={x} y={y} width={w} height={barH} rx={2.5} fill="#E9EFE6" />
          <text
            x={x + 6}
            y={y + barH / 2 + fontSize * 0.34}
            fill="#2F3E32"
            fontFamily={palette.titleFont}
            fontSize={fontSize + 0.5}
            fontWeight={700}
            letterSpacing={0.5}
            dominantBaseline="alphabetic"
          >
            {labelText}
          </text>
        </g>
      );
    }

    if (themeId === 'bistro-classic') {
      const textY = y + (compact ? 10 : 11.5);
      const lineY = y + (compact ? 13.8 : 15.5);
      return (
        <g>
          <polygon
            points={`${x + 2.5},${textY - 4.8} ${x + 5},${textY - 2.3} ${x + 2.5},${textY + 0.2} ${x},${textY - 2.3}`}
            fill="#B08943"
          />
          <text
            x={x + 9}
            y={textY}
            fill="#1D3557"
            fontFamily={palette.titleFont}
            fontSize={fontSize + 0.6}
            fontWeight={700}
            letterSpacing={0.65}
            dominantBaseline="alphabetic"
          >
            {labelText}
          </text>
          <line
            x1={x}
            y1={lineY}
            x2={x + w}
            y2={lineY}
            stroke="#B08943"
            strokeWidth={0.7}
          />
        </g>
      );
    }

    // Ink Saver minimalist category header
    return (
      <g>
        <text
          x={x}
          y={y + (compact ? 10 : 11.5)}
          fill={palette.headingFill}
          fontFamily={palette.bodyFont}
          fontSize={fontSize}
          fontWeight={700}
          letterSpacing={0.6}
          dominantBaseline="alphabetic"
        >
          {labelText}
        </text>
        <line
          x1={x}
          y1={y + (compact ? 13.5 : 15)}
          x2={x + w}
          y2={y + (compact ? 13.5 : 15)}
          stroke={palette.ruleStrong}
          strokeWidth={0.6}
        />
      </g>
    );
  };

  /**
   * Renders a vertical column of categorized grocery blocks with crisp <rect> checkboxes
   * and returns the count of any items that couldn't fit within maxY.
   */
  const renderGroceryColumn = ({
    x,
    startY,
    maxY,
    w,
    sections,
    compact,
  }: {
    x: number;
    startY: number;
    maxY: number;
    w: number;
    sections: GrocerySectionBlock[];
    compact: boolean;
  }) => {
    const totalEntries = sections.reduce(
      (sum, s) => sum + s.items.length + s.blankRows,
      0
    );
    const tight = compact && totalEntries > 22;

    const headerH = compact ? 16 : 19;
    const sectionGap = compact ? (tight ? 5 : 8) : 12;
    const boxSize = compact ? (tight ? 7.5 : 8) : 9.5;
    const fontSize = compact ? (tight ? 7.4 : 8) : 9.2;
    const lineH = fontSize * 1.3;
    const singleRowH = compact ? (tight ? 13.5 : 15.5) : 19.5;
    const blankRowH = compact ? (tight ? 14 : 16) : 20;
    const textX = x + boxSize + (compact ? 6 : 7.5);
    const textW = w - (boxSize + (compact ? 6 : 7.5));

    const nodes: React.ReactNode[] = [];
    let cursorY = startY;
    let hiddenItemsCount = 0;

    for (let sIdx = 0; sIdx < sections.length; sIdx += 1) {
      const section = sections[sIdx];
      const checkStroke =
        themeId === 'fresh-market'
          ? FRESH_MARKET_CATEGORY_STYLES[section.key].checkStroke
          : palette.checkboxStroke;

      // Reserve minimum height for header + at least 1 row
      if (cursorY + headerH + singleRowH > maxY) {
        hiddenItemsCount += section.items.length;
        continue;
      }

      nodes.push(
        <g key={`sec-${section.key}-${sIdx}`}>
          {renderCategoryHeader({
            x,
            y: cursorY,
            w,
            catKey: section.key,
            label: section.label,
            compact,
          })}
        </g>
      );
      cursorY += headerH + (compact ? 3 : 5);

      for (let i = 0; i < section.items.length; i += 1) {
        const item = section.items[i];
        const lines = wrapTextToWidth(item.name, textW, fontSize, 2);
        const rowH =
          lines.length > 1
            ? Math.max(singleRowH, lines.length * lineH + 4)
            : singleRowH;

        if (cursorY + rowH > maxY) {
          hiddenItemsCount += section.items.length - i;
          break;
        }

        const boxY = cursorY + 1.5;
        nodes.push(
          <g key={item.id}>
            <rect
              x={x}
              y={boxY}
              width={boxSize}
              height={boxSize}
              rx={1.5}
              fill={palette.checkboxFill}
              stroke={checkStroke}
              strokeWidth={0.85}
            />
            {lines.map((line, lIdx) => (
              <text
                key={lIdx}
                x={textX}
                y={boxY + boxSize - 1 + lIdx * lineH}
                fill={palette.bodyFill}
                fontFamily={palette.bodyFont}
                fontSize={fontSize}
                fontWeight={400}
                dominantBaseline="alphabetic"
              >
                {line}
              </text>
            ))}
          </g>
        );
        cursorY += rowH;
      }

      for (let b = 0; b < section.blankRows; b += 1) {
        if (cursorY + blankRowH > maxY) {
          break;
        }
        const boxY = cursorY + 1.5;
        nodes.push(
          <g key={`blank-${section.key}-${b}`}>
            <rect
              x={x}
              y={boxY}
              width={boxSize}
              height={boxSize}
              rx={1.5}
              fill={palette.checkboxFill}
              stroke={checkStroke}
              strokeWidth={0.8}
            />
            <line
              x1={textX}
              y1={boxY + boxSize}
              x2={x + w}
              y2={boxY + boxSize}
              stroke={palette.blankLineStroke}
              strokeWidth={0.55}
            />
          </g>
        );
        cursorY += blankRowH;
      }

      cursorY += sectionGap;
    }

    if (hiddenItemsCount > 0) {
      nodes.push(
        <text
          key="overflow-note"
          x={x}
          y={maxY + 9}
          fill={palette.mutedFill}
          fontFamily={palette.bodyFont}
          fontSize={7}
          fontStyle="italic"
          dominantBaseline="alphabetic"
        >
          {`+${hiddenItemsCount} more — switch to 2-Page Full Size`}
        </text>
      );
    }

    return <g>{nodes}</g>;
  };

  /**
   * 1-Page Combined Layout (Meal Plan left + dashed scissor cut line + Tear-Off Grocery Strip right)
   */
  const renderCombinedPage = () => {
    const gutterW = 20;
    const leftW = Math.round((innerW - gutterW) * 0.655);
    const cutX = innerX + leftW + gutterW / 2;
    const rightX = innerX + leftW + gutterW;
    const rightW = innerW - leftW - gutterW;

    const headerH = 52;
    const bodyStartY = innerY + headerH + 10;
    const bodyH = contentBottomY - bodyStartY;

    const grocerySections = buildGrocerySections(groceries, extraBlankLines, true);
    const grocerySubtitle =
      groceries.length > 0
        ? `${groceries.length} ${groceries.length === 1 ? 'item' : 'items'} · Auto-sorted`
        : 'Categorized shopping strip';

    return (
      <div
        key={`${paper.id}-combined-1`}
        className={`print-sheet-frame mx-auto shrink-0 overflow-hidden ${aspectClass} ${sheetWidthClass} bg-white shadow-[0_12px_32px_rgba(15,23,42,0.12),0_2px_6px_rgba(15,23,42,0.06)] ring-1 ring-slate-900/8`}
      >
        <svg
          ref={(el) => onRegisterSvg(0, el)}
          xmlns="http://www.w3.org/2000/svg"
          width={widthPt}
          height={heightPt}
          viewBox={`0 0 ${widthPt} ${heightPt}`}
          preserveAspectRatio="xMidYMid meet"
          className="w-full max-w-full h-auto block"
          role="img"
          aria-label={`${displayTitle} - Combined Meal Plan and Tear-Off Grocery List`}
        >
          {/* Flat page ground */}
          <rect x={0} y={0} width={widthPt} height={heightPt} fill={palette.pageFill} />

          {/* Left Zone: Weekly Meal Plan Header & 7-Day Grid */}
          {renderZoneHeader({
            x: innerX,
            y: innerY,
            w: leftW,
            h: headerH,
            heading: displayTitle,
            subtext: weekRangeLabel,
            compact: false,
            showHerb: themeId === 'farmhouse-kitchen',
          })}

          {renderMealGrid({
            x: innerX,
            y: bodyStartY,
            w: leftW,
            h: bodyH,
            compact: true,
          })}

          {/* Full-Height Vertical Dashed Tear-Off Cut Line + Vector Scissor Icon */}
          <line
            x1={cutX}
            y1={innerY}
            x2={cutX}
            y2={contentBottomY}
            stroke={palette.cutLineStroke}
            strokeWidth={0.9}
            strokeDasharray="6,4"
          />
          <VectorScissorIcon
            cx={cutX}
            cy={innerY + headerH + 20}
            strokeColor={palette.scissorStroke}
            bgFill={palette.pageFill}
          />

          {/* Right Zone: Tear-Off Auto-Sorted Grocery Strip */}
          {renderZoneHeader({
            x: rightX,
            y: innerY,
            w: rightW,
            h: headerH,
            heading: 'Grocery List',
            subtext: grocerySubtitle,
            compact: true,
            showHerb: false,
          })}

          {renderGroceryColumn({
            x: rightX,
            startY: bodyStartY,
            maxY: contentBottomY - 12,
            w: rightW,
            sections: grocerySections,
            compact: true,
          })}

          {renderFooter(1)}
        </svg>
      </div>
    );
  };

  /**
   * 2-Page Full Size Layout (Page 1: Full-Width Meal Planner, Page 2: Full-Size 2-Column Grocery List)
   */
  const renderTwoPageSet = () => {
    const headerH = 56;
    const bodyStartY = innerY + headerH + 12;

    // Page 1 geometry: Meal grid + bottom Prep & Notes strip
    const notesH = 66;
    const notesGap = 12;
    const mealGridH = contentBottomY - bodyStartY - notesH - notesGap;
    const notesTopY = bodyStartY + mealGridH + notesGap;

    // Page 2 geometry: 2-column balanced auto-sorted grocery list
    const sections = buildGrocerySections(groceries, extraBlankLines, false);
    const colGap = 24;
    const colW = (innerW - colGap) / 2;

    // Balance sections across left & right columns by estimated height while keeping aisle order
    const estimateSectionWeight = (s: GrocerySectionBlock) =>
      2 + s.items.length + s.blankRows;
    const totalWeight = sections.reduce((sum, s) => sum + estimateSectionWeight(s), 0);
    const halfWeight = totalWeight / 2;

    const leftSections: GrocerySectionBlock[] = [];
    const rightSections: GrocerySectionBlock[] = [];
    let leftAcc = 0;

    sections.forEach((sec, idx) => {
      const w = estimateSectionWeight(sec);
      const shouldGoLeft =
        leftSections.length === 0 ||
        (leftAcc + w * 0.55 <= halfWeight && idx < sections.length - 1);
      if (shouldGoLeft) {
        leftSections.push(sec);
        leftAcc += w;
      } else {
        rightSections.push(sec);
      }
    });

    const grocerySubtitle =
      groceries.length > 0
        ? `${weekRangeLabel}  ·  ${groceries.length} ${groceries.length === 1 ? 'item' : 'items'} auto-sorted by aisle`
        : `${weekRangeLabel}  ·  Categorized shopping checklist`;

    return (
      <>
        {/* PAGE 1: Full-Width 7-Day Meal Plan */}
        <div
          key={`${paper.id}-two-page-1`}
          className={`print-sheet-frame mx-auto shrink-0 overflow-hidden ${aspectClass} ${sheetWidthClass} bg-white shadow-[0_12px_32px_rgba(15,23,42,0.12),0_2px_6px_rgba(15,23,42,0.06)] ring-1 ring-slate-900/8`}
        >
          <svg
            ref={(el) => onRegisterSvg(0, el)}
            xmlns="http://www.w3.org/2000/svg"
            width={widthPt}
            height={heightPt}
            viewBox={`0 0 ${widthPt} ${heightPt}`}
            preserveAspectRatio="xMidYMid meet"
            className="w-full max-w-full h-auto block"
            role="img"
            aria-label={`${displayTitle} - Page 1 of 2 (7-Day Meal Plan)`}
          >
            <rect x={0} y={0} width={widthPt} height={heightPt} fill={palette.pageFill} />

            {renderZoneHeader({
              x: innerX,
              y: innerY,
              w: innerW,
              h: headerH,
              heading: displayTitle,
              subtext: weekRangeLabel,
              compact: false,
              showHerb: themeId === 'farmhouse-kitchen',
            })}

            {renderMealGrid({
              x: innerX,
              y: bodyStartY,
              w: innerW,
              h: mealGridH,
              compact: false,
            })}

            {/* Weekly Prep & Kitchen Notes Strip */}
            <g>
              <text
                x={innerX}
                y={notesTopY + 11}
                fill={palette.headingFill}
                fontFamily={palette.bodyFont}
                fontSize={8.2}
                fontWeight={700}
                letterSpacing={0.5}
                dominantBaseline="alphabetic"
              >
                WEEKLY PREP &amp; NOTES
              </text>
              {[0, 1, 2].map((lineIdx) => {
                const ly = notesTopY + 28 + lineIdx * 17;
                return (
                  <line
                    key={lineIdx}
                    x1={innerX}
                    y1={ly}
                    x2={innerX + innerW}
                    y2={ly}
                    stroke={palette.blankLineStroke}
                    strokeWidth={0.6}
                  />
                );
              })}
            </g>

            {renderFooter(1)}
          </svg>
        </div>

        {/* PAGE 2: Full-Size Auto-Sorted Grocery List */}
        <div
          key={`${paper.id}-two-page-2`}
          className={`print-sheet-frame mx-auto shrink-0 overflow-hidden ${aspectClass} ${sheetWidthClass} bg-white shadow-[0_12px_32px_rgba(15,23,42,0.12),0_2px_6px_rgba(15,23,42,0.06)] ring-1 ring-slate-900/8`}
        >
          <svg
            ref={(el) => onRegisterSvg(1, el)}
            xmlns="http://www.w3.org/2000/svg"
            width={widthPt}
            height={heightPt}
            viewBox={`0 0 ${widthPt} ${heightPt}`}
            preserveAspectRatio="xMidYMid meet"
            className="w-full max-w-full h-auto block"
            role="img"
            aria-label={`${displayTitle} - Page 2 of 2 (Auto-Sorted Grocery List)`}
          >
            <rect x={0} y={0} width={widthPt} height={heightPt} fill={palette.pageFill} />

            {renderZoneHeader({
              x: innerX,
              y: innerY,
              w: innerW,
              h: headerH,
              heading: 'Auto-Sorted Grocery List',
              subtext: grocerySubtitle,
              compact: false,
              showHerb: themeId === 'farmhouse-kitchen',
            })}

            {/* Left Column */}
            {renderGroceryColumn({
              x: innerX,
              startY: bodyStartY,
              maxY: contentBottomY - 8,
              w: colW,
              sections: leftSections,
              compact: false,
            })}

            {/* Subtle Center Column Divider */}
            <line
              x1={innerX + colW + colGap / 2}
              y1={bodyStartY}
              x2={innerX + colW + colGap / 2}
              y2={contentBottomY - 6}
              stroke={palette.ruleLight}
              strokeWidth={0.5}
            />

            {/* Right Column */}
            {renderGroceryColumn({
              x: innerX + colW + colGap,
              startY: bodyStartY,
              maxY: contentBottomY - 8,
              w: colW,
              sections: rightSections,
              compact: false,
            })}

            {renderFooter(2)}
          </svg>
        </div>
      </>
    );
  };

  return layoutMode === 'two-page' ? renderTwoPageSet() : renderCombinedPage();
}
