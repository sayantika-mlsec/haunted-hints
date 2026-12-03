# Haunted Hints

A Kiroween 2026 entry in the Skeleton Crew category.

A skeleton for learning apps where hints replace answers. Two very different apps are built on it: a school physics chapter (Predict, Observe, Explain, Practise) and a trade-cost checker with a learning mode.

**Live apps:** [Physics](https://haunted-hints-physics.vercel.app) · [Trade checker](https://haunted-hints-trade.vercel.app) · [Watch the demo (under 3 min)](https://youtu.be/ww8XujET6T4)

Both apps work in **English and Bengali**, in the browser, with no login and no server.

**Hints, not answers.** AI can now do hard tasks. A good exam score, or a quick answer from a tool, is not enough on its own. The belief behind these apps is that people need strong fundamentals to work with AI, check it and reach their own goals. In Physics practice and in the trade checker's Learn mode, the app makes the person think first. A physics student works a problem step by step. A new trader works out the costs and risk of a trade. When a step is wrong, the app gives a stronger hint each time: a nudge, then the concept, then almost the answer. The full step appears only after the hints are used up. In the trade checker, the Check and Simulate streaks tabs are plain calculators. They show their results without hints.

**Kiro at a glance:** 8 specs with more than 500 checked-off tasks · 4 steering files · 4 hooks · 1 custom agent · 2 MCP servers (Context7, Playwright). [Details below](#built-with-kiro).

| App | What it does | Try it |
| --- | --- | --- |
| **Physics** | High-school current electricity (Class 10 in the West Bengal, India, school board, roughly US 10th grade). Predict what happens, observe the circuit change, read the explanation, then practise step by step. Wrong answers bring hints, and a known mistake is named. | [haunted-hints-physics.vercel.app](https://haunted-hints-physics.vercel.app) |
| **Trade checker** | What a stock or ETF trade really costs after fees, in the **US and Indian markets** (US stocks and ETFs, Indian stocks and ETFs for delivery), and five warnings when the numbers look bad. Its Learn mode gives a nudge, then the concept, then almost the answer. | [haunted-hints-trade.vercel.app](https://haunted-hints-trade.vercel.app) |

## Who it's for

- **Physics:** a Class 10 student practising alone, in English or Bengali, with no tutor to say why an answer is wrong. The app makes them think before it shows a step, so they build the fundamentals instead of copying answers. It also names the mistake and gives hints, in their language.
- **Trade checker:** a small trader who doesn't see costs before placing a trade. Learn mode makes them work the numbers out step by step. A wrong answer brings a nudge, then the concept, then almost the answer, and only then the step. Example: 12 Indian shares bought at ₹100 with a target of ₹104 look like a ₹48.00 gain. Buying and selling charges take ₹18.06 of it, about 38%.

| Physics: a wrong answer brings a named mistake and a hint | Trade checker: drag the stop, and the risk and warnings change |
| --- | --- |
| ![Physics app: a wrong answer, the named mistake and a hint](docs/physics.gif) | ![Trade checker: dragging the stop slider](docs/trade.gif) |

Both run in the browser, in English and Bengali, with no login and no server. Full-page screenshots: [Physics](docs/physics.png), [Trade checker](docs/trade.png).

## Try it in 60 seconds

**Physics.** Open [Lesson 2](https://haunted-hints-physics.vercel.app/#lesson-2) and click through Predict, Observe and Explain. In Practise, problem 1 has two bulbs of 6 Ω and 12 Ω in parallel. Add them and type `18`. The app says you added the resistances as if they were in series, and gives a hint instead of the answer.

**Trade checker.** Open the [trade checker](https://haunted-hints-trade.vercel.app). The starting trade already sets off all five warnings. Drag the Stop slider and watch the risk and the warnings change. Then open Learn to work a trade step by step. A wrong answer brings a hint, not the answer.

## The hint ladder

This is the core idea. Here is one real step from the Physics app. A bulb runs on a 12 V battery and draws 0.5 A. Find its power.

| Try | You type | The app shows |
| --- | --- | --- |
| 1 | `24` (12 ÷ 0.5) | **Common mistake:** "You divided the voltage by the current. That gives the resistance, not the power. Power is the voltage multiplied by the current." and **Hint 1:** "Power tells how fast the bulb uses electrical energy. Which two given quantities does it depend on?" |
| 2 | another wrong answer | **Hint 2:** "Use P = V × I." |
| 3 | another wrong answer | **Hint 3:** "P = V × I = 12 × 0.5. Work out the product." |
| 4 | another wrong answer | The step is shown: "P = V × I = 12 V × 0.5 A = 6 W." |

Each problem has one budget of wrong tries, shared by all its steps. It is a config value, and the apps use 5. When it runs out, the remaining steps are shown worked out. A hint never gives the final answer.

## How this differs from a chatbot

A general AI chatbot is far broader. These apps are narrow on purpose.

| | Haunted Hints | A general chatbot |
| --- | --- | --- |
| Hints | Built in. There is no show-answer button. The step appears only after wrong tries. | Can give hints first if it is set up that way, for example with saved instructions. The setup is only as firm as its wording, and the user can change it. |
| Checking answers | Computed from the formula. The same input always gives the same verdict. | Written by a model. Usually right, but it can be wrong and can differ between runs. |
| Named mistakes | Known mistakes come from a reviewed list. | Explains in its own words, and may miss the real mistake. |
| Trade costs | Fee rates come from one table, each with a source, a date and a status. | Rates come from the model's memory or a web search. Hard to check. |
| Running it | In the browser. No login, no server, no model. | Needs a connection. |
| Scope | Physics: one chapter (current electricity), two lessons. Trade checker: the costs and risk of stock and ETF trades. Both apps can take more content. | Almost any topic. |

A chatbot can be set up to give hints first, with saved instructions. The difference is that here the rule is part of the app. It does not depend on a setup, and nobody has to remember to keep it. When a student is tired and wants the answer, the app still asks them to think first. Knowing the fundamentals is what lets a person check an AI's answer and work with it. These apps are built for that.

## One skeleton, two apps

`skeleton/` holds everything both apps share. The skeleton never imports from an app, so a new app is a new folder that imports it.

**What `skeleton/` gives both apps**

- The lesson engine: Predict → Observe → Explain → Practise
- Answer checking
- The hint ladder
- The shared budget of wrong tries
- English and Bengali text
- Shared screens
- Theme
- Sound

**What each app adds**

- **Physics:** its problems, the circuit drawing and the physics formulas.
- **Trade checker:** the fee data, the cost maths, the warnings and the streak simulator.

**Measured size** (lines of TypeScript, tests not counted)

| Folder | Lines |
| --- | --- |
| `skeleton/` | 2,723 |
| `apps/physics/` | 3,159 |
| `apps/trade-checker/` | 7,618 |

The two apps have nothing in common except the skeleton. One teaches a school lesson, and the other does money maths. Both use the same engine and the same hint ladder.

## Built with Kiro

| Kiro feature | What it did here |
| --- | --- |
| [Specs](.kiro/specs/) | 8 specs (engine, shared UI, shared theme, physics app, trade checker, trade simulator, cost profiles, interface redesign) with more than 500 checked-off tasks. The core of both apps was built from them. |
| [Steering](.kiro/steering/) | 4 files that set the product rules, the tech rules, the folder structure and the content rules. `content.md` loads only when Kiro touches problems, translations, learning-mode text or problem ideas. |
| [Hooks](.kiro/hooks/) | 4 hooks that run on save or create, listed below. |
| [MCP](.kiro/settings/mcp.json) | Context7 for up-to-date library docs. Playwright for driving a real browser at 360, 768 and 1536 px in English and Bengali, to look for overflow, overlap and console errors. |
| [Custom agent](.kiro/agents/release-check.md) | `release-check`, a read-only checker for README claims, leftover notes, Bengali review status and repository hygiene. |

| Hook | Runs when | What it does |
| --- | --- | --- |
| `new-problem-draft` | a file is created in `problem-ideas/` | drafts a physics problem with hints, English and Bengali text, and a test |
| `answer-check` | physics problem or formula code is saved | runs the physics content tests |
| `bilingual-check` | a translation file is saved | runs the translation tests |
| `cost-rate-guard` | fee data is saved | runs the fee rate tests |

**See a hook work:** [`problem-ideas/heating-effect.md`](problem-ideas/heating-effect.md) is a short note in plain words: the formula, the given values and what to find. The `new-problem-draft` hook turned it into [`problem-drafts/heating-effect/`](problem-drafts/heating-effect), with the problem, English and Bengali text, and a test.

**The honest story:** both apps were built from specs. Problems found in the browser afterwards were fixed in plain Kiro chat. A closing group in the interface spec records those late changes after the fact, so a few spec lines describe slightly older screens.

I used Claude to review specs and draft problem content. All code was written by Kiro.

## Build your own app on the skeleton

**Add a new problem to the Physics app**

1. Create `problem-ideas/<name>.md` with the problem type, the formula and the given values in plain words.
2. The `new-problem-draft` hook writes a draft to `problem-drafts/<name>/` and a test to `tests/drafts/`.
3. Review the draft. Move the problem config into `apps/physics/problems/`, add it to a lesson, and add its English and Bengali text.
4. Save. The `answer-check` and `bilingual-check` hooks run the tests.

**Add a new app**

Create `apps/<name>/` with its own `package.json` and Vite config, and depend on `skeleton`. Put app-only content and logic in the app. Put anything both apps need in `skeleton/`.

**Example: a spec for a third app.** This is an example only. It is not a shipped app. You could give a spec like this to Kiro:

```markdown
# Class 10 Biology: Life Processes (example, not built)

## Goal
A lesson app on `skeleton/` for Class 10 students, in English or Bengali.
It follows Predict → Observe → Explain → Practise.

## Requirements
1. Predict: the student guesses what happens to the breathing rate
   during exercise, then sees the result.
2. Observe: the student presses a button, and a small diagram shows
   the rate before and after.
3. Explain: a short text says why, in plain words.
4. Practise: step-by-step problems use the hint ladder. A wrong
   answer gets hint 1, then 2, then 3, then the step is shown.
5. Each known mistake has a name and a reason, for example
   "You thought the heart rate falls during exercise."
6. All text is in English and Bengali with matching keys.
7. The app imports from `skeleton/` only. It changes nothing there.
```

**Kiro pieces that help a builder**

- **Steering files** in `.kiro/steering/` tell Kiro the product rules, the tech rules, the folder structure and the content rules, so a new app follows the same patterns.
- **Hooks** in `.kiro/hooks/`: `new-problem-draft`, `answer-check` and `bilingual-check` are written for the Physics app. For a new app, copy a hook and point it at your own folders and tests.
- **MCP setup** in `.kiro/settings/mcp.json` already has Context7 for library docs and Playwright for checking the app in a real browser.

## Why the numbers can be trusted

- Every formula has a test with a hand-worked example. There are more than 3,200 tests, including property-style tests that check rules across many generated cases.
- The physics tests recompute each step's answer from its formula.
- Each of the 31 fee rates is in [`apps/trade-checker/fees/rates.ts`](apps/trade-checker/fees/rates.ts) with a source link, the date checked (19 November 2026) and a status: 24 `confirmed`, 3 `partly-confirmed`, 4 `assumed`. Everything that is not confirmed is listed in the app's Assumptions panel.
- The Physics circuits state their assumption on screen: an ideal battery and bulbs of constant resistance.
- It stays in scope: stocks and ETFs only, no futures or options, and no trade calls or investment advice. Spread, slippage, tax on profit and currency conversion are not included.

Rates change. Check them against your broker before relying on any figure.

## The two apps

**Physics**

- Lesson 1: Ohm's law and series circuits. Lesson 2: parallel circuits, power and energy. Switch with the Lesson 1 | Lesson 2 buttons in the header, or add `#lesson-2` to the address.
- Five numerical problems: Ohm's law, series resistance, parallel resistance, power, and energy cost.
- Predict, then Observe: pick a prediction, press one button (for example, "Add the second bulb"), and compare the circuit and the numbers before and after. Then Explain, then Practise.
- Lights out: in practice, the bulb is dark while you work, flickers on a wrong answer and lights up on a correct one.

**Trade checker.** Opening screen: buy 12 Indian shares at ₹100 with a stop at ₹96 and a target at ₹104. Of the ₹48.00 profit before costs, costs take ₹18.06. The break-even sell price is ₹101.51.

- **Check:** number of shares, charges on both sides, break-even price and win rate, profit at the target and loss at the stop after costs, reward as a multiple of risk (R), average result per trade for a win rate you type, and sliders for the stop and target.
- **Learn:** work through your own trade on the hint ladder.
- **Simulate streaks:** 2,000 simulated runs show how long a losing streak can get. It treats each trade as independent. Real losses can cluster, so real streaks can be longer. It is an estimate, not a forecast.
- Markets: US stocks and ETFs, and Indian stocks and ETFs bought for delivery.

The five warnings are tombstones, and every limit can be changed:

| Warning | Default limit |
| --- | --- |
| Loss at the stop, before costs, as a share of the account | above 2% |
| Costs as a share of the profit at the target | above 20% |
| Reward after costs | below 2R |
| One trade as a share of the account | above 50% |
| Costs at the stop as a share of the price risk | above 25% |

This is a calculator for learning. It gives no investment advice.

## Bengali text

I read all the Bengali text myself, as a Bengali reader, and the entries are marked `reviewed` in the catalogue files. No second reader has checked it yet.

<details>
<summary><strong>Run it</strong></summary>

You need Node.js 22.22.2 or newer on the 22 line, 24.15 or newer on the 24 line, or 26 or newer.

```powershell
git clone https://github.com/sayantika-mlsec/haunted-hints.git
cd haunted-hints
npm install
```

Start one app, then open the address it prints:

```powershell
npm run dev -w physics
npm run dev -w trade-checker
```

Build an app (the output goes to that app's `dist/` folder):

```powershell
npm run build -w physics
npm run build -w trade-checker
```

Run the type checks and tests:

```powershell
npm test
```

</details>

<details>
<summary><strong>Folder layout</strong></summary>

```text
skeleton/            shared engine, text handling, UI, theme and sound
apps/physics/        physics app
apps/trade-checker/  trade checker app
tests/               Vitest tests
scripts/             test runner used by the hooks
problem-ideas/       plain-word ideas for new physics problems
problem-drafts/      drafts made from those ideas (not part of the app)
docs/                screenshots used in this file
.kiro/               specs, steering, hooks, MCP settings and a custom agent
```

Tech: React 19, TypeScript, Vite, Vitest and npm workspaces.

</details>

## License

MIT. See [LICENSE](LICENSE).