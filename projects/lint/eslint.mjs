// The ESLint flat config of the Helix lint preset (ADR 0009).
import * as templateParser from '@angular-eslint/template-parser';
import buttonLook from './rules/button-look.mjs';
import formDirective from './rules/form-directive.mjs';
import noRawControl from './rules/no-raw-control.mjs';
import onePrimaryButton from './rules/one-primary-button.mjs';

export { helixAllow } from './allow.mjs';

/** The ESLint plugin with the `helix/*` template rules. */
export const plugin = {
  meta: { name: '@gravionlabs/helix-lint' },
  rules: {
    'button-look': buttonLook,
    'form-directive': formDirective,
    'no-raw-control': noRawControl,
    'one-primary-button': onePrimaryButton,
  },
};

/** @type {import('eslint').Linter.Config[]} */
export default [
  {
    name: 'helix/templates',
    files: ['**/*.html'],
    languageOptions: { parser: templateParser },
    plugins: { helix: plugin },
    rules: {
      'helix/button-look': 'error',
      'helix/form-directive': 'error',
      'helix/no-raw-control': 'error',
      'helix/one-primary-button': 'error',
    },
  },
];
