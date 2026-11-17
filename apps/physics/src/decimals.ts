import type { DecimalsFor } from "skeleton/react";

export type DecimalsTable = Readonly<Record<string, number>>;

/** Builds the decimals function from a table. An unknown id throws an Error that names it. */
export function makeDecimalsFor(table: DecimalsTable): DecimalsFor {
  return (id: string): number => {
    if (!Object.prototype.hasOwnProperty.call(table, id)) {
      throw new Error(`No decimals entry for id "${id}"`);
    }
    return table[id] as number;
  };
}
