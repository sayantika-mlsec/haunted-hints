import type { ReactNode } from "react";
import { displayNumber } from "skeleton";
import type { DecimalsFor } from "skeleton/react";
import { KEYS } from "../keys";
import type { ExploreValues } from "./compute";
import type { ExploreData } from "./types";

export function ResultTable(props: {
  data: ExploreData;
  values: ExploreValues;
  t: (key: string) => string;
  decimalsFor: DecimalsFor;
}): ReactNode {
  const { data, values, t, decimalsFor } = props;
  return (
    <table className="hh-physics-results">
      <thead>
        <tr>
          <th scope="col">{t(KEYS.result.columnQuantity)}</th>
          <th scope="col">{t(KEYS.result.columnBefore)}</th>
          <th scope="col">{t(KEYS.result.columnAfter)}</th>
        </tr>
      </thead>
      <tbody>
        {data.outputs.map((output) => {
          const pair = Object.prototype.hasOwnProperty.call(values, output.id) ? values[output.id] : undefined;
          if (pair === undefined) {
            throw new Error(`ResultTable: output ${output.id} has no value`);
          }
          const decimals = decimalsFor(output.id);
          return (
            <tr key={output.id}>
              <th scope="row">{t(output.labelKey)}</th>
              <td>{displayNumber(pair.before, decimals) + "\u00a0" + output.unit}</td>
              <td>{displayNumber(pair.after, decimals) + "\u00a0" + output.unit}</td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}
