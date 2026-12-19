import assert from 'node:assert/strict';
import test from 'node:test';
import {
  ESSENTIAL_AI_MAX_PROMPT_CHARS,
  buildEssentialAiHistoryPayload,
  createEssentialAiMessage,
  formatEssentialAiError,
  parseEssentialAiTrigger,
  sanitizeEssentialAiPrompt,
} from './essentialAi.ts';

test('parseEssentialAiTrigger detects secret EssentialAI invocations', () => {
  assert.deepEqual(parseEssentialAiTrigger('EssentialAI'), {
    triggered: true,
    initialPrompt: null,
  });
  assert.deepEqual(parseEssentialAiTrigger('essential ai'), {
    triggered: true,
    initialPrompt: null,
  });
  assert.deepEqual(parseEssentialAiTrigger('/essentialai'), {
    triggered: true,
    initialPrompt: null,
  });
  assert.deepEqual(parseEssentialAiTrigger('hey essentialai!'), {
    triggered: true,
    initialPrompt: null,
  });
});

test('parseEssentialAiTrigger extracts inline initial prompt when provided', () => {
  assert.deepEqual(parseEssentialAiTrigger('EssentialAI: explain eigenvalues'), {
    triggered: true,
    initialPrompt: 'explain eigenvalues',
  });
  assert.deepEqual(parseEssentialAiTrigger('ask essential ai what is Euler identity?'), {
    triggered: true,
    initialPrompt: 'what is Euler identity?',
  });
  assert.deepEqual(parseEssentialAiTrigger('@essentialai integrate x*sin(x)'), {
    triggered: true,
    initialPrompt: 'integrate x*sin(x)',
  });
});

test('parseEssentialAiTrigger ignores normal math, equations, and other Easter eggs', () => {
  assert.deepEqual(parseEssentialAiTrigger('2x + 5 = 13'), {
    triggered: false,
    initialPrompt: null,
  });
  assert.deepEqual(parseEssentialAiTrigger('Kisi is so cute'), {
    triggered: false,
    initialPrompt: null,
  });
  assert.deepEqual(parseEssentialAiTrigger('2574'), {
    triggered: false,
    initialPrompt: null,
  });
  assert.deepEqual(parseEssentialAiTrigger('   '), {
    triggered: false,
    initialPrompt: null,
  });
  assert.deepEqual(parseEssentialAiTrigger('essentialai = 5'), {
    triggered: false,
    initialPrompt: null,
  });
});

test('sanitizeEssentialAiPrompt trims and clamps overly long prompts', () => {
  const longText = '  ' + 'a'.repeat(ESSENTIAL_AI_MAX_PROMPT_CHARS + 200) + '  ';
  const cleaned = sanitizeEssentialAiPrompt(longText);
  assert.equal(cleaned.length, ESSENTIAL_AI_MAX_PROMPT_CHARS);
});

test('buildEssentialAiHistoryPayload omits pending or error messages', () => {
  const msgs = [
    createEssentialAiMessage('user', 'Hi'),
    createEssentialAiMessage('assistant', 'Hello!', {}),
    createEssentialAiMessage('user', 'Broken', { error: 'Network' }),
    createEssentialAiMessage('assistant', '', { pending: true }),
  ];
  assert.deepEqual(buildEssentialAiHistoryPayload(msgs), [
    { role: 'user', text: 'Hi' },
    { role: 'model', text: 'Hello!' },
  ]);
});

test('formatEssentialAiError extracts string or object error cleanly', () => {
  assert.equal(formatEssentialAiError('Missing API key'), 'Missing API key');
  assert.equal(
    formatEssentialAiError({ error: 'Rate limit exceeded' }),
    'Rate limit exceeded',
  );
  assert.equal(
    formatEssentialAiError(new Error('Request failed')),
    'Request failed',
  );
  assert.equal(
    formatEssentialAiError(null),
    'EssentialAI could not reach Gemini right now. Please try again.',
  );
});
