import js from "@eslint/js";
import jsxA11y from "eslint-plugin-jsx-a11y";
import reactHooks from "eslint-plugin-react-hooks";
import globals from "globals";
import ts from "typescript-eslint";

// Colors come from the design system. Palette classes and hex values bypass dark mode and the contrast tests.
const palette =
  "(slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-[0-9]{2,3}";
const rawColor = `/(^|[\\s:-])(${palette}|\\[#[0-9a-fA-F]{3,8}\\])/`;
const message = "Use a color token from @ctc/ui, such as bg-card or text-problem.";

export default ts.config(
  { ignores: ["**/dist", "**/storybook-static", "**/generated", "**/.turbo"] },
  js.configs.recommended,
  ts.configs.recommended,
  reactHooks.configs.flat.recommended,
  jsxA11y.flatConfigs.recommended,
  { languageOptions: { globals: { ...globals.browser, ...globals.node } } },
  { rules: { "jsx-a11y/no-noninteractive-tabindex": ["error", { roles: ["region"], tags: [] }] } },
  {
    files: ["**/*.tsx"],
    rules: {
      "no-restricted-syntax": [
        "error",
        { selector: `Literal[value=${rawColor}]`, message },
        { selector: `TemplateElement[value.raw=${rawColor}]`, message },
      ],
    },
  },
  {
    // Vendored from shadcn/ui: these pass children and htmlFor through props, which the rules cannot see.
    files: ["packages/ui/src/components/{label,table}.tsx"],
    rules: { "jsx-a11y/label-has-associated-control": "off" },
  },
);
