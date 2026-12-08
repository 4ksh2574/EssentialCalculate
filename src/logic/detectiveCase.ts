import { AngleUnit, SoundProfile } from '../types/calculator';
import { evaluateTokens } from './calculator';

export type DetectiveLeadId = 1 | 2 | 3 | 4 | 5;

export interface DetectiveLeadDef {
  id: DetectiveLeadId;
  code: string;
  clue: string;
}

export interface DetectiveBanner {
  headline: string;
  subtitle: string;
  subNote?: string;
}

export interface DetectiveState {
  crackedLeads: DetectiveLeadId[];
  newsprintUnlocked: boolean;
}

export interface DetectiveTransitionResult {
  nextState: DetectiveState;
  crackedLeadId: DetectiveLeadId | null;
  pillText: string | null;
  banner: DetectiveBanner | null;
  isFinalUnlock: boolean;
}

export const INITIAL_DETECTIVE_STATE: DetectiveState = {
  crackedLeads: [],
  newsprintUnlocked: false,
};

export const DETECTIVE_LEADS: DetectiveLeadDef[] = [
  {
    id: 1,
    code: 'LEAD #01',
    clue: 'Split something into nothing.',
  },
  {
    id: 2,
    code: 'LEAD #02',
    clue: 'Make your keys go clack-clack-ding.',
  },
  {
    id: 3,
    code: 'LEAD #03',
    clue: 'A guy named Tan took a 90-degree turn. Sources say he went off the charts.',
  },
  {
    id: 4,
    code: 'LEAD #04',
    clue: 'Some numbers are too big to print. Find one.',
  },
  {
    id: 5,
    code: 'LEAD #05',
    clue: "Today's edition is already in the archive.",
  },
];

export function sanitizeDetectiveState(raw: unknown): DetectiveState {
  if (!raw || typeof raw !== 'object') {
    return { ...INITIAL_DETECTIVE_STATE };
  }
  const obj = raw as Partial<DetectiveState>;
  const validSet = new Set<DetectiveLeadId>();
  if (Array.isArray(obj.crackedLeads)) {
    for (const item of obj.crackedLeads) {
      if (item === 1 || item === 2 || item === 3 || item === 4 || item === 5) {
        validSet.add(item);
      }
    }
  }
  const crackedLeads = Array.from(validSet).sort((a, b) => a - b);
  const newsprintUnlocked = Boolean(obj.newsprintUnlocked || crackedLeads.includes(5));
  return { crackedLeads, newsprintUnlocked };
}

export function getActiveDetectiveLead(state: DetectiveState): DetectiveLeadDef | null {
  if (state.newsprintUnlocked) return null;
  for (const lead of DETECTIVE_LEADS) {
    if (!state.crackedLeads.includes(lead.id)) {
      return lead;
    }
  }
  return null;
}

export function isDivisionByZeroTokens(tokens: string[], angleUnit: AngleUnit): boolean {
  for (let i = 0; i < tokens.length - 1; i++) {
    if (tokens[i] === '÷') {
      const next = tokens[i + 1];
      if (next === '0' || next === '-0' || next === '0.0') return true;
      // Extract simple denominator sub-expression up to next + / - / )
      if (next === '(') {
        let depth = 0;
        const sub: string[] = [];
        for (let j = i + 1; j < tokens.length; j++) {
          const tok = tokens[j];
          sub.push(tok);
          if (tok === '(' || tok.endsWith('(')) depth++;
          else if (tok === ')') {
            depth--;
            if (depth <= 0) break;
          }
        }
        const subVal = evaluateTokens(sub, angleUnit);
        if (subVal !== null && Math.abs(subVal) < 1e-15) return true;
      } else {
        const subVal = evaluateTokens([next], angleUnit);
        if (subVal !== null && Math.abs(subVal) < 1e-15) return true;
      }
    }
  }
  return false;
}

export function isDivisionByZeroText(expr: string): boolean {
  return /[÷/]\s*\(?\s*0(?:\.0+)?\s*\)?(?:\s|$|[+\-×÷*/^),])/.test(expr);
}

export function isTanNinetyTokens(tokens: string[], angleUnit: AngleUnit): boolean {
  if (angleUnit !== 'DEG') return false;
  for (let i = 0; i < tokens.length; i++) {
    if (tokens[i] === 'TAN(') {
      let depth = 1;
      const inner: string[] = [];
      for (let j = i + 1; j < tokens.length; j++) {
        const tok = tokens[j];
        if (tok === '(' || tok.endsWith('(')) {
          depth++;
          inner.push(tok);
        } else if (tok === ')') {
          depth--;
          if (depth === 0) break;
          inner.push(tok);
        } else {
          inner.push(tok);
        }
      }
      if (inner.length > 0) {
        const arg = evaluateTokens(inner, 'DEG');
        if (arg !== null && Number.isFinite(arg) && Math.abs(Math.abs(arg) % 180 - 90) < 1e-9) {
          return true;
        }
      }
    }
  }
  return false;
}

export function isTanNinetyText(expr: string, angleUnit: AngleUnit): boolean {
  if (angleUnit !== 'DEG') return false;
  const normalized = expr.toLowerCase().replace(/\s+/g, '');
  return /\btan\(\s*-?(?:90|270|450)\s*\)/.test(normalized);
}

