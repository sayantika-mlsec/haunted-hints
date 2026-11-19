/**
 * The Given_Value shown as the battery voltage in each Step of the Practise circuit,
 * by Step id. `null` means no label (mains, not a battery).
 */
export const BATTERY_GIVEN_MAP: Readonly<Record<string, string | null>> = {
  "ohm-1-s1": "ohm-1-g1",
  "ohm-1-s2": "ohm-1-g3",
  "series-1-s1": "series-1-g1",
  "series-1-s2": "series-1-g1",
  "series-1-s3": "series-1-g1",
  "parallel-1-s1": "parallel-1-g1",
  "parallel-1-s2": "parallel-1-g1",
  "parallel-1-s3": "parallel-1-g1",
  "power-1-s1": "power-1-g1",
  "power-1-s2": "power-1-g1",
  "power-1-s3": "power-1-g3",
  "energy-1-s1": null,
  "energy-1-s2": null,
  "energy-1-s3": null,
};
