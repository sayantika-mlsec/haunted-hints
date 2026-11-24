import { BASE_SEED, SEED_COUNTER_LIMIT, SEED_MODULUS, SEED_STEP } from "./constants";

/**
 * Seed from the Seed_Counter.
 * Seed = (BASE_SEED + (counter % SEED_COUNTER_LIMIT) * SEED_STEP) % SEED_MODULUS.
 * The largest product is below 2^53, so the arithmetic is exact.
 */
export function seedFor(counter: number): number {
  return (BASE_SEED + (counter % SEED_COUNTER_LIMIT) * SEED_STEP) % SEED_MODULUS;
}
