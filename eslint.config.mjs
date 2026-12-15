import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Override default ignores of eslint-config-next.
  {
    rules: {
      // Convention du projet : un nom commençant par _ est volontairement inutilisé
      // (ex. retirer une clé d'un objet avec { conseil: _c, ...reste }).
      "@typescript-eslint/no-unused-vars": [
        "warn",
        { argsIgnorePattern: "^_", varsIgnorePattern: "^_", ignoreRestSiblings: true },
      ],
    },
  },
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // Scripts Node ponctuels (CommonJS), hors application.
    "scripts/**",
    // Fichiers générés par next-pwa au build.
    "public/sw.js",
    "public/worker-*.js",
    "public/workbox-*.js",
  ]),
]);

export default eslintConfig;
