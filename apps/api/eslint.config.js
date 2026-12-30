import base from '@base/eslint-config/base';

export default [
  ...base,
  {
    files: ['src/**/*.ts', 'test/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        { patterns: [{ regex: '^\\.\\./', message: 'Use the "@/" alias instead of "../".' }] },
      ],
    },
  },
  {
    // TypeORM generates value imports for types; "eslint --fix" turns them into "import type".
    files: ['src/database/migrations/*.ts'],
    rules: { '@typescript-eslint/consistent-type-imports': 'error' },
  },
];
