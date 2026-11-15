import { describe, expect, test } from "vitest";
import { displayNumber, parseAnswer, trimWs } from "skeleton";

const ok = (value: number) => ({ ok: true, value });
const no = (reason: string) => ({ ok: false, reason });

describe("trimWs", () => {
  test("removes space, tab, CR, LF only", () => {
    // " \t\r\n5\n\r\t " -> strip 4 leading + 4 trailing -> "5"
    expect(trimWs(" \t\r\n5\n\r\t ")).toBe("5");
    // U+00A0 (no-break space) is not in the set, so it stays.
    expect(trimWs("\u00A05")).toBe("\u00A05");
  });
});

describe("parseAnswer accepted forms", () => {
  test("sign", () => {
    // "-3" -> sign "-", digits "3" -> -3 ; "+3" -> 3
    expect(parseAnswer("-3")).toEqual(ok(-3));
    expect(parseAnswer("+3")).toEqual(ok(3));
  });

  test("decimal point forms", () => {
    // "2.5" -> 2.5 ; "5." -> 5 ; ".5" -> 0.5
    expect(parseAnswer("2.5")).toEqual(ok(2.5));
    expect(parseAnswer("5.")).toEqual(ok(5));
    expect(parseAnswer(".5")).toEqual(ok(0.5));
  });

  test("exponent", () => {
    // "1e3" -> 1 x 10^3 = 1000 ; "2.5E-2" -> 2.5 x 0.01 = 0.025
    expect(parseAnswer("1e3")).toEqual(ok(1000));
    expect(parseAnswer("2.5E-2")).toEqual(ok(0.025));
    expect(parseAnswer("1e+2")).toEqual(ok(100));
  });

  test("surrounding whitespace is trimmed", () => {
    // "  \t 12.5 \r\n" -> trim -> "12.5" -> 12.5
    expect(parseAnswer("  \t 12.5 \r\n")).toEqual(ok(12.5));
  });

  test("64 characters after trim is accepted", () => {
    // "1" + 63 zeros = 64 chars -> accepted -> 1e63
    expect(parseAnswer("1" + "0".repeat(63))).toEqual(ok(1e63));
  });
});

describe("parseAnswer Bengali digits", () => {
  test("Bengali text for 2.5", () => {
    // ২ -> 2, "." stays, ৫ -> 5 -> "2.5" -> 2.5
    expect(parseAnswer("\u09E8.\u09EB")).toEqual(ok(2.5));
  });

  test("all ten digits convert", () => {
    // U+09E6..U+09EF -> 0..9 -> "0123456789" -> 123456789
    expect(parseAnswer("\u09E6\u09E7\u09E8\u09E9\u09EA\u09EB\u09EC\u09ED\u09EE\u09EF")).toEqual(
      ok(123456789),
    );
  });

  test("mixed Bengali and Western digits", () => {
    // ১ -> 1, ২ -> 2, "." , 5 -> "12.5" -> 12.5
    expect(parseAnswer("\u09E7\u09E8.5")).toEqual(ok(12.5));
    // "-" + ১ + "e" + ২ -> "-1e2" -> -100
    expect(parseAnswer("-\u09E7e\u09E8")).toEqual(ok(-100));
  });

  test("conversion happens before trim", () => {
    // " ৩ " -> " 3 " -> "3" -> 3
    expect(parseAnswer(" \u09E9 ")).toEqual(ok(3));
  });
});

describe("parseAnswer rejections", () => {
  test("empty and whitespace-only", () => {
    // "" -> length 0 -> empty-input ; " \t\r\n" -> trim -> "" -> empty-input
    expect(parseAnswer("")).toEqual(no("empty-input"));
    expect(parseAnswer(" \t\r\n")).toEqual(no("empty-input"));
  });

  test.each([
    [",", "2,5", "comma as decimal mark"],
    ["NaN", "NaN", "NaN"],
    ["Infinity", "Infinity", "Infinity"],
    [".", ".", "lone point"],
    ["e5", "e5", "bare exponent"],
    ["1e", "1e", "exponent with no digits"],
    ["1 2", "1 2", "inner space"],
  ])("%s -> not-a-number (%s)", (_label, text) => {
    // Each text fails the form check, so reason is not-a-number.
    expect(parseAnswer(text)).toEqual(no("not-a-number"));
  });

  test("65 characters", () => {
    // "1" + 64 zeros = 65 chars > 64 -> not-a-number
    expect(parseAnswer("1" + "0".repeat(64))).toEqual(no("not-a-number"));
  });

  test("1e999 is out-of-range", () => {
    // Matches the form; 10^999 exceeds the largest double -> Infinity
    expect(parseAnswer("1e999")).toEqual(no("out-of-range"));
  });
});

describe("parseAnswer does not round", () => {
  test("keeps the nearest double", () => {
    // "0.1" -> nearest double to 0.1, same as the literal 0.1
    expect(parseAnswer("0.1")).toEqual(ok(0.1));
    // "4.5004" stays 4.5004, not 4.50
    expect(parseAnswer("4.5004")).toEqual(ok(4.5004));
    // "1.005" stays 1.005, not 1.01
    expect(parseAnswer("1.005")).toEqual(ok(1.005));
  });
});

describe("displayNumber", () => {
  test("exact ties round half away from zero", () => {
    // 2.5 at 0 decimals: exact tie between 2 and 3, away from zero -> "3"
    expect(displayNumber(2.5, 0)).toBe("3");
    // -2.5: magnitude 2.5 -> "3", sign restored -> "-3"
    expect(displayNumber(-2.5, 0)).toBe("-3");
    // 0.5 at 0: tie between 0 and 1 -> "1"
    expect(displayNumber(0.5, 0)).toBe("1");
    // 0.125 at 2 decimals (exact in binary): tie between 0.12 and 0.13 -> "0.13"
    expect(displayNumber(0.125, 2)).toBe("0.13");
  });

  test("1.005 is not a binary tie and rounds down", () => {
    // double 1.005 is 1.00499999999999989... -> below the tie -> "1.00"
    expect(displayNumber(1.005, 2)).toBe("1.00");
  });

  test("pads with zeros", () => {
    // 4 at 2 decimals -> "4.00"
    expect(displayNumber(4, 2)).toBe("4.00");
  });

  test("negative zero and negative values that round to zero", () => {
    // -0 -> magnitude 0 -> "0.00"
    expect(displayNumber(-0, 2)).toBe("0.00");
    // -0.001 at 2 decimals: magnitude 0.001 -> "0.00" is zero -> no sign
    expect(displayNumber(-0.001, 2)).toBe("0.00");
  });

  test("magnitude 1e21 and above", () => {
    // 1e21 -> BigInt digits "1" + 21 zeros
    expect(displayNumber(1e21, 0)).toBe("1" + "0".repeat(21));
    // at 2 decimals append ".00"
    expect(displayNumber(1e21, 2)).toBe("1" + "0".repeat(21) + ".00");
    // negative keeps its sign
    expect(displayNumber(-1e21, 0)).toBe("-1" + "0".repeat(21));
  });

  test("RangeError for bad decimals", () => {
    // -1, 21, 1.5, NaN are not integers in 0..20
    for (const d of [-1, 21, 1.5, Number.NaN]) {
      expect(() => displayNumber(1, d)).toThrow(RangeError);
    }
  });

  test("RangeError for non-finite values", () => {
    for (const v of [Number.NaN, Infinity, -Infinity]) {
      expect(() => displayNumber(v, 2)).toThrow(RangeError);
    }
  });
});
