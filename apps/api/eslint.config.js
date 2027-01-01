import base from '@base/eslint-config/base';

const noParentImports = {
  regex: '^\\.\\./',
  message: 'Use an alias such as "@src/" instead of "../".',
};
const ownAlias = {
  regex: '^@src/(commons|configs|database|infrastructures|modules)(/|$)',
  message: 'Use the alias of that folder, such as "@modules/".',
};
const noIndexFile = {
  regex: '^@.*/index\\.js$',
  message: 'Leave out "/index.js": the alias finds it.',
};
const noTestHelpers = {
  regex: '^@test/',
  message: 'Production code cannot use test helpers.',
};
const noBusinessCode = {
  regex: '^@(modules|database)/',
  message: 'Infrastructures must not know about modules or their data.',
};

const noModules = {
  regex: '^@modules/',
  message: 'Commons must not know about modules.',
};

const noDatabaseAccess = {
  regex: '^(typeorm|@nestjs/typeorm)(/|$)',
  message: 'Controllers must not access the database. Call a service.',
};

const restrictImports = (...patterns) => ({
  'no-restricted-imports': [
    'error',
    { patterns: [noParentImports, ownAlias, noIndexFile, ...patterns] },
  ],
});

export default [
  ...base,
  {
    files: ['src/**/*.ts', 'test/**/*.ts'],
    rules: restrictImports(),
  },
  {
    files: ['src/**/*.ts'],
    ignores: ['src/**/*.spec.ts'],
    rules: restrictImports(noTestHelpers),
  },
  {
    files: ['src/modules/**/*.controller.ts'],
    rules: restrictImports(noTestHelpers, noDatabaseAccess),
  },
  {
    files: ['src/modules/**/index.ts'],
    rules: {
      'no-restricted-syntax': [
        'error',
        {
          selector: 'Program',
          message: 'Modules have no index.ts: import their files directly.',
        },
      ],
    },
  },
  {
    files: ['src/**/*.ts'],
    ignores: ['src/configs/env.ts'],
    rules: {
      'no-restricted-properties': [
        'error',
        {
          object: 'process',
          property: 'env',
          message: 'Add the setting to configs/env.ts and read it from "@configs".',
        },
      ],
    },
  },
  {
    files: ['src/commons/**/*.ts'],
    ignores: ['src/**/*.spec.ts'],
    rules: restrictImports(noTestHelpers, noModules),
  },
  {
    files: ['src/infrastructures/**/*.ts'],
    ignores: ['src/**/*.spec.ts'],
    rules: restrictImports(noTestHelpers, noBusinessCode),
  },
  {
    // TypeORM generates value imports for types; "eslint --fix" turns them into "import type".
    files: ['src/database/migrations/*.ts'],
    rules: { '@typescript-eslint/consistent-type-imports': 'error' },
  },
];
