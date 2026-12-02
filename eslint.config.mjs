// Lint focuses on bugs that crash at runtime (undefined names, duplicate keys),
// not style. Run with `npm run lint`; CI runs it on every push.
import react from "eslint-plugin-react";
import reactHooks from "eslint-plugin-react-hooks";
import globals from "globals";

export default [
  { ignores: ["public/**", "node_modules/**"] },
  {
    files: ["src/**/*.{js,jsx}"],
    plugins: { react, "react-hooks": reactHooks },
    languageOptions: {
      ecmaVersion: 2023,
      sourceType: "module",
      parserOptions: { ecmaFeatures: { jsx: true } },
      globals: { ...globals.browser, L: "readonly" }, // L = Leaflet, loaded from a <script> tag
    },
    rules: {
      "no-undef": "error",
      "no-dupe-keys": "error",
      "no-unreachable": "error",
      "react/jsx-no-undef": "error",
      "react/jsx-uses-vars": "error",
      "react-hooks/rules-of-hooks": "error",
    },
  },
  {
    files: ["netlify/**/*.js", "scripts/**/*.{js,mjs}"],
    languageOptions: {
      ecmaVersion: 2023,
      sourceType: "commonjs",
      globals: { ...globals.node },
    },
    rules: { "no-undef": "error", "no-dupe-keys": "error", "no-unreachable": "error" },
  },
  { files: ["**/*.mjs", "**/*.test.js"], languageOptions: { sourceType: "module" } },
  { files: ["**/*.test.js"], languageOptions: { globals: { ...globals.node } } },
  // Existing code has eslint-disable comments for exhaustive-deps; keep them quiet.
  { linterOptions: { reportUnusedDisableDirectives: "off" } },
];
