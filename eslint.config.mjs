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
    // app mobile tem a própria configuração (mobile/eslint.config.js)
    "mobile/**",
    // build web do app (gerado por: cd mobile && npm run web:site)
    "public/app-movel/**",
  ]),
]);

export default eslintConfig;
