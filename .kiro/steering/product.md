# Product: Haunted Hints

Haunted Hints is one shared learning engine powering two separate apps. The theme is Halloween.

Positioning: narrow but trustworthy. Every number shown must be checkable.

## Engine loop

Predict → Observe → Explain → Practise.

## Practise and the hint ladder

Practise is multi-step problems. Each step has an escalating hint ladder:

wrong → hint 1 (nudge) → wrong → hint 2 (concept) → wrong → hint 3 (almost the answer) → wrong → step shown with feedback.

Budget rules:
- Each problem has one budget of wrong tries, shared across all its steps. Every problem config must state it: use 5 for the demo, 8 for real use. There is no default.
- The hint level resets to zero at the start of each new step. The budget does not reset.
- When the budget runs out, the current step is shown immediately with feedback, even if not all hints were used. Then all remaining steps are shown worked out, and the problem ends.
- Example with budget 3, on one step: wrong → hint 1, wrong → hint 2, wrong → step shown, then remaining steps shown.

Mistake checks name the specific misconception, not just "wrong".

## Shared behaviour

- English/Bengali language switch.
- No login, no server. Runs fully in the browser.
- Deep link: opening the app with #lesson-2 starts Lesson 2 directly. There is no other navigation feature, except the Physics Lesson switch in the header ("Lesson 1 | Lesson 2").

## App 1: Physics

- Topic: Class 10 WBBSE current electricity.
- About 5 numerical problem types (e.g. Ohm's law, series and parallel resistance, power).
- A live circuit explore step: the learner predicts whether a bulb dims in parallel, then watches.
- The ideal-battery assumption is stated on screen.
- Lights-out effect: bulbs are dark or flickering while the answer is wrong, lit when right.

## App 2: Trade checker

Inputs:
- Account size
- Buy price
- Stop
- Target
- Market: US stock/ETF, India stock delivery, India ETF delivery

Cost profiles:
- India stock delivery and India ETF delivery: Zerodha charges plus statutory charges.
- US stock/ETF: a generic commission-free broker plus regulatory fees (SEC fee and FINRA TAF).

Outputs:
- Share count
- Full round-trip cost, with a breakdown of each charge
- Break-even price
- P&L at target and at stop, after costs
- R-multiple

Five warnings, each a user setting with a default:
1. Risk > 2% of account
2. Costs > 20% of target profit
3. Reward < 2R
4. One trade > 50% of account
5. Costs > 25% of risk

Warnings are shown as tombstones.

Also:
- Edge check: average P&L per trade after costs.
- Live sliders.
- A learning mode using the same hint ladder.
- A Monte Carlo losing-streak simulator. It states its assumption that trades are independent. It also shows an account chart over the trades, the typical and bad-luck deepest drop, and the risk per trade.

## Scope limits

- Stocks and ETFs only.
- No futures, no options.
- No buy/sell calls or recommendations.
- Do not add features that are not listed here.