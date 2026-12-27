import type { DisplayDrawParams } from "@busy-app/busy-lib";
import { currentPercent, formatRemaining, remainingFormats, type Account, type UsageWindow } from "./usage.ts";

export type Element = DisplayDrawParams["elements"][number];

/** The front display is 72×16. */
const WIDTH = 72;

const GREY = "#9E9E9EFF";
const BAR_BORDER = "#616161FF";
const GREEN = "#66BB6AFF";
const AMBER = "#FFB300FF";
const RED = "#EF5350FF";
const PROVIDER_COLORS: Record<string, string> = {
  claude: "#D97757FF",
  codex: "#FFFFFFFF",
};

/** Pixel width of a string in a font; the device build provides the real one. */
export type MeasureText = (text: string, font: "tiny" | "small" | "extra_large") => number;

/**
 * Numbers and names use the "small" font, whose digits are 5 pixels tall; "tiny" (4 pixels) makes
 * 4, 9 and d hard to tell apart. Drawn at y, small glyphs fill rows y+2 to y+6, so rows -1 and 8
 * fill 1-5 and 10-14. The account name keeps "tiny" because small descenders would not fit.
 */
const FONT = "small";
const ROW_Y = [-1, 8];
/** A lone window sits in the middle. */
const SINGLE_ROW_Y = 3;
/** Small glyphs start this many rows below their y. */
const GLYPH_TOP = 2;
/** Tiny glyphs fill rows y+1 to y+4; this leaves rows 14-15 for descenders such as g and y. */
const ACCOUNT_Y = 9;

/** Room for a window name such as "30d"; a wider name, such as "MON", moves the bar right. */
const MIN_NAME_WIDTH = 13;
/** The bar ends before this column, or sooner when a value as wide as "100%" needs the room. */
const BAR_END = 56;
const BAR_HEIGHT = 5;

/** Where each column starts, and how wide the label and the bar are. */
interface Columns {
  labelWidth: number;
  nameX: number;
  barX: number;
  barWidth: number;
}

/**
 * Capitals are wider: uppercase widens the label column to fit "CLAUDE", "COPILOT" and "CURSOR"
 * (up to 30 pixels) and narrows the bar. The bar starts after the widest window name on the page
 * and keeps a blank column before the widest value.
 */
function columns(style: TextStyle, windows: UsageWindow[], nowSeconds: number): Columns {
  const labelWidth = style.uppercase ? 30 : 25;
  const nameX = labelWidth + 2;
  const names = windows.map((window) => style.measure(windowName(window, style), FONT));
  const values = windows.flatMap((window) => {
    const percent = currentPercent(window, nowSeconds);
    return percent === null ? [] : [style.measure(barValue(window, percent, nowSeconds, style), FONT)];
  });
  const barX = nameX + Math.max(MIN_NAME_WIDTH, ...names);
  const barEnd = Math.min(BAR_END, WIDTH - 1 - Math.max(0, ...values));
  return { labelWidth, nameX, barX, barWidth: barEnd - barX };
}

/** Cuts text to fit a width, dropping characters from the end. */
function fit(text: string, width: number, measure: MeasureText, font: "tiny" | "small"): string {
  let fitted = text;
  while (fitted.length > 1 && measure(fitted, font) > width) fitted = fitted.slice(0, -1);
  return fitted;
}

const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

/** How text is drawn, from the app's settings. */
export interface TextStyle {
  measure: MeasureText;
  /** Draw every label in capitals; digits and symbols are unchanged. */
  uppercase: boolean;
}

const cased = (text: string, style: TextStyle) => (style.uppercase ? text.toUpperCase() : text);

function barColor(percent: number): string {
  if (percent >= 90) return RED;
  if (percent >= 70) return AMBER;
  return GREEN;
}

/** Window names are cut to three characters. */
const windowName = (window: UsageWindow, style: TextStyle) => cased(window.name.slice(0, 3), style);

/** The value after a window's bar: the percentage, or for a full window the time until it resets. */
function barValue(window: UsageWindow, percent: number, nowSeconds: number, style: TextStyle): string {
  const full = percent >= 100 && window.resetsAt !== null;
  return cased(full ? formatRemaining(window.resetsAt ?? 0, nowSeconds) : `${Math.round(percent)}%`, style);
}

