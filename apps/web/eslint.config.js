import base from '@base/eslint-config/base';
import reactHooks from 'eslint-plugin-react-hooks';

export default [
  ...base,
  reactHooks.configs.flat.recommended,
  { ignores: ['src/app/routeTree.gen.ts'] },
  {
    files: ['{src,test}/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              regex: '^\\.\\./',
              message: 'Use an alias such as "@shared/" instead of "../".',
            },
          ],
        },
      ],
    },
  },
];
