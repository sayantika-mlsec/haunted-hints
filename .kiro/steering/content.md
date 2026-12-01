---
inclusion: fileMatch
fileMatchPattern: ["apps/physics/problems/**", "**/i18n/**", "apps/trade-checker/src/learn/**", "problem-ideas/**"]
---

# Content

These rules govern how all learning content is written: problems, hints, misconception messages, feedback, and translations.

## Problems (physics)

- Every problem config has:
  - id
  - problem type
  - given values with units
  - the steps
  - the correct answer for each step, with its unit
  - an answer tolerance
  - hints 1-3 for each step
  - the misconception checks for each step
- Values must be realistic for Class 10 WBBSE problems (e.g. household voltages, small resistances).
- Every problem states its assumptions, including the ideal battery.
- Each step has one clear thing to calculate.
- Unit symbols: write ohm as Ω (Greek capital omega, U+03A9), never the Ohm sign (U+2126). Unit dropdowns must be built from the unit strings in the problem config, never typed by hand.

## Hint levels

- Hint 1 (nudge): points to what to look at. Gives no formula and no numbers.
- Hint 2 (concept): names the law or formula needed.
- Hint 3 (almost the answer): sets up the calculation with the numbers in place, but does not give the result.
- A hint never gives the final answer.

## Misconception checks

- Each check matches a specific wrong answer to the mistake that produces it (e.g. adding resistances in parallel as if they were in series).
- The message names the mistake in plain words and says why it is wrong. It never just says "wrong".
- Each check has a test: given that wrong answer, the named misconception is shown.

## Feedback and tone

- Short sentences. One idea each. Plain words a Class 10 student understands.
- The Halloween theme stays light. It never hides or changes the physics or the maths.
- Never mock the learner.

## Trade checker content

- Warnings and explanations describe risk and cost maths only.
- Never tell the user to buy, sell, or take a trade. No advice wording.
- Every warning states the number that triggered it and the threshold.

## Bengali

- Every English string has a Bengali version with the same meaning. No string ships in one language only.
- Physics terms follow the Bengali used in WBBSE Class 10 textbooks.
- Unit symbols (V, A, Ω, W) stay the same in both languages. Catalogue text uses Western digits (0-9) in both languages, never Bengali digits. Answer input accepts Western digits and Bengali digits; Bengali digits are converted to 0-9 before checking.
- Bengali text is written for review by a fluent speaker. Machine-translated text is marked "needs review" until checked.