function windowElements(
  window: UsageWindow,
  row: number,
  y: number,
  nowSeconds: number,
  style: TextStyle,
  { nameX, barX, barWidth }: Columns,
): Element[] {
  const name = windowName(window, style);
  const percent = currentPercent(window, nowSeconds);
  if (percent === null) {
    // No limit to draw against: the value takes the bar's place, and the name gives way to it.
    const value = fit(cased(window.value ?? "", style), WIDTH - nameX, style.measure, FONT);
    const room = WIDTH - style.measure(value, FONT) - nameX;
    const shortName = fit(name, room, style.measure, FONT);
    const elements: Element[] = [
      {
        id: `w${row}_value`,
        type: "text",
        x: WIDTH,
        y,
        align: "top_right",
        text: value,
        font: FONT,
        color: "#FFFFFFFF",
      },
    ];
    if (style.measure(shortName, FONT) <= room) {
      elements.unshift({ id: `w${row}_name`, type: "text", x: nameX, y, text: shortName, font: FONT, color: GREY });
    }
    return elements;
  }
  const full = percent >= 100;
  const fill = Math.round((Math.min(percent, 100) / 100) * (barWidth - 2));

  const elements: Element[] = [
    { id: `w${row}_name`, type: "text", x: nameX, y, text: name, font: FONT, color: GREY },
    {
      id: `w${row}_box`,
      type: "rectangle",
      x: barX,
      y: y + GLYPH_TOP,
      width: barWidth,
      height: BAR_HEIGHT,
      border_width: 1,
      border_color: BAR_BORDER,
      fill: "none",
    },
    {
      id: `w${row}_value`,
      type: "text",
      x: WIDTH,
      y,
      align: "top_right",
      text: barValue(window, percent, nowSeconds, style),
      font: FONT,
      color: full ? RED : "#FFFFFFFF",
    },
  ];
  if (fill > 0) {
    elements.push({
      id: `w${row}_fill`,
      type: "rectangle",
      x: barX + 1,
      y: y + GLYPH_TOP + 1,
      width: fill,
      height: BAR_HEIGHT - 2,
      border_width: 0,
      fill: "solid",
      fill_colors: [barColor(percent)],
    });
  }
  return elements;
}

/** Shown when a window has not started, so it has no reset time yet. */
const NO_RESET = "--";

/** One window's texts on a page that shows resets; percent is null for a window without a limit. */
interface ResetRow {
  percent: number | null;
  reset: string;
}

interface ResetLayout {
  nameX: number;
  /** The percentage's right edge. */
  percentRight: number;
  rows: ResetRow[];
}

/**
 * Lays out each window as its name, percentage and time to reset, in the most detailed time format
 * that fits every row. Null when no window has a coming reset or the texts do not fit; the page
 * then draws bars. A glyph's advance ends in a blank column, so columns may touch.
 */
function resetLayout(
  labels: Element[],
  windows: UsageWindow[],
  nowSeconds: number,
  style: TextStyle,
): ResetLayout | null {
  const limited = windows.filter((window) => window.usedPercent !== null);
  const coming = (window: UsageWindow) => window.resetsAt !== null && window.resetsAt > nowSeconds;
  if (!limited.some(coming)) return null;

  const widest = (texts: string[], font: "tiny" | "small" = FONT) =>
    Math.max(0, ...texts.map((text) => style.measure(text, font)));
  const labelWidth = Math.max(
    ...labels.map((label) => (label.type === "text" ? widest([label.text], label.font === "tiny" ? "tiny" : FONT) : 0)),
  );
  const nameX = labelWidth + 1;
  const nameWidth = widest(limited.map((window) => windowName(window, style)));
  const percentWidth = widest(limited.map((window) => `${Math.round(currentPercent(window, nowSeconds) ?? 0)}%`));
  for (const format of [0, 1, 2]) {
    const rows = windows.map((window) => ({
      percent: currentPercent(window, nowSeconds),
      reset: coming(window) ? cased(remainingFormats(window.resetsAt ?? 0, nowSeconds)[format], style) : NO_RESET,
    }));
    const resetWidth = widest(rows.filter((row) => row.percent !== null).map((row) => row.reset));
    if (nameX + nameWidth + percentWidth + resetWidth <= WIDTH) {
      return { nameX, percentRight: WIDTH - resetWidth, rows };
    }
  }
  return null;
}