export function isOverflowResult(rawValue: number | null, textDisplay?: string): boolean {
  if (rawValue !== null) {
    if (rawValue === Infinity || rawValue === -Infinity) return true;
    if (Number.isFinite(rawValue) && Math.abs(rawValue) >= 1e100) return true;
  }
  if (textDisplay) {
    const clean = textDisplay.trim();
    if (clean === 'Infinity' || clean === '-Infinity' || /overflow/i.test(clean)) return true;
    const sciMatch = clean.match(/e\+?(\d+)/i);
    if (sciMatch && Number(sciMatch[1]) >= 100) return true;
  }
  return false;
}

function applyCrackedLead(state: DetectiveState, leadId: DetectiveLeadId): DetectiveTransitionResult {
  if (state.crackedLeads.includes(leadId)) {
    return {
      nextState: state,
      crackedLeadId: null,
      pillText: null,
      banner: null,
      isFinalUnlock: false,
    };
  }

  const nextCracked = [...state.crackedLeads, leadId].sort((a, b) => a - b) as DetectiveLeadId[];
  const isFinalUnlock = leadId === 5;
  const nextState: DetectiveState = {
    crackedLeads: nextCracked,
    newsprintUnlocked: state.newsprintUnlocked || isFinalUnlock,
  };

  switch (leadId) {
    case 1:
      return {
        nextState,
        crackedLeadId: 1,
        pillText: 'FIRST LEAD CRACKED · 1/5',
        banner: {
          headline: "NOW THAT'S A STORY",
          subtitle: 'A tip just came in. The case file is under the ??? skin.',
        },
        isFinalUnlock: false,
      };
    case 2:
      return {
        nextState,
        crackedLeadId: 2,
        pillText: 'THE PLOT THICKENS · 2/5',
        banner: null,
        isFinalUnlock: false,
      };
    case 3:
      return {
        nextState,
        crackedLeadId: 3,
        pillText: 'HOT ON THE TRAIL · 3/5',
        banner: {
          headline: 'SOURCE CONFIRMED',
          subtitle: 'Lead cracked. Now go big. Really big.',
        },
        isFinalUnlock: false,
      };
    case 4:
      return {
        nextState,
        crackedLeadId: 4,
        pillText: 'ONE LEAD LEFT · 4/5',
        banner: {
          headline: "THAT'S TOO LONG",
          subNote: "(That's what she said)",
          subtitle: "Lead cracked. The archive has today's paper.",
        },
        isFinalUnlock: false,
      };
    case 5:
      return {
        nextState,
        crackedLeadId: 5,
        pillText: 'SECRET SKIN FOUND · NEWSPRINT',
        banner: {
          headline: 'EXTRA! EXTRA!',
          subtitle: "Newsprint is yours. Welcome to the paper. · Aksh's Favourite Theme",
        },
        isFinalUnlock: true,
      };
  }
}

export function evaluateDetectiveKeypadAction(
  state: DetectiveState,
  tokens: string[],
  angleUnit: AngleUnit,
  rawNumericResult: number | null,
): DetectiveTransitionResult {
  const active = getActiveDetectiveLead(state);
  if (!active) {
    return { nextState: state, crackedLeadId: null, pillText: null, banner: null, isFinalUnlock: false };
  }

  if (active.id === 1 && isDivisionByZeroTokens(tokens, angleUnit)) {
    return applyCrackedLead(state, 1);
  }
  if (active.id === 3 && isTanNinetyTokens(tokens, angleUnit)) {
    return applyCrackedLead(state, 3);
  }
  if (active.id === 4 && isOverflowResult(rawNumericResult)) {
    return applyCrackedLead(state, 4);
  }

  return { nextState: state, crackedLeadId: null, pillText: null, banner: null, isFinalUnlock: false };
}

export function evaluateDetectiveTextAction(
  state: DetectiveState,
  expr: string,
  angleUnit: AngleUnit,
  rawNumericResult: number | null,
  displayText?: string,
): DetectiveTransitionResult {
  const active = getActiveDetectiveLead(state);
  if (!active) {
    return { nextState: state, crackedLeadId: null, pillText: null, banner: null, isFinalUnlock: false };
  }

  if (active.id === 1 && isDivisionByZeroText(expr)) {
    return applyCrackedLead(state, 1);
  }
  if (active.id === 3 && isTanNinetyText(expr, angleUnit)) {
    return applyCrackedLead(state, 3);
  }
  if (active.id === 4 && isOverflowResult(rawNumericResult, displayText)) {
    return applyCrackedLead(state, 4);
  }

  return { nextState: state, crackedLeadId: null, pillText: null, banner: null, isFinalUnlock: false };
}

export function evaluateDetectiveSoundProfileAction(
  state: DetectiveState,
  profile: SoundProfile,
): DetectiveTransitionResult {
  const active = getActiveDetectiveLead(state);
  if (active?.id === 2 && profile === 'typewriter') {
    return applyCrackedLead(state, 2);
  }
  return { nextState: state, crackedLeadId: null, pillText: null, banner: null, isFinalUnlock: false };
}

export function crackArchiveEditionLead(state: DetectiveState): DetectiveTransitionResult {
  const active = getActiveDetectiveLead(state);
  if (active?.id === 5) {
    return applyCrackedLead(state, 5);
  }
  return { nextState: state, crackedLeadId: null, pillText: null, banner: null, isFinalUnlock: false };
}
