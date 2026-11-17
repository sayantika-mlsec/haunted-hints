import { requirePositive } from "./guards";

function checkList(fn: string, resistances: readonly number[]): void {
  if (!Array.isArray(resistances) || resistances.length === 0) {
    throw new RangeError(`${fn}: argument "resistances" must be a non-empty list`);
  }
  resistances.forEach((r, index) => {
    requirePositive(fn, `resistances[${index}]`, r);
  });
}

export function seriesResistance(resistances: readonly number[]): number {
  checkList("seriesResistance", resistances);
  let total = 0;
  for (const r of resistances) {
    total += r;
  }
  return total;
}

export function parallelResistance(resistances: readonly number[]): number {
  checkList("parallelResistance", resistances);
  let inverseSum = 0;
  for (const r of resistances) {
    inverseSum += 1 / r;
  }
  return 1 / inverseSum;
}
