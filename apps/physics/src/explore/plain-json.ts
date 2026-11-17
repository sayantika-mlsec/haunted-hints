function isPlainObject(value: object): boolean {
  const proto: unknown = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
}

function walk(value: unknown, path: string, ancestors: object[]): string | null {
  if (value === null || typeof value === "string" || typeof value === "boolean") return null;
  if (typeof value === "number") return Math.abs(value) < Infinity ? null : path;
  if (typeof value !== "object") return path;
  if (ancestors.includes(value)) return path;
  const next = [...ancestors, value];
  if (Array.isArray(value)) {
    for (let i = 0; i < value.length; i++) {
      if (!(i in value)) return `${path}[${i}]`;
      const found = walk(value[i], `${path}[${i}]`, next);
      if (found !== null) return found;
    }
    return null;
  }
  if (!isPlainObject(value)) return path;
  for (const key of Object.keys(value)) {
    const found = walk((value as Record<string, unknown>)[key], `${path}.${key}`, next);
    if (found !== null) return found;
  }
  return null;
}

/** Path of the first value that is not plain JSON, or `null` when all values are. */
export function findNonJsonPath(value: unknown, rootPath: string): string | null {
  return walk(value, rootPath, []);
}

/**
 * True for numbers, strings, booleans, `null`, arrays and plain objects.
 * Functions, `undefined`, class instances and cycles give false.
 */
export function isPlainJson(value: unknown): boolean {
  return walk(value, "", []) === null;
}
