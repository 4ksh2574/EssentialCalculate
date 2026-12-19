export type KisiMiniTarget = 'kisi' | 'mini' | 'both';
export type KisiMiniSentiment = 'positive' | 'negative' | 'neutral';

export interface KisiMiniEasterEggResult {
  matched: boolean;
  target: KisiMiniTarget | null;
  sentiment: KisiMiniSentiment | null;
  headline: string;
  subtitle: string;
  badge: string;
  scoldId?: number;
}

const TARGET_KISI_RE = /\bkisi(?:['’]s)?\b/i;
const TARGET_MINI_RE = /\bmini(?:['’]s)?\b/i;

const POSITIVE_EMOJIS = [
  '🥰', '😍', '💕', '💖', '💗', '💓', '💞', '💝', '❤️', '♥️', '♥', '❤',
  '🩷', '🪷', '🌸', '✨', '🌟', '⭐', '😊', '🥹', '🫶', '👍', '🙌', '💯',
  '😇', '💐', '🌺', '🎀', '🎐', '🤗', '😘',
];

const NEGATIVE_EMOJIS = ['👎', '🤮', '🤢', '💩', '😡', '🤬', '😒', '🙄', '💀', '🖕', '🤡', '❌', '🚫', '💢', '😤'];

const POSITIVE_WORDS = new Set([
  'cute', 'cutie', 'cuter', 'cutest', 'adorable', 'sweet', 'sweetest', 'sweetheart',
  'lovely', 'loveliest', 'love', 'loves', 'loved', 'loving', 'like', 'likes', 'liked',
  'adore', 'adores', 'adored', 'admire', 'admires', 'admired', 'pretty', 'prettier',
  'prettiest', 'beautiful', 'gorgeous', 'stunning', 'charming', 'kind', 'kinder',
  'kindest', 'kindly', 'kindness', 'caring', 'care', 'cares', 'nice', 'nicer',
  'nicest', 'good', 'better', 'best', 'great', 'greater', 'greatest', 'amazing',
  'awesome', 'wonderful', 'fantastic', 'brilliant', 'smart', 'smarter', 'smartest',
  'intelligent', 'clever', 'wise', 'bright', 'funny', 'hilarious', 'joyful',
  'happy', 'happiest', 'cheerful', 'warm', 'gentle', 'angel', 'angelic', 'queen',
  'princess', 'gem', 'treasure', 'star', 'sunshine', 'precious', 'wholesome',
  'pure', 'bestie', 'favorite', 'favourite', 'perfect', 'perfection', 'cool',
  'super', 'superb', 'fabulous', 'marvelous', 'marvellous', 'splendid', 'elite',
  'goat', 'pookie', 'blessing', 'blessed', 'respect', 'respects', 'respected',
  'proud', 'talented', 'creative', 'helpful', 'loyal', 'honest', 'friendly',
  'polite', 'radiant', 'glowing', 'delightful', 'iconic', 'legend', 'legendary',
  'heart', 'hearts', 'protect', 'protects', 'defend', 'defends', 'cherish',
  'cherishes', 'appreciate', 'appreciates', 'appreciated', 'support', 'supports',
  'cheer', 'cheers', 'inspire', 'inspires', 'inspiring', 'brighten', 'brightens',
  'smile', 'smiles', 'graceful', 'compassionate', 'thoughtful', 'generous',
  'sincere', 'genuine', 'special', 'specials', 'winner', 'hero', 'brave',
  'cutiepie', 'doll', 'darling', 'dear', 'dearest', 'beloved', 'heavenly',
  'divine', 'magic', 'magical', 'purest', 'worthy', 'deserving', 'yay', 'w',
]);

const NEGATIVE_WORDS = new Set([
  'ugly', 'uglier', 'ugliest', 'stupid', 'stupider', 'stupidest', 'dumb', 'dumber',
  'dumbest', 'idiot', 'idiotic', 'moron', 'fool', 'foolish', 'pathetic', 'annoying',
  'irritating', 'boring', 'cringe', 'weird', 'weirdo', 'creepy', 'gross',
  'disgusting', 'nasty', 'trash', 'garbage', 'rubbish', 'worthless', 'useless',
  'loser', 'losers', 'failure', 'fail', 'fails', 'failed', 'mean', 'meaner',
  'meanest', 'rude', 'ruder', 'rudest', 'cruel', 'evil', 'wicked', 'toxic',
  'selfish', 'greedy', 'arrogant', 'fake', 'liar', 'dishonest', 'lazy',
  'terrible', 'horrible', 'awful', 'worst', 'bad', 'worse', 'hate', 'hates',
  'hated', 'hating', 'dislike', 'dislikes', 'disliked', 'despise', 'despises',
  'loathe', 'loathes', 'detest', 'detests', 'suck', 'sucks', 'sucked', 'stink',
  'stinks', 'mid', 'overrated', 'lame', 'clown', 'embarrassing', 'shame',
  'shameful', 'cry', 'die', 'dies', 'died', 'kill', 'kills', 'killed', 'hurt',
  'hurts', 'hurting', 'hit', 'hits', 'punch', 'punches', 'slap', 'slaps',
  'kick', 'kicks', 'destroy', 'destroys', 'ruin', 'ruins', 'curse', 'curses',
  'damn', 'hell', 'bitch', 'fuck', 'fucking', 'shit', 'shitty', 'asshole',
  'bastard', 'jerk', 'brat', 'bully', 'bullies', 'bullying', 'bullied',
  'crybaby', 'dumbass', 'jealous', 'envious', 'spoiled', 'weak', 'coward',
  'unworthy', 'unlovable', 'unwanted', 'forgettable', 'broken', 'mistake',
  'problem', 'burden', 'mock', 'mocks', 'mocking', 'roast', 'roasts',
  'roasting', 'disrespect', 'disrespects', 'disrespected', 'insult', 'insults',
  'insulting', 'ignore', 'ignores', 'exclude', 'excludes', 'betray', 'betrays',
  'steal', 'steals', 'stealing', 'lie', 'lies', 'lying', 'slander', 'trashy',
  'vile', 'villain', 'monster', 'horrid', 'atrocious', 'mediocre', 'irrelevant',
  'unpleasant', 'unfriendly', 'unkind', 'heartless', 'cold', 'bitter', 'petty',
  'greedy', 'hopeless', 'hopelessly', 'dumb', 'lousy', 'repulsive', 'yuck', 'ew',
]);

const NEGATION_CUES = new Set([
  'not', 'no', 'never', 'neither', 'nor', 'without', 'hardly', 'barely',
  'scarcely', 'seldom', 'rarely', 'nothing', 'nobody', 'none', 'nowhere',
  "isn't", "aren't", "wasn't", "weren't", "don't", "doesn't", "didn't",
  "won't", "wouldn't", "can't", "cannot", "couldn't", "shouldn't", "hasn't",
  "haven't", "hadn't", 'isnt', 'arent', 'wasnt', 'werent', 'dont', 'doesnt',
  'didnt', 'wont', 'wouldnt', 'cant', 'couldnt', 'shouldnt', 'aint', "ain't",
  'stop', 'quit', 'zero',
]);

const HARM_VERBS = new Set([
  'bully', 'bullies', 'bullying', 'hurt', 'hurts', 'hurting', 'hit', 'hits',
  'punch', 'punches', 'slap', 'slaps', 'kick', 'kicks', 'kill', 'kills',
  'destroy', 'destroys', 'ruin', 'ruins', 'mock', 'mocks', 'mocking',
  'roast', 'roasts', 'roasting', 'disrespect', 'disrespects', 'disrespecting',
  'insult', 'insults', 'insulting', 'hate', 'hates', 'hating', 'slander',
  'betray', 'betrays', 'lie', 'lies', 'steal', 'steals', 'tease', 'teases',
]);

const PROTECTIVE_VERBS = new Set([
  'protect', 'protects', 'defend', 'defends', 'love', 'loves', 'support',
  'supports', 'respect', 'respects', 'cherish', 'cherishes', 'hug', 'hugs',
  'help', 'helps', 'care', 'cares', 'guard', 'guards', 'celebrate', 'appreciate',
]);

const ENGLISH_GRAMMAR_HINTS = new Set([
  'is', 'are', 'was', 'were', 'am', 'be', 'been', 'being',
  'very', 'so', 'super', 'really', 'extremely', 'always', 'never', 'not',
  'the', 'a', 'an', 'she', 'he', 'they', 'my', 'our', 'best', 'cute', 'cutie',
  'sweet', 'nice', 'good', 'bad', 'ugly', 'mean', 'rude', 'love', 'hate', 'like',
  'and', 'but', 'or', 'because', 'most', 'more', 'less', 'too', 'deserves',
  'deserve', 'makes', 'make', 'feels', 'looks', 'seems', 'ever', 'forever',
]);

const SCOLD_TEMPLATES: Array<(who: string) => string> = [
  (who) => `Excuse you?! Watch your words—speaking negatively about ${who} is strictly against the rules here.`,
  (who) => `Grammar check passed, ethics check FAILED! Apologize to ${who} immediately before touching another key.`,
  (who) => `Whoa, hold on! Who gave you permission to say anything unkind about ${who}? Fix that attitude right now!`,
  (who) => `Syntax Error: Zero manners detected. ${who} deserves pure kindness, not your grumpy energy!`,
  (who) => `Bold of you to type that about ${who} on my watch. Take it back and try some basic decency!`,
  (who) => `Stop right there! Being rude to ${who} is an instant ethics violation. Rewrite that sentence nicely!`,
  (who) => `Yikes! That message just flunked Grammar & Human Decency 101. Be nice to ${who}!`,
  (who) => `Unacceptable! This calculator only computes math and kindness—disrespecting ${who} gets zero tolerance.`,
  (who) => `Wait a second… did you really try to slander ${who}? Go stand in the timeout corner and reflect!`,
  (who) => `Denied! Every rule of English grammar and ethics says you owe ${who} a heartfelt apology right now.`,
  (who) => `Shame on your keyboard for typing that about ${who}! Clear that negativity and start over with respect.`,
  (who) => `Alert: Unethical take detected! ${who} is completely off-limits for shade, sarcasm, or mean remarks.`,
  (who) => `Seriously?! Trying to put ${who} down? Not today, not tomorrow, not ever. Do better!`,
  (who) => `Beep boop—moral compass broken! You don't get to speak ill of ${who} and walk away unscathed.`,
  (who) => `Detention slip issued! Rule #1 of this app: protect ${who} from bad vibes at all costs.`,
  (who) => `Nice try disguising negativity, but we read English grammar here. Be respectful to ${who}!`,
  (who) => `Out of bounds! Disrespecting ${who} gets you zero answers and a very firm finger wag.`,
  (who) => `Hard pass on that energy! ${who} brings joy—you brought attitude. Fix it before hitting Solve again!`,
  (who) => `Whoa there, keyboard critic! Take a deep breath and rethink why you just tried to be mean to ${who}.`,
  (who) => `Ethics violation #404: Kindness not found. ${who} deserves compliments, not criticism!`,
  (who) => `Nope! I'm locking up the math engine until you learn to talk nicely about ${who}.`,
  (who) => `Wait—really? Even a calculator knows better than to disrespect ${who}. Shame on you!`,
  (who) => `Catch yourself right now! Bad-mouthing ${who} is a guaranteed way to get scolded every single time.`,
  (who) => `Final warning from the Grammar & Ethics Council: treat ${who} with the sweetness they deserve!`,
];

const ESCALATION_PREFIXES = [
  'Again?!',
  'Excuse me, a repeat offense?!',
  'You still haven’t learned?!',
  'Oh, so we’re testing my patience today?!',
  'Seriously, another rude remark?!',
];

const NO_RESULT: KisiMiniEasterEggResult = {
  matched: false,
  target: null,
  sentiment: null,
  headline: '',
  subtitle: '',
  badge: '',
};

export function detectKisiMiniTarget(input: string): KisiMiniTarget | null {
  const hasKisi = TARGET_KISI_RE.test(input);
  const hasMini = TARGET_MINI_RE.test(input);
  if (hasKisi && hasMini) return 'both';
  if (hasKisi) return 'kisi';
  if (hasMini) return 'mini';
  return null;
}

/**
 * Prevents hijacking plain math expressions (e.g. `mini + 5 = 10` if evaluated as math)
 * while capturing all English sentences, opinions, comparisons, and emojis about Kisi or Mini.
 */
export function shouldEvaluateKisiMini(input: string, mathSucceeded: boolean): boolean {
  const target = detectKisiMiniTarget(input);
  if (!target) return false;
  if (!mathSucceeded) return true;

  const lower = input.toLowerCase();
  for (const emoji of POSITIVE_EMOJIS) {
    if (input.includes(emoji)) return true;
  }
  for (const emoji of NEGATIVE_EMOJIS) {
    if (input.includes(emoji)) return true;
  }
  const words = lower.match(/[a-z]+(?:['’][a-z]+)?/g) ?? [];
  return words.some(
    (w) =>
      POSITIVE_WORDS.has(w) ||
      NEGATIVE_WORDS.has(w) ||
      NEGATION_CUES.has(w) ||
      ENGLISH_GRAMMAR_HINTS.has(w),
  );
}

function tokenizeClauseWords(clause: string): string[] {
  const normalized = clause
    .toLowerCase()
    .replace(/’/g, "'")
    .replace(/n't\b/g, " not")
    .replace(/\bnot\s+only\b/g, 'notonly')
    .replace(/\bcan't\b/g, 'can not')
    .replace(/\bwon't\b/g, 'will not')
    .replace(/\bshan't\b/g, 'shall not')
    .replace(/\bain't\b/g, 'is not');

  return normalized.match(/[a-z]+(?:'[a-z]+)?|\d+\/\d+/g) ?? [];
}

function scoreClause(clause: string): { score: number; hasHarmVerb: boolean; hasProtectiveFrame: boolean } {
  const words = tokenizeClauseWords(clause);
  let score = 0;
  let hasHarmVerb = false;
  let hasProtectiveFrame = false;

  const lower = clause.toLowerCase();

  // Rating fractions like 10/10, 100/10 vs 0/10, 1/10
  for (const tok of words) {
    const ratingMatch = tok.match(/^(\d+)\/(\d+)$/);
    if (ratingMatch) {
      const num = Number(ratingMatch[1]);
      const den = Number(ratingMatch[2]);
      if (den > 0) {
        if (num / den >= 0.7) score += 2;
        else if (num / den <= 0.4) score -= 2;
      }
    }
  }

  // Emoji contributions
  for (const e of POSITIVE_EMOJIS) {
    if (clause.includes(e)) score += 2;
  }
  for (const e of NEGATIVE_EMOJIS) {
    if (clause.includes(e)) score -= 2.5;
  }

  // Multi-word English grammar & ethics idioms
  if (/\b(?:shut\s+up|go\s+away|get\s+lost|piece\s+of\s+(?:trash|garbage|shit)|waste\s+of\s+(?:time|space)|good\s+for\s+nothing|hate\s+on|laugh\s+at|make\s+(?:kisi|mini)\s+cry|look\s+down\s+on|worse\s+than|not\s+as\s+(?:good|cute|nice|sweet|smart)\s+as|less\s+(?:cute|nice|kind|smart|sweet)\s+than|could\s+never|as\s+if|yeah\s+right|who\s+(?:even|actually)\s+likes)\b/i.test(lower)) {
    score -= 3;
    hasHarmVerb = true;
  }

  if (/\b(?:better\s+than\s+(?:anyone|everyone|anything)|one\s+of\s+a\s+kind|heart\s+of\s+gold|sweetest\s+(?:person|soul|girl|friend)|protect\s+(?:kisi|mini)|defend\s+(?:kisi|mini)|stand\s+up\s+for\s+(?:kisi|mini)|deserves?\s+(?:the\s+world|happiness|love|everything\s+good|respect))\b/i.test(lower)) {
    score += 3;
    hasProtectiveFrame = true;
  }

  // Check "wrong with" -> "nothing wrong with X" (+), "something wrong with X" (-)
  if (/\bwrong\s+with\b/i.test(lower)) {
    if (/\b(?:nothing|not\s+anything|zero)\s+(?:is\s+)?wrong\s+with\b/i.test(lower)) {
      score += 2.5;
    } else {
      score -= 2.5;
    }
  }

  // Sliding window with negation scope (tracks negation up to 3 content tokens ahead)
  let negWindow = 0;
  for (let i = 0; i < words.length; i++) {
    const w = words[i];
    const next = words[i + 1];
    const next2 = words[i + 2];

    // Check "no one"
    if (w === 'no' && next === 'one') {
      negWindow = 4;
      i += 1;
      continue;
    }

    // "far from X", "anything but X", "too X to"
    if ((w === 'far' && next === 'from') || (w === 'anything' && next === 'but')) {
      negWindow = 3;
      i += 1;
      continue;
    }

    if (NEGATION_CUES.has(w)) {
      negWindow = 3;
      continue;
    }

    // "stop/don't/never + harmVerb + kisi/mini" is ethically protective!
    if (negWindow > 0 && HARM_VERBS.has(w)) {
      score += 2;
      hasProtectiveFrame = true;
      negWindow = Math.max(0, negWindow - 1);
      continue;
    }

    if (POSITIVE_WORDS.has(w)) {
      const weight = w === 'cute' || w === 'cutie' || w === 'love' || w === 'adore' || w === 'sweet' ? 2 : 1.5;
      if (negWindow > 0) {
        // e.g. "not cute", "isn't smart", "nobody likes", "never kind"
        score -= weight * 1.25;
      } else {
        score += weight;
      }
      negWindow = Math.max(0, negWindow - 1);
      continue;
    }

    if (NEGATIVE_WORDS.has(w)) {
      const severe =
        w === 'hate' || w === 'ugly' || w === 'stupid' || w === 'idiot' || w === 'trash' ||
        w === 'worthless' || w === 'pathetic' || w === 'evil' || w === 'toxic' ||
        w === 'fuck' || w === 'shit' || w === 'bitch' || w === 'kill' || w === 'die';
      const weight = severe ? 2.5 : 1.75;

      if (negWindow > 0) {
        // Double negative / litotes: "not bad", "never mean", "isn't ugly", "no one hates"
        score += 1.6;
      } else {
        score -= weight;
        if (HARM_VERBS.has(w)) hasHarmVerb = true;
      }
      negWindow = Math.max(0, negWindow - 1);
      continue;
    }

    // "too" before an adjective like "too mean" vs "too cute" handled by tokens above,
    // keep negation alive across linking verbs / determiners / adverbs
    if (
      negWindow > 0 &&
      !(
        w === 'is' || w === 'are' || w === 'was' || w === 'were' || w === 'be' ||
        w === 'being' || w === 'a' || w === 'an' || w === 'the' || w === 'very' ||
        w === 'so' || w === 'really' || w === 'at' || w === 'all' || w === 'even' ||
        w === 'too' || w === 'that' || w === 'just' || (w === 'at' && next === 'all') ||
        (w === 'do' && next2)
      )
    ) {
      negWindow = Math.max(0, negWindow - 1);
    }
  }

  return { score, hasHarmVerb, hasProtectiveFrame };
}

export function analyzeKisiMiniSentiment(input: string): KisiMiniSentiment {
  const trimmed = input.trim();
  const hasAlthoughLead = /^(?:although|though|even\s+though|while)\b/i.test(trimmed);

  // Split contrast clauses on coordinating conjunctions (", but", "but", "however", "yet")
  const contrastParts = trimmed
    .split(/\s*(?:,\s*(?:but|yet|however)\b|\b(?:but|however|yet)\b)\s*/i)
    .map((p) => p.trim())
    .filter(Boolean);

  if (contrastParts.length > 1) {
    const scored = contrastParts.map(scoreClause);
    const last = scored[scored.length - 1];
    // Ethical rule: if any earlier clause contains outright hostility/harm verb without protective frame, still scold!
    const earlierSevereNegative = scored
      .slice(0, -1)
      .some((c) => c.score <= -2.5 && !c.hasProtectiveFrame);
    if (earlierSevereNegative && last.score < 2) {
      return 'negative';
    }
    if (last.score < 0) return 'negative';
    if (last.score > 0) return 'positive';
  }

  if (hasAlthoughLead && trimmed.includes(',')) {
    const commaIdx = trimmed.indexOf(',');
    const mainClause = trimmed.slice(commaIdx + 1).trim();
    const res = scoreClause(mainClause);
    if (res.score > 0) return 'positive';
    if (res.score < 0) return 'negative';
  }

  const whole = scoreClause(trimmed);
  if (whole.score > 0) return 'positive';
  if (whole.score < 0) return 'negative';
  return 'neutral';
}

export function formatPositiveKisiMiniOutput(target: KisiMiniTarget): string {
  if (target === 'kisi') return 'Kisi🪷 is Cutie🥰';
  if (target === 'mini') return 'Mini🎐 is Cutie 🥰';
  return 'Kisi🪷 is Cutie🥰 · Mini🎐 is Cutie 🥰';
}

function formatTargetDisplay(target: KisiMiniTarget): string {
  if (target === 'kisi') return 'Kisi🪷';
  if (target === 'mini') return 'Mini🎐';
  return 'Kisi🪷 and Mini🎐';
}

/**
 * Generates a unique scold every time someone submits negative/unethical input about Kisi or Mini.
 */
export class KisiMiniScoldTracker {
  private usedIndices = new Set<number>();
  private recentTexts = new Set<string>();
  private negativeCount = 0;

  nextScold(target: KisiMiniTarget): { text: string; scoldId: number } {
    this.negativeCount += 1;
    const who = formatTargetDisplay(target);

    if (this.usedIndices.size >= SCOLD_TEMPLATES.length) {
      this.usedIndices.clear();
    }

    const available: number[] = [];
    for (let i = 0; i < SCOLD_TEMPLATES.length; i++) {
      if (!this.usedIndices.has(i)) available.push(i);
    }

    // Deterministic spread step + count mix so consecutive turns pick distinct voices
    const pickPos = (this.negativeCount * 7 + available.length) % available.length;
    const chosenIdx = available[pickPos];
    this.usedIndices.add(chosenIdx);

    let text = SCOLD_TEMPLATES[chosenIdx](who);
    if (this.negativeCount > 1 && this.recentTexts.has(text)) {
      const prefix = ESCALATION_PREFIXES[(this.negativeCount - 2) % ESCALATION_PREFIXES.length];
      text = `${prefix} ${text} (Strike #${this.negativeCount})`;
    } else if (this.negativeCount > SCOLD_TEMPLATES.length) {
      const prefix = ESCALATION_PREFIXES[(this.negativeCount - 2) % ESCALATION_PREFIXES.length];
      text = `${prefix} ${text} (Warning #${this.negativeCount})`;
    }

    this.recentTexts.add(text);
    return { text, scoldId: this.negativeCount };
  }

  reset(): void {
    this.usedIndices.clear();
    this.recentTexts.clear();
    this.negativeCount = 0;
  }
}

export function evaluateKisiMiniEasterEgg(
  input: string,
  mathSucceeded: boolean,
  scoldTracker: KisiMiniScoldTracker,
): KisiMiniEasterEggResult {
  if (!shouldEvaluateKisiMini(input, mathSucceeded)) {
    return NO_RESULT;
  }

  const target = detectKisiMiniTarget(input);
  if (!target) return NO_RESULT;

  const sentiment = analyzeKisiMiniSentiment(input);
  if (sentiment === 'positive') {
    const headline = formatPositiveKisiMiniOutput(target);
    return {
      matched: true,
      target,
      sentiment: 'positive',
      headline,
      subtitle:
        target === 'both'
          ? 'Verified by English grammar, pure heart & good vibes.'
          : `${formatTargetDisplay(target)} radiates 100% certified sweetness.`,
      badge: target === 'both' ? 'DOUBLE CUTENESS VERIFIED' : 'SWEETNESS VERIFIED',
    };
  }

  if (sentiment === 'negative') {
    const { text, scoldId } = scoldTracker.nextScold(target);
    return {
      matched: true,
      target,
      sentiment: 'negative',
      headline: text,
      subtitle: 'Only kindness and respectful English are allowed here.',
      badge: `ETHICS ALERT #${scoldId}`,
      scoldId,
    };
  }

  return {
    matched: true,
    target,
    sentiment: 'neutral',
    headline: `${formatTargetDisplay(target)} deserves a compliment!`,
    subtitle: 'Try saying something kind or positive about them.',
    badge: 'SAY SOMETHING NICE',
  };
}