/** A window's name, how much of it is used, and the time until it resets. */
function resetElements(
  window: UsageWindow,
  row: number,
  y: number,
  percent: number,
  reset: string,
  style: TextStyle,
  { nameX, percentRight }: ResetLayout,
): Element[] {
  const text = { type: "text", y, font: FONT } as const;
  return [
    { ...text, id: `w${row}_name`, x: nameX, text: windowName(window, style), color: GREY },
    {
      ...text,
      id: `w${row}_value`,
      x: percentRight,
      align: "top_right",
      text: `${Math.round(percent)}%`,
      color: barColor(percent),
    },
    { ...text, id: `w${row}_reset`, x: WIDTH, align: "top_right", text: reset, color: "#FFFFFFFF" },
  ];
}

/** The rolling window that Claude and Codex call the current session. */
const SESSION = "5h";
/**
 * The build packages only the fonts it finds written as `font: "name"`, so the elements below spell
 * this one out. Its digits are 10 pixels tall: drawn at -2 they fill rows 0-9, above a bar on rows 12-15.
 */
const LARGE = "extra_large";
const LARGE_Y = -2;

/**
 * The current session alone, across the whole screen: percentage, time to reset, and a bar. There
 * is no room for a name, so the percentage's colour identifies the provider and only providers with
 * a colour of their own get this page. Null when another window is full, because the session's
 * number would then hide the limit that blocks the account.
 */
export function sessionFrame(account: Account, nowSeconds: number, style: TextStyle): Element[] | null {
  const color = PROVIDER_COLORS[account.provider];
  const session = account.windows.find((window) => window.name === SESSION);
  if (color === undefined || account.error !== null || !session) return null;
  const percent = currentPercent(session, nowSeconds);
  if (percent === null) return null;
  if (account.windows.some((window) => window !== session && (currentPercent(window, nowSeconds) ?? 0) >= 100)) {
    return null;
  }

  const used = `${Math.round(percent)}%`;
  const formats =
    session.resetsAt !== null && session.resetsAt > nowSeconds
      ? remainingFormats(session.resetsAt, nowSeconds).map((text) => cased(text, style))
      : [NO_RESET];
  const room = WIDTH - style.measure(used, LARGE) - 1;
  const reset = formats.find((text) => style.measure(text, LARGE) <= room) ?? formats[formats.length - 1];
  const elements: Element[] = [
    { id: "s_percent", type: "text", x: 0, y: LARGE_Y, text: used, font: "extra_large", color },
    {
      id: "s_reset",
      type: "text",
      x: WIDTH,
      y: LARGE_Y,
      align: "top_right",
      text: reset,
      font: "extra_large",
      color: GREY,
    },
    {
      id: "s_box",
      type: "rectangle",
      x: 0,
      y: 12,
      width: WIDTH,
      height: 4,
      border_width: 1,
      border_color: BAR_BORDER,
      fill: "none",
    },
  ];
  const fill = Math.round((Math.min(percent, 100) / 100) * (WIDTH - 2));
  if (fill > 0) {
    elements.push({
      id: "s_fill",
      type: "rectangle",
      x: 1,
      y: 13,
      width: fill,
      height: 2,
      border_width: 0,
      fill: "solid",
      fill_colors: [barColor(percent)],
    });
  }
  return elements;
}

/** Three columns: "Session" needs the first to be wider; "4h59m" and "6d23h" fill the others. */
const COLUMNS = [
  { x: 0, width: 26 },
  { x: 27, width: 22 },
  { x: 50, width: 22 },
];
/** Tiny labels fill rows 0-3, percentages rows 5-9, and times to reset rows 11-15. */
const LABEL_Y = -1;
const PERCENT_Y = 3;
const RESET_Y = 9;

