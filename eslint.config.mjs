import guardian from '@guardian/eslint-config';
// eslint-disable-next-line import/default -- can we switch to https://github.com/gajus/eslint-plugin-jsdoc
import tsdocRequired from '@guardian/eslint-plugin-tsdoc-required';
import customRules from 'eslint-plugin-custom-rules';

export default [
    ...guardian.configs.recommended,
    {
        files: ["src/**/*.test.ts"],
        rules: {
            // node:test's `describe`, `it`, and `test` return promises that the runner handles
            "@typescript-eslint/no-floating-promises": "off",
        },
    },
    {
        languageOptions: {
            parserOptions: {
                project: "./tsconfig.eslint.json",
                projectService: false
            }
        },
        rules: {
            "custom-rules/valid-constructors": "error",
        },
        plugins: {
            "@guardian/tsdoc-required": tsdocRequired,
            "custom-rules": customRules
        }
    },
    {
        files: ["src/bin/**"],
        rules: {
          "custom-rules/valid-constructors": "off",
        },
      },
      // This rule is applied within `overrides` as it only applies to the `experimental` directory, and the rule's test.
      {
        files: ["src/experimental/**", "tools/eslint/rules/experimental-classes.test.ts"],
        rules: {
          "custom-rules/experimental-classes": "error",
        },
      },
      {
        files: ["src/patterns/**"],
        rules: {
          "@guardian/tsdoc-required/tsdoc-required": "error",
        }
      }
];