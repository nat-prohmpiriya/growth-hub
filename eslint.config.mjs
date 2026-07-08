import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
  ]),
  {
    rules: {
      // Dashboard pages fetch-on-select (useEffect → load(productId)); the
      // loading flag set before await trips this rule. It's a performance hint,
      // not a correctness bug — not worth pulling in react-query for an
      // internal tool.
      "react-hooks/set-state-in-effect": "off",
    },
  },
]);

export default eslintConfig;
