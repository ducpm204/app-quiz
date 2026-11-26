import assert from 'node:assert/strict';
import test from 'node:test';
import { DEFAULT_LOCALE, LOCALES, MESSAGES, resolveLocale, translate } from '../src/i18n/index.ts';
import { validateAuth } from '../src/features/auth/validation.ts';
import { newQuestion, validateQuiz } from '../src/features/quiz/editor.ts';
import { ApiError, apiErrorMessage } from '../src/services/api/errors.ts';

test('every locale defines the same nonempty messages and placeholders', () => {
  const keys = Object.keys(MESSAGES.en).sort();
  for (const locale of LOCALES) {
    assert.deepEqual(Object.keys(MESSAGES[locale]).sort(), keys);
    for (const key of keys) {
      const message = MESSAGES[locale][key];
      assert.ok(message.trim(), `${locale}: ${key}`);
      assert.deepEqual(
        message.match(/\{\w+\}/g)?.sort(),
        MESSAGES.en[key].match(/\{\w+\}/g)?.sort(),
        `${locale}: ${key}`,
      );
    }
  }
});

test('a saved language wins over the first supported device language', () => {
  assert.equal(resolveLocale('vi', ['zh-CN', 'en-US']), 'vi');
  assert.equal(resolveLocale('fr', ['fr-FR', 'zh-Hans-CN', 'en-US']), 'zh-CN');
  assert.equal(resolveLocale(null, ['en-GB', 'vi-VN']), 'en');
  assert.equal(resolveLocale(null, ['ko-KR']), DEFAULT_LOCALE);
  assert.equal(resolveLocale('__proto__'), DEFAULT_LOCALE);
});

test('interpolation, form validation and API errors use the selected locale', () => {
  const zh = (key, params) => translate('zh-CN', key, params);
  const en = (key, params) => translate('en', key, params);
  assert.equal(zh('common.questionProgress', { number: 1, total: 5 }), '第 1 题／共 5 题');
  assert.equal(en('home.greeting', { name: 'Minh' }), 'Hello, Minh');
  assert.equal(en('home.greeting', Object.create({ name: 'Minh' })), 'Hello, {name}');
  assert.equal(
    validateAuth({ user_name: 'learner', password: '123' }, undefined, en).password,
    en('auth.passwordLength'),
  );
  const quiz = { title: 'HSK 1', summary: '', questions: [newQuestion(1)] };
  assert.equal(validateQuiz(quiz, zh)['questions.0.correct_answer_index'], '第 1 题：请选择一个正确答案。');
  const error = ApiError.localized('api.offline', 503);
  assert.equal(error.status, 503);
  assert.equal(apiErrorMessage(error, zh), zh('api.offline'));
});
