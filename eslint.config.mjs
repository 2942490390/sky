/**
 * @file ESLint 扁平配置。
 * @description
 * 统一 JavaScript / Vue 代码规范：
 * - 行尾统一为 Unix LF
 * - 语句末尾不写分号
 * - 启用 ESLint 推荐规则与 Vue 基础规则，保证语法正确
 */

import js from '@eslint/js'
import pluginVue from 'eslint-plugin-vue'
import globals from 'globals'

export default [
  {
    ignores: [
      'node_modules/**',
      'unpackage/**',
      'dist/**',
      'static/**',
      '.refactor-tmp/**'
    ]
  },
  js.configs.recommended,
  ...pluginVue.configs['flat/essential'],
  {
    files: ['**/*.{js,vue}'],
    languageOptions: {
      ecmaVersion: 'latest',
      sourceType: 'module',
      globals: {
        ...globals.browser,
        ...globals.es2021,
        process: 'readonly',
        uni: 'readonly',
        h5gg: 'readonly',
        plus: 'readonly',
        getApp: 'readonly',
        getCurrentPages: 'readonly',
        setWindowRect: 'readonly',
        setWindowDrag: 'readonly',
        setWindowTouch: 'readonly',
        setWindowVisible: 'readonly',
        setLayoutAction: 'readonly',
        ResizeObserver: 'readonly',
        defineProps: 'readonly',
        defineEmits: 'readonly',
        defineExpose: 'readonly',
        defineOptions: 'readonly',
        withDefaults: 'readonly'
      }
    },
    rules: {
      semi: ['error', 'never'],
      'linebreak-style': ['error', 'unix'],
      'no-unused-vars': ['error', { args: 'none', caughtErrors: 'none', varsIgnorePattern: '^_' }],
      'no-empty': ['error', { allowEmptyCatch: true }],
      'no-undef': 'error',
      'no-redeclare': 'error',
      'no-dupe-keys': 'error',
      'no-unreachable': 'error',
      'no-cond-assign': 'off',
      'no-useless-escape': 'error',
      'vue/multi-word-component-names': 'off',
      quotes: 'off',
      indent: 'off',
      'comma-dangle': 'off'
    }
  },
  {
    files: ['vite.config.js', 'eslint.config.mjs'],
    languageOptions: {
      globals: {
        ...globals.node
      }
    }
  }
]
