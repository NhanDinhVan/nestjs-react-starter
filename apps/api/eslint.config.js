import base from '@base/eslint-config/base';

const noParentImports = {
  regex: '^\\.\\./',
  message: 'Use the "@src/" or "@test/" alias instead of "../".',
};

export default [
  ...base,
  {
    files: ['test/**/*.ts', 'src/**/*.spec.ts'],
    rules: {
      'no-restricted-imports': ['error', { patterns: [noParentImports] }],
    },
  },
  {
    files: ['src/**/*.ts'],
    ignores: ['src/**/*.spec.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            noParentImports,
            { regex: '^@test/', message: 'Production code cannot use test helpers.' },
          ],
        },
      ],
    },
  },
  {
    // TypeORM generates value imports for types; "eslint --fix" turns them into "import type".
    files: ['src/database/migrations/*.ts'],
    rules: { '@typescript-eslint/consistent-type-imports': 'error' },
  },
];
