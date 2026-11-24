import { isFiniteNumber } from "../finite";
import { MAX_TRADES_PER_RUN } from "./constants";

export type SimErrorCode = "sim:trades-invalid" | "sim:streak-invalid";

export interface SimError {
  readonly code: SimErrorCode;
}

function isWhole(x: number): boolean {
  return isFiniteNumber(x) && x % 1 === 0;
}

/**
 * Checks Trades_Per_Run first, then Check_Length.
 * When trades is invalid, the streak error is reported only when checkLength
 * is not a whole number of at least 1.
 * When trades is valid, checkLength must be a whole number from 1 to trades.
 */
export function validateSimInput(trades: number, checkLength: number): readonly SimError[] {
  const errors: SimError[] = [];
  const tradesOk = isWhole(trades) && trades >= 1 && trades <= MAX_TRADES_PER_RUN;
  if (!tradesOk) {
    errors.push({ code: "sim:trades-invalid" });
  }
  const upper = tradesOk ? trades : Infinity;
  const streakOk = isWhole(checkLength) && checkLength >= 1 && checkLength <= upper;
  if (!streakOk) {
    errors.push({ code: "sim:streak-invalid" });
  }
  return errors;
}
