import type { Preview } from "@storybook/react-vite";
import "../src/styles/globals.css";

const preview: Preview = {
  globalTypes: {
    theme: { toolbar: { title: "Theme", icon: "mirror", items: ["light", "dark"], dynamicTitle: true } },
  },
  initialGlobals: { theme: "light" },
  parameters: { a11y: { test: "error" }, layout: "fullscreen" },
  decorators: [
    (Story, { globals }) => (
      <div className={`${globals.theme === "dark" ? "dark " : ""}min-h-screen bg-background p-8 text-foreground`}>
        <Story />
      </div>
    ),
  ],
};

export default preview;