/** A column's heading: "Session" and "Week" for the account's windows, or the model's name. */
function heading(window: UsageWindow, width: number, style: TextStyle): string {
  if (window.name === SESSION) {
    const text = cased("Session", style);
    return style.measure(text, "tiny") <= width ? text : cased("Now", style);
  }
  const text = window.name === "7d" ? "Week" : window.name;
  // Descenders would run into the percentage, so a name such as "Opus" is drawn in capitals.
  return fit(/[gjpqy]/.test(text) ? text.toUpperCase() : cased(text, style), width, style.measure, "tiny");
}

/**
 * Three limits side by side, each with its usage and time to reset: Claude's session, week and
 * model limit. Like the session page it has no account name, only the provider's colour. Null when
 * the account has fewer than three limits, which fit the named page.
 */
export function overviewFrame(account: Account, nowSeconds: number, style: TextStyle): Element[] | null {
  const color = PROVIDER_COLORS[account.provider];
  const windows = account.windows.filter((window) => window.usedPercent !== null).slice(0, COLUMNS.length);
  if (color === undefined || account.error !== null || windows.length < COLUMNS.length) return null;
  return windows.flatMap((window, column): Element[] => {
    const { x, width } = COLUMNS[column];
    const percent = currentPercent(window, nowSeconds) ?? 0;
    const formats =
      window.resetsAt !== null && window.resetsAt > nowSeconds
        ? remainingFormats(window.resetsAt, nowSeconds).map((text) => cased(text, style))
        : [NO_RESET];
    const reset = formats.find((text) => style.measure(text, FONT) <= width) ?? formats[formats.length - 1];
    return [
      { id: `c${column}_name`, type: "text", x, y: LABEL_Y, text: heading(window, width, style), font: "tiny", color },
      {
        id: `c${column}_percent`,
        type: "text",
        x,
        y: PERCENT_Y,
        text: `${Math.round(percent)}%`,
        font: FONT,
        color: barColor(percent),
      },
      { id: `c${column}_reset`, type: "text", x, y: RESET_Y, text: reset, font: FONT, color: "#FFFFFFFF" },
    ];
  });
}

/** The elements for one account's page. */
export function accountFrame(account: Account, nowSeconds: number, style: TextStyle): Element[] {
  const windows = account.error === null ? account.windows.slice(0, ROW_Y.length) : [];
  const layout = columns(style, windows, nowSeconds);
  const label = (text: string, font: "tiny" | "small") =>
    fit(cased(text, style), layout.labelWidth, style.measure, font);
  // A message in the window area; its last blank column may fall past the screen's edge.
  const notice = (text: string, color: string): Element => ({
    id: "w0_name",
    type: "text",
    x: layout.nameX,
    y: SINGLE_ROW_Y,
    text: fit(cased(text, style), WIDTH + 1 - layout.nameX, style.measure, FONT),
    font: FONT,
    color,
  });
  const elements: Element[] = [
    {
      id: "provider",
      type: "text",
      x: 0,
      y: ROW_Y[0],
      text: label(account.providerName ?? capitalize(account.provider), FONT),
      font: FONT,
      color: PROVIDER_COLORS[account.provider] ?? "#FFFFFFFF",
    },
    {
      id: "account",
      type: "text",
      x: 0,
      y: ACCOUNT_Y,
      text: label(account.account, "tiny"),
      font: "tiny",
      color: account.blocked ? RED : GREY,
    },
  ];
  if (account.error !== null) {
    elements.push(notice(account.error, RED));
    return elements;
  }
  const resets = resetLayout(elements, windows, nowSeconds, style);
  windows.forEach((window, row) => {
    const y = windows.length === 1 ? SINGLE_ROW_Y : ROW_Y[row];
    const shown = resets?.rows[row];
    if (resets && shown && shown.percent !== null) {
      elements.push(...resetElements(window, row, y, shown.percent, shown.reset, style, resets));
      return;
    }
    elements.push(...windowElements(window, row, y, nowSeconds, style, layout));
  });
  if (windows.length === 0) elements.push(notice("no data", GREY));
  return elements;
}

/** A one-line message, such as when the hub cannot be reached. */
export function messageFrame(text: string, style: TextStyle): Element[] {
  return [
    {
      id: "message",
      type: "text",
      x: WIDTH / 2,
      y: 8,
      align: "center",
      text: cased(text, style),
      font: "small",
      color: GREY,
    },
  ];
}
