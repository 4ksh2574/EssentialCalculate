import test from 'node:test';
import assert from 'node:assert/strict';
import {
  INITIAL_DETECTIVE_STATE,
  crackArchiveEditionLead,
  evaluateDetectiveKeypadAction,
  evaluateDetectiveSoundProfileAction,
  evaluateDetectiveTextAction,
  getActiveDetectiveLead,
  sanitizeDetectiveState,
} from './detectiveCase';
import { evaluateTokens } from './calculator';

test('detective game progresses cleanly through all 5 leads to unlock Newsprint', () => {
  let state = INITIAL_DETECTIVE_STATE;
  assert.equal(getActiveDetectiveLead(state)?.id, 1);
  assert.equal(state.newsprintUnlocked, false);

  // Lead 1: division by zero (e.g., 6 ÷ 0)
  const t1 = evaluateDetectiveKeypadAction(state, ['6', '÷', '0'], 'DEG', NaN);
  assert.equal(t1.crackedLeadId, 1);
  assert.equal(t1.pillText, 'FIRST LEAD CRACKED · 1/5');
  assert.equal(t1.banner?.headline, "NOW THAT'S A STORY");
  state = t1.nextState;
  assert.equal(getActiveDetectiveLead(state)?.id, 2);

  // Out-of-order lead 3 before lead 2 does NOT crack early
  const earlyTan = evaluateDetectiveKeypadAction(state, ['TAN(', '90', ')'], 'DEG', NaN);
  assert.equal(earlyTan.crackedLeadId, null);

  // Lead 2: switch sound profile to typewriter
  const t2 = evaluateDetectiveSoundProfileAction(state, 'typewriter');
  assert.equal(t2.crackedLeadId, 2);
  assert.equal(t2.pillText, 'THE PLOT THICKENS · 2/5');
  state = t2.nextState;
  assert.equal(getActiveDetectiveLead(state)?.id, 3);

  // Lead 3: tan(90) in DEG mode (RAD mode must not trigger)
  const radTan = evaluateDetectiveKeypadAction(state, ['TAN(', '90', ')'], 'RAD', -1.9952);
  assert.equal(radTan.crackedLeadId, null);

  const t3 = evaluateDetectiveKeypadAction(state, ['TAN(', '90', ')'], 'DEG', NaN);
  assert.equal(t3.crackedLeadId, 3);
  assert.equal(t3.pillText, 'HOT ON THE TRAIL · 3/5');
  assert.equal(t3.banner?.headline, 'SOURCE CONFIRMED');
  state = t3.nextState;
  assert.equal(getActiveDetectiveLead(state)?.id, 4);

  // Lead 4: overflow such as 1000^1000 or 200!
  const powOverflow = evaluateTokens(['1000', '^', '1000'], 'DEG');
  assert.equal(powOverflow, Infinity);
  const t4 = evaluateDetectiveKeypadAction(state, ['1000', '^', '1000'], 'DEG', powOverflow);
  assert.equal(t4.crackedLeadId, 4);
  assert.equal(t4.pillText, 'ONE LEAD LEFT · 4/5');
  assert.equal(t4.banner?.headline, "THAT'S TOO LONG");
  assert.equal(t4.banner?.subNote, "(That's what she said)");
  state = t4.nextState;
  assert.equal(getActiveDetectiveLead(state)?.id, 5);

  // Lead 5: tapping Today's Edition in History archive unlocks Newsprint
  const t5 = crackArchiveEditionLead(state);
  assert.equal(t5.crackedLeadId, 5);
  assert.equal(t5.isFinalUnlock, true);
  assert.equal(t5.pillText, 'SECRET SKIN FOUND · NEWSPRINT');
  assert.equal(t5.banner?.headline, 'EXTRA! EXTRA!');
  assert.equal(t5.nextState.newsprintUnlocked, true);
  assert.equal(getActiveDetectiveLead(t5.nextState), null);
});

test('text expression mode also triggers leads 1, 3, and 4 cleanly', () => {
  let state = INITIAL_DETECTIVE_STATE;

  const t1 = evaluateDetectiveTextAction(state, '6 / 0', 'DEG', NaN);
  assert.equal(t1.crackedLeadId, 1);
  state = evaluateDetectiveSoundProfileAction(t1.nextState, 'typewriter').nextState;

  const t3 = evaluateDetectiveTextAction(state, 'tan(90)', 'DEG', NaN);
  assert.equal(t3.crackedLeadId, 3);
  state = t3.nextState;

  const t4 = evaluateDetectiveTextAction(state, '10^500', 'DEG', Infinity, 'Infinity');
  assert.equal(t4.crackedLeadId, 4);
});

test('sanitizeDetectiveState normalizes malformed payloads safely', () => {
  const cleaned = sanitizeDetectiveState({ crackedLeads: [3, 1, 99, 1], newsprintUnlocked: false });
  assert.deepEqual(cleaned.crackedLeads, [1, 3]);
  assert.equal(cleaned.newsprintUnlocked, false);

  const solved = sanitizeDetectiveState({ crackedLeads: [5] });
  assert.equal(solved.newsprintUnlocked, true);
});
