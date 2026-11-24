// Named constants of the Losing-streak simulator.

/** Number of pretend Runs in one simulation. */
export const RUN_COUNT = 2000;
/** Win chances are whole steps out of this many (basis points). */
export const WIN_SCALE = 10000;
/** Largest Trades_Per_Run the learner may type. */
export const MAX_TRADES_PER_RUN = 1000;
/** Starting Trades_Per_Run. */
export const DEFAULT_TRADES_PER_RUN = 100;
/** Starting Check_Length. */
export const DEFAULT_CHECK_LENGTH = 5;

/** Seed numbers: Seed = (BASE_SEED + (counter % SEED_COUNTER_LIMIT) * SEED_STEP) % SEED_MODULUS. */
export const BASE_SEED = 2463534242;
export const SEED_STEP = 2654435761;
export const SEED_MODULUS = 4294967295;
export const SEED_COUNTER_LIMIT = 3000000;
