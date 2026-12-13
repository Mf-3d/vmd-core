import js from "@eslint/js";
import tseslint from "typescript-eslint";

export default [
  { ignores: ["tests/**/*", "dist/**/*"] },

  js.configs.recommended,

  ...tseslint.configs.recommended,

  ...tseslint.configs.recommendedTypeChecked.map((config) => ({
    ...config,
    files: ["src/**/*.ts"],
    ignores: ["src/**/*.test.ts"],
    languageOptions: {
      parserOptions: {
        projectService: true,
      },
    },
  })),

  {
    files: ["src/**/*.ts"],
    ignores: ["src/**/*.test.ts"],
    rules: {
      "@typescript-eslint/consistent-type-imports": [
        "error",
        {
          prefer: "type-imports",
          fixStyle: "inline-type-imports",
        },
      ],
      "prefer-arrow-callback": "error",
      "@typescript-eslint/no-floating-promises": "error",
    },
  },
];
