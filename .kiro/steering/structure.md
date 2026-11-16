# Structure

- `/package.json`: root, defines npm workspaces (`skeleton`, `apps/*`). Runs the tests in `/tests`.
- `/skeleton`: workspace package. Both apps import it by package name.
  - `skeleton/src/`: the engine (Engine_Core), i18n helpers, and checks. No React.
  - `skeleton/src/react.ts`: the two React hooks.
  - `skeleton/src/ui/`: shared React UI, exported as `skeleton/react`. `ui.css` is exported as `skeleton/ui.css`.
  - `skeleton/i18n/`: shared strings, including the `ui.` keys.
  - The key prefixes `engine.` and `ui.` are reserved for `/skeleton`.
- `/apps/physics` and `/apps/trade-checker`: each self-contained, with its own `package.json` and Vite config, importing from `skeleton`.
- `/tests`: tests, run from the root.
- `/.kiro` at the root: specs, hooks, steering.

## Where app content lives

- Physics problem configs: `/apps/physics/problems/`
- Physics translations: `/apps/physics/i18n/en.json` and `/apps/physics/i18n/bn.json`
- Trade checker fee data: `/apps/trade-checker/fees/`
- Trade checker translations: `/apps/trade-checker/i18n/en.json` and `/apps/trade-checker/i18n/bn.json`
- Shared UI strings: `/skeleton/i18n/en.json` and `/skeleton/i18n/bn.json`

## Placement rules

- App-specific content, config, and logic belong in the apps.
- Logic and UI used by both apps belong in `/skeleton`.
- `/skeleton` never imports from an app.