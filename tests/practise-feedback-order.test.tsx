// @vitest-environment jsdom
import { afterEach, describe, expect, test } from "vitest";
import { cleanup, render } from "@testing-library/react";
import type { Feedback, StepConfig } from "skeleton";
import { FeedbackPanel } from "../skeleton/src/ui/practise-parts";
afterEach(cleanup);
// The panel reads only keys from the step and the feedback. The translate stub returns the key, so the text of
// each part is easy to find.
const t = (key: string): string => key;
const step = { hint1Key: "h1", hint2Key: "h2", hint3Key: "h3" } as unknown as StepConfig;
function feedback(over: Partial<Feedback>): Feedback {
  return { hintKey: null, misconception: null, messageKey: null, ...over };
}
// The class of each child element of a paragraph, in document order.
function order(p: Element): string[] {
  return Array.from(p.children).map((c) => (c.classList.contains("hh-ghost") ? "lantern" : (c.className.split(" ")[0] ?? "")));
}
describe("hint box order", () => {
  test("current hint: lantern, heading, level, label, text", () => {
    // Hint level 2 with a heading: the box opens with the lantern and the heading, then "Hint level 2", the word
    // "Hint" and the hint text.
    const view = render(
      <FeedbackPanel t={t} feedback={feedback({ hintKey: "h2" })} hintLevel={2} messageId="m" step={step} revealed={false} hintHeading="Lantern: Hint 2 of 3" />,
    );
    const hint = view.container.querySelector("p.hh-feedback__hint");
    if (hint === null) throw new Error("no current hint");
    expect(order(hint)).toEqual(["lantern", "hh-feedback__heading", "hh-feedback__level", "hh-feedback__label", "hh-feedback__text"]);
    expect(hint.querySelector(".hh-feedback__level")?.textContent).toBe("ui.feedback.hint-level-label 2");
    expect(hint.querySelector(".hh-feedback__label")?.textContent).toBe("ui.feedback.hint-label");
    expect(hint.querySelector(".hh-feedback__text")?.textContent).toBe("h2");
  });
  test("current hint without a heading: lantern, level, label, text", () => {
    const view = render(
      <FeedbackPanel t={t} feedback={feedback({ hintKey: "h1" })} hintLevel={1} messageId="m" step={step} revealed={false} />,
    );
    const hint = view.container.querySelector("p.hh-feedback__hint");
    if (hint === null) throw new Error("no current hint");
    expect(order(hint)).toEqual(["lantern", "hh-feedback__level", "hh-feedback__label", "hh-feedback__text"]);
  });
  test("earlier hints: lantern, level, label, text, with the right level number on each", () => {
    // Hint level 3 is current, so hints 1 and 2 are earlier, with "Hint level 1" and "Hint level 2".
    const view = render(
      <FeedbackPanel t={t} feedback={feedback({ hintKey: "h3" })} hintLevel={3} messageId="m" step={step} revealed={false} />,
    );
    const earlier = Array.from(view.container.querySelectorAll("p.hh-feedback__earlier-hint"));
    expect(earlier).toHaveLength(2);
    earlier.forEach((p, i) => {
      expect(order(p)).toEqual(["lantern", "hh-feedback__earlier-level", "hh-feedback__earlier-label", "hh-feedback__earlier-text"]);
      expect(p.querySelector(".hh-feedback__earlier-level")?.textContent).toBe(`ui.feedback.hint-level-label ${i + 1}`);
      expect(p.querySelector(".hh-feedback__earlier-label")?.textContent).toBe("ui.feedback.hint-label");
      expect(p.querySelector(".hh-feedback__earlier-text")?.textContent).toBe(`h${i + 1}`);
    });
  });
  test("the Note box keeps its markup: label span, then text span", () => {
    const view = render(
      <FeedbackPanel t={t} feedback={feedback({ messageKey: "msg" })} hintLevel={0} messageId="m" step={step} revealed={false} />,
    );
    const note = view.container.querySelector("p.hh-feedback__message");
    if (note === null) throw new Error("no note");
    expect(Array.from(note.children).map((c) => c.className)).toEqual(["hh-feedback__label", "hh-feedback__text"]);
    expect(note.querySelector(".hh-feedback__label")?.textContent).toBe("ui.feedback.message-label");
    expect(note.querySelector(".hh-feedback__text")?.textContent).toBe("msg");
  });
});
