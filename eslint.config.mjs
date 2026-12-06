import firebaseRulesPlugin from '@firebase/eslint-plugin-security-rules';

export default [
  {
    ignores: ['dist/**/*', 'node_modules/**/*', 'src/**/*', 'server.ts', 'uploads/**/*'],
  },
  firebaseRulesPlugin.configs['flat/recommended'],
];
