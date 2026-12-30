import base from '@base/eslint-config/base';

export default [
  ...base,
  {
    // TypeORM generates value imports for types; "eslint --fix" turns them into "import type".
    files: ['src/database/migrations/*.ts'],
    rules: { '@typescript-eslint/consistent-type-imports': 'error' },
  },
];
