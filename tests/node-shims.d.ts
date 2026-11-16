// Minimal typings for the few Node functions the source scan uses.
// This avoids adding @types/node, which the tooling plan does not list.
declare module "node:fs" {
  export function readdirSync(path: string, options?: { recursive?: boolean }): string[];
  export function readFileSync(path: string, encoding: "utf8"): string;
}

declare module "node:url" {
  export function fileURLToPath(url: URL): string;
}

declare module "node:path" {
  export const posix: {
    join(...parts: string[]): string;
    normalize(path: string): string;
    dirname(path: string): string;
  };
}
