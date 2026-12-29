import { cleanup, render, screen } from "@testing-library/react";
import axe from "axe-core";
import { afterEach, describe, expect, it } from "vitest";
import * as stories from "./stories/components.stories.tsx";
import { Progress } from "./components/progress.tsx";
import colors from "../tokens/colors.json";

afterEach(cleanup);

const luminance = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a: string, b: string) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (hi + 0.05) / (lo + 0.05);
};

type Token = keyof typeof colors.light;
const text: [Token, Token[]][] = [
  ["foreground", ["background", "card", "muted", "accent"]],
  ["muted-foreground", ["background", "card", "muted", "accent"]],
  ["primary", ["background", "card"]],
  ["primary-foreground", ["primary"]],
  ["secondary-foreground", ["secondary"]],
  ["popover-foreground", ["popover"]],
  ["destructive-foreground", ["destructive"]],
  ["cleared", ["card", "muted", "cleared-soft"]],
  ["caution", ["card", "caution-soft"]],
  ["problem", ["card", "muted", "problem-soft"]],
  ["paper-foreground", ["paper", "paper-mark"]],
  ["flag-foreground", ["flag-borrower", "flag-processor", "flag-underwriter", "flag-title"]],
];
const nonText: [Token, Token[]][] = [
  ["ring", ["background", "card"]],
  ["input", ["background", "card"]],
];

describe.each(["light", "dark"] as const)("%s colors", (mode) => {
  const pairs = (list: [Token, Token[]][], min: number) =>
    list.flatMap(([fg, bgs]) => bgs.map((bg) => [fg, bg, min] as const));
  it.each([...pairs(text, 4.5), ...pairs(nonText, 3)])("%s on %s reaches %s:1", (fg, bg, min) => {
    expect(contrast(colors[mode][fg], colors[mode][bg])).toBeGreaterThanOrEqual(min);
  });
});

describe("components", () => {
  const examples = Object.entries(stories).flatMap(([name, s]) => ("render" in s ? [[name, s] as const] : []));
  it.each(examples)("%s has no axe violations", async (_name, story) => {
    const Example = story.render as unknown as React.FC;
    const { container } = render(<Example />);
    // jsdom has no layout, so contrast is covered by the token tests above.
    const { violations } = await axe.run(container, { rules: { "color-contrast": { enabled: false } } });
    expect(violations.map((v) => `${v.id}: ${v.nodes[0]?.html}`)).toEqual([]);
  });

  it("tells screen readers the progress value", () => {
    render(<Progress value={40} aria-label="Conditions cleared" />);
    expect(screen.getByRole("progressbar").getAttribute("aria-valuenow")).toBe("40");
  });
});
