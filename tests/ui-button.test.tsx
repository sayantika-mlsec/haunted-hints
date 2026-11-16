// @vitest-environment jsdom
import { createRef } from "react";
import { afterEach, describe, expect, test, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { Button } from "skeleton/react";

afterEach(cleanup);

describe("Button", () => {
  test("primary variant has classes hh-button and hh-button--primary", () => {
    render(<Button variant="primary">x</Button>);
    const el = screen.getByRole("button");
    expect(el.className).toBe("hh-button hh-button--primary");
  });

  test("secondary variant has classes hh-button and hh-button--secondary", () => {
    render(<Button variant="secondary">x</Button>);
    expect(screen.getByRole("button").className).toBe("hh-button hh-button--secondary");
  });

  test("variant defaults to primary", () => {
    render(<Button>x</Button>);
    expect(screen.getByRole("button").className).toBe("hh-button hh-button--primary");
  });

  test("an extra className is appended after the two base classes", () => {
    render(<Button className="extra">x</Button>);
    expect(screen.getByRole("button").className).toBe("hh-button hh-button--primary extra");
  });

  test("type defaults to button", () => {
    render(<Button>x</Button>);
    expect(screen.getByRole("button").getAttribute("type")).toBe("button");
  });

  test('type="submit" is kept', () => {
    render(<Button type="submit">x</Button>);
    expect(screen.getByRole("button").getAttribute("type")).toBe("submit");
  });

  test("a disabled Button has the disabled attribute and does not call onClick", () => {
    // 1 enabled click would give 1 call; the disabled one gives 0 calls.
    const onClick = vi.fn();
    render(
      <Button disabled onClick={onClick}>
        x
      </Button>,
    );
    const el = screen.getByRole("button");
    expect(el.hasAttribute("disabled")).toBe(true);
    fireEvent.click(el);
    expect(onClick).toHaveBeenCalledTimes(0);
  });

  test("an enabled Button calls onClick once per click", () => {
    // One click gives exactly 1 call.
    const onClick = vi.fn();
    render(<Button onClick={onClick}>x</Button>);
    fireEvent.click(screen.getByRole("button"));
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  test("no style attribute is rendered", () => {
    render(<Button>x</Button>);
    expect(screen.getByRole("button").hasAttribute("style")).toBe(false);
  });

  test("a ref passed in props reaches the button element", () => {
    const ref = createRef<HTMLButtonElement>();
    render(<Button ref={ref}>x</Button>);
    expect(ref.current).toBe(screen.getByRole("button"));
  });
});
