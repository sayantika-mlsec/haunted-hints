// xorshift32 generator (shifts 13, 17, 5). All states are unsigned 32-bit.
import { SEED_MODULUS, WIN_SCALE } from "./constants";

/** State from a whole Seed: always 1 to 4294967295, never 0. */
export function seedToState(seed: number): number {
  return (seed % SEED_MODULUS) + 1;
}

/** One xorshift32 step. */
export function nextState(state: number): number {
  let s = state;
  s = (s ^ (s << 13)) >>> 0;
  s = (s ^ (s >>> 17)) >>> 0;
  s = (s ^ (s << 5)) >>> 0;
  return s;
}

/** A trade wins when the state, taken modulo WIN_SCALE, is below the win basis points. */
export function isWin(state: number, winBasisPoints: number): boolean {
  return state % WIN_SCALE < winBasisPoints;
}
