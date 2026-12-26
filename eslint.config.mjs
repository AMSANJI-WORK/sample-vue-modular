import js from "@eslint/js";
import globals from "globals";
import vue from "eslint-plugin-vue";
import ts from "typescript-eslint";
export default [
  {
    ignores: [
      "dist/**",
      "test-results/**",
      "coverage/**",
      "playwright-report/**",
    ],
  },
  js.configs.recommended,
  ...ts.configs.recommended,
  ...vue.configs["flat/essential"],
  { languageOptions: { globals: { ...globals.browser, ...globals.node } } },
  {
    files: ["**/*.vue"],
    languageOptions: { parserOptions: { parser: ts.parser } },
    rules: { "no-restricted-globals": ["error", "fetch", "XMLHttpRequest"] },
  },
];
