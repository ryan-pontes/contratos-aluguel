import js from '@eslint/js'
import react from 'eslint-plugin-react'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import prettierConfig from 'eslint-config-prettier'
import globals from 'globals'
import tseslint from 'typescript-eslint'
import { defineConfig, globalIgnores } from 'eslint/config'

export default defineConfig([
  globalIgnores(['dist', 'dist-android', 'android', 'coverage', 'public/fonts']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      js.configs.recommended,
      tseslint.configs.recommended,
      react.configs.flat.recommended,
      react.configs.flat['jsx-runtime'],
      reactHooks.configs.flat.recommended,
      reactRefresh.configs.vite,
      prettierConfig,
    ],
    languageOptions: {
      ...react.configs.flat.recommended.languageOptions,
      globals: globals.browser,
    },
    rules: {
      // RNF Privacidade/LGPD e Segurança (ARCHITECTURE §Segurança do que existe):
      // conteúdo do contrato só pode nascer de nós React a partir do AST resolvido.
      'react/no-danger': 'error',
      'react/prop-types': 'off', // tipagem via TypeScript, não PropTypes
    },
    settings: {
      react: {
        version: 'detect',
      },
    },
  },
])
