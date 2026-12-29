import type { Meta, StoryObj } from "@storybook/react-vite";
import colors from "../../tokens/colors.json";

const meta: Meta = { title: "Foundations" };
export default meta;

export const Colors: StoryObj = {
  render: () => (
    <ul className="grid grid-cols-[repeat(auto-fill,minmax(11rem,1fr))] gap-3">
      {Object.keys(colors.light).map((name) => (
        <li key={name} className="rounded-lg border bg-card p-2 text-sm">
          <div className="mb-2 h-14 rounded-sm border" style={{ background: `var(--${name})` }} />
          {name}
        </li>
      ))}
    </ul>
  ),
};

export const Type: StoryObj = {
  render: () => (
    <div className="grid max-w-prose gap-4">
      <h1 className="text-3xl font-bold">Marisol Vance</h1>
      <h2 className="text-lg font-semibold">Ready to work on</h2>
      <p className="text-sm">Body copy at 14 pixels, for labels and instructions.</p>
      <p className="text-xs text-muted-foreground">Supporting copy at 12 pixels. Nothing goes smaller.</p>
      <p className="text-lg font-semibold tabular-nums">$408,000.00</p>
    </div>
  ),
};
