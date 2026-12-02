import { useId } from "react";
import type { Dispatch, ReactNode } from "react";
import { displayNumber, parseAnswer } from "skeleton";
import {
  ceilCents,
  floorCents,
  gridCentsToPrice,
  multiplyDecimal,
  toDecimal,
  wholeToNumber,
} from "../src/rounding";
import type { Formatter } from "./display";
import type { FormAction, FormState } from "./form-state";

export const SLIDER_DISABLED_KEY = "trade.slider.disabled-reason";

const PRICE_DECIMALS = 2;
const ONE_CENT = 1n;
const DOUBLE = 2;

/** Slider limits in whole cents, or null when the range is empty or cannot be held as numbers. */
export interface SliderRanges {
  readonly stop: { readonly min: number; readonly max: number } | null;
  readonly target: { readonly min: number; readonly max: number } | null;
}

const NO_RANGES: SliderRanges = { stop: null, target: null };

/**
 * Stop: 1 cent up to the greatest grid price below the buy price.
 * Target: the least grid price above the buy price up to the search limit
 * (the least grid price at or above twice the buy price, as in the break-even search).
 */
export function sliderRanges(buyPriceText: string): SliderRanges {
  const parsed = parseAnswer(buyPriceText);
  if (!parsed.ok || !(parsed.value > 0)) return NO_RANGES;
  try {
    const d = toDecimal(parsed.value);
    const floor = floorCents(d);
    const onGrid = ceilCents(d, 0n) === floor;
    const stopMax = onGrid ? floor - ONE_CENT : floor;
    const targetMin = floor + ONE_CENT;
    const targetMax = ceilCents(multiplyDecimal(d, toDecimal(DOUBLE)), 0n);
    return {
      stop: stopMax >= ONE_CENT ? { min: wholeToNumber(ONE_CENT), max: wholeToNumber(stopMax) } : null,
      target: targetMin <= targetMax ? { min: wholeToNumber(targetMin), max: wholeToNumber(targetMax) } : null,
    };
  } catch {
    return NO_RANGES;
  }
}

/** The slider position of a price text, in whole cents. An unreadable text gives the minimum. */
function positionOf(text: string, min: number): number {
  const parsed = parseAnswer(text);
  if (!parsed.ok || !(parsed.value > 0)) return min;
  try {
    return wholeToNumber(floorCents(toDecimal(parsed.value)));
  } catch {
    return min;
  }
}

interface SliderProps {
  readonly label: string;
  readonly text: string;
  readonly range: { readonly min: number; readonly max: number } | null;
  readonly disabled: boolean;
  readonly reason: string;
  readonly fmt: Formatter;
  readonly onMove: (text: string) => void;
}

function Slider({ label, text, range, disabled, reason, fmt, onMove }: SliderProps): ReactNode {
  const id = useId();
  const reasonId = id + "-reason";
  const off = disabled || range === null;
  const min = range === null ? 0 : range.min;
  const max = range === null ? 0 : range.max;
  const position = positionOf(text, min);
  return (
    <div className="trade-field trade-slider">
      <label htmlFor={id}>{label}</label>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={1}
        value={position}
        disabled={off}
        aria-describedby={off ? reasonId : undefined}
        onChange={(event) => {
          // The box gets the plain text, never the hidden label.
          onMove(displayNumber(gridCentsToPrice(Number(event.target.value)), PRICE_DECIMALS));
        }}
      />
      <output htmlFor={id} className="trade-slider-value">
        {fmt(gridCentsToPrice(position), PRICE_DECIMALS)}
      </output>
      {off ? (
        <p id={reasonId} className="trade-slider-reason">
          {reason}
        </p>
      ) : null}
    </div>
  );
}

export const RISK_SLIDER_MIN = 0.25;
export const RISK_SLIDER_MAX = 3;
export const RISK_SLIDER_STEP = 0.25;

/**
 * The slider position of a typed Risk text: the parsed number held to 0.25 to 3.
 * For display only. The typed text in the form is not changed. Unreadable text gives the minimum.
 */
export function riskSliderValue(text: string): number {
  const parsed = parseAnswer(text);
  if (!parsed.ok || !Number.isFinite(parsed.value)) return RISK_SLIDER_MIN;
  if (parsed.value < RISK_SLIDER_MIN) return RISK_SLIDER_MIN;
  if (parsed.value > RISK_SLIDER_MAX) return RISK_SLIDER_MAX;
  return parsed.value;
}

export interface RiskSliderProps {
  readonly label: string;
  /** The typed Risk text of the form. */
  readonly text: string;
  readonly disabled: boolean;
  /** A calm note line under the slider, or null for none. */
  readonly note?: string | null;
  /** Called with the new text, which the caller writes to the same field as the Risk number box. */
  readonly onMove: (text: string) => void;
}

/**
 * The Risk per trade row of the Stage: label, the current value with a percent sign, and a range from 0.25 to 3.
 * The label is a span named by aria-labelledby, so the Risk number box keeps the only label element with that text.
 */
export function RiskSlider({ label, text, disabled, note = null, onMove }: RiskSliderProps): ReactNode {
  const id = useId();
  const labelId = id + "-label";
  const value = riskSliderValue(text);
  // The label shows a valid typed number as typed; the handle stays held to the slider range.
  const typed = parseAnswer(text);
  const shown = typed.ok && Number.isFinite(typed.value) ? typed.value : value;
  return (
    <div className="trade-field trade-slider trade-risk-slider">
      <span id={labelId} className="trade-slider-label">
        {label}
      </span>
      <input
        id={id}
        type="range"
        min={RISK_SLIDER_MIN}
        max={RISK_SLIDER_MAX}
        step={RISK_SLIDER_STEP}
        value={value}
        disabled={disabled}
        aria-labelledby={labelId}
        onChange={(event) => {
          onMove(String(Number(event.target.value)));
        }}
      />
      <output htmlFor={id} className="trade-slider-value">
        {displayNumber(shown, 2) + "%"}
      </output>
      {note === null ? null : <p className="trade-field-note">{note}</p>}
    </div>
  );
}

export interface SlidersProps {
  readonly form: FormState;
  readonly dispatch: Dispatch<FormAction>;
  /** true while the buy price has a Rule_Error */
  readonly buyPriceInvalid: boolean;
  /** true while a Learning_Problem has started */
  readonly disabled: boolean;
  readonly fmt: Formatter;
  readonly t: (key: string) => string;
}

export function Sliders({ form, dispatch, buyPriceInvalid, disabled, fmt, t }: SlidersProps): ReactNode {
  const ranges = buyPriceInvalid ? NO_RANGES : sliderRanges(form.buyPrice);
  const reason = t(SLIDER_DISABLED_KEY);
  return (
    <div className="trade-group trade-sliders">
      <Slider
        label={t("trade.slider.stop")}
        text={form.stop}
        range={ranges.stop}
        disabled={disabled}
        reason={reason}
        fmt={fmt}
        onMove={(text) => {
          dispatch({ type: "move-slider", field: "stop", text });
        }}
      />
      <Slider
        label={t("trade.slider.target")}
        text={form.target}
        range={ranges.target}
        disabled={disabled}
        reason={reason}
        fmt={fmt}
        onMove={(text) => {
          dispatch({ type: "move-slider", field: "target", text });
        }}
      />
    </div>
  );
}
