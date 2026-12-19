import test from 'node:test';
import assert from 'node:assert/strict';
import {
  KisiMiniScoldTracker,
  analyzeKisiMiniSentiment,
  evaluateKisiMiniEasterEgg,
} from './kisiMiniEasterEgg';

test('positive statements about Kisi output exact string Kisi🪷 is Cutie🥰', () => {
  const tracker = new KisiMiniScoldTracker();
  for (const phrase of [
    'Kisi is so cute',
    'I love Kisi',
    'Kisi is kind and smart',
    'Kisi is not ugly at all',
    'Nobody dislikes Kisi',
    'Nothing is wrong with Kisi',
    'Kisi is the best!',
    'kisi 🥰',
  ]) {
    const res = evaluateKisiMiniEasterEgg(phrase, false, tracker);
    assert.equal(res.matched, true, phrase);
    assert.equal(res.sentiment, 'positive', phrase);
    assert.equal(res.headline, 'Kisi🪷 is Cutie🥰', phrase);
  }
});

test('positive statements about Mini output exact string Mini🎐 is Cutie 🥰', () => {
  const tracker = new KisiMiniScoldTracker();
  for (const phrase of [
    'Mini is adorable',
    'Mini is never mean',
    'Mini is not bad',
    'Everyone adores Mini',
    'Mini makes people smile ✨',
    'Mini is better than anyone',
    "Don't ever disrespect Mini",
  ]) {
    const res = evaluateKisiMiniEasterEgg(phrase, false, tracker);
    assert.equal(res.matched, true, phrase);
    assert.equal(res.sentiment, 'positive', phrase);
    assert.equal(res.headline, 'Mini🎐 is Cutie 🥰', phrase);
  }
});

test('positive statements mentioning both Kisi and Mini honor both', () => {
  const tracker = new KisiMiniScoldTracker();
  const res = evaluateKisiMiniEasterEgg('Kisi and Mini are super sweet and kind', false, tracker);
  assert.equal(res.matched, true);
  assert.equal(res.target, 'both');
  assert.equal(res.sentiment, 'positive');
  assert.equal(res.headline, 'Kisi🪷 is Cutie🥰 · Mini🎐 is Cutie 🥰');
});

test('negation of positive words and negative/unethical phrases trigger scold', () => {
  const negatives = [
    'Kisi is not cute',
    "Mini isn't nice",
    'I hate Kisi',
    'Mini is ugly',
    'Kisi is annoying and rude',
    'Nobody likes Mini',
    'Bully Kisi',
    'Kisi looks nice, but she is rude',
    'Mini is 0/10',
    'Kisi sucks',
    'Mini is worse than ever',
  ];

  for (const phrase of negatives) {
    assert.equal(analyzeKisiMiniSentiment(phrase), 'negative', phrase);
  }
});

test('every consecutive negative input yields a unique scold string', () => {
  const tracker = new KisiMiniScoldTracker();
  const seen = new Set<string>();
  const inputs = [
    'Kisi is ugly',
    'Mini is rude',
    'I hate Kisi',
    'Mini is not cute',
    'Kisi is boring',
    'Mini is annoying',
    'Kisi is mean',
    'Mini is trash',
    'Kisi sucks',
    'Mini is worst',
    'Kisi is stupid',
    'Mini is dumb',
    'Kisi is fake',
    'Mini is selfish',
    'Kisi is lazy',
    'Mini is toxic',
    'Kisi is pathetic',
    'Mini is gross',
    'Kisi is a loser',
    'Mini is cruel',
    'Kisi is awful',
    'Mini is terrible',
    'Kisi is horrible',
    'Mini is horrible',
    'Kisi is ugly',
    'Mini is ugly',
    'I hate Kisi',
    'I hate Mini',
  ];

  for (const phrase of inputs) {
    const res = evaluateKisiMiniEasterEgg(phrase, false, tracker);
    assert.equal(res.sentiment, 'negative', phrase);
    assert.ok(!seen.has(res.headline), `Repeated scold: ${res.headline}`);
    seen.add(res.headline);
  }
});

test('pure math expressions using variable names are not hijacked when math succeeds', () => {
  const tracker = new KisiMiniScoldTracker();
  const res = evaluateKisiMiniEasterEgg('mini + 5 = 10', true, tracker);
  assert.equal(res.matched, false);
});
