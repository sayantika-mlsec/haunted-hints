# Tech

## Stack

- React 19 and TypeScript 5.9, strict mode. Do not downgrade or upgrade either one.
- Vite for dev server and builds.
- Vitest for tests. Use the latest Vitest version. Never downgrade it.
- npm workspaces.
- No backend, no database, no auth.
- Static hosting only.

## Source rules for `/skeleton`

- The Engine_Core (`skeleton/src` except `react.ts` and `ui/`) has no React and no DOM types, and does not use browser globals.
- React and DOM types are allowed only in `skeleton/src/react.ts` and `skeleton/src/ui/`.
- The shared UI uses plain CSS with `--hh-*` custom properties. No UI framework, no CSS-in-JS, no inline styles.
- The Engine_Core is type-checked without the DOM lib. The UI folder has its own `tsconfig.json` with the DOM lib. Root `typecheck` runs both.

## Numbers and correctness

- Round money and cost values only for display. Never round in the middle of a calculation.
- Every formula has a Vitest test with a hand-worked example. The test comment shows the working.
- Every displayed number must be traceable to a formula and its inputs.

## Fee data

- Fee rates live in data files, never hard-coded inside logic.
- Every rate has a source URL and a date checked.
- India profiles use Zerodha charges plus statutory charges. The US profile uses a generic commission-free broker plus SEC fee and FINRA TAF.
- Only add a rate that has been verified from an official source. Never guess a rate.
- If a rate is not verified, store it as an explicit placeholder (e.g. `{ "status": "unverified" }`), never as a number.
- A placeholder is never used in a calculation. If any rate a calculation needs is a placeholder, the app shows "rate not verified" for that result instead of a number.
- A test fails while any placeholder remains in any fee data file.

## Text and language

- All user-facing text goes through i18n. No hard-coded English strings in components.
- Every string key must exist in both English and Bengali.

## Development environment

- Development is on Windows. Give terminal commands in PowerShell syntax.
