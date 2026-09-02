import type { Intent } from '../types';

const INTENT_CUES: Record<Intent, RegExp[]> = {
  bugfix: [
    /\bbugs?\b/, /\bbroken\b/, /\bcrash(?:es|ing)?\b/, /\bfix(?:es|ing)?\b/, /\bfail(?:s|ing|ure)?\b/,
    /\berrors?\b/, /\bregression\b/, /\bexception\b/, /\bdoesn'?t work\b/, /\bnot working\b/, /\b[45]\d\d\b/,
  ],
  refactor: [
    /\brefactor/, /\bclean ?up\b/, /\brestructur/, /\bextract\b/, /\brename\b/, /\bmigrat/,
    /\btech(?:nical)? debt\b/, /\bsimplif/, /\bdecouple\b/, /\bsplit (?:up|out)\b/,
  ],
  architecture: [
    /\barchitect/, /\bsystem design\b/, /\bscal(?:e|able|ing)\b/, /\bmicroservices?\b/, /\bqueues?\b/,
    /\binfrastructure\b/, /\bevent[- ]driven\b/, /\bdistributed\b/, /\bservices? (?:layer|boundary|boundaries)\b/, /\bdesign the\b/,
  ],
  'ui-component': [
    /\bcomponents?\b/, /\bbutton\b/, /\bmodal\b/, /\bdropdown\b/, /\bdialog\b/, /\bsidebar\b/, /\blayout\b/,
    /\bresponsive\b/, /\baccessib/, /\bdark mode\b/, /\banimation\b/, /\btooltip\b/,
  ],
  feature: [/\badd\b/, /\bbuild\b/, /\bimplement\b/, /\bfeature\b/, /\bsupport\b/, /\ballow users?\b/, /\bnew\b/],
};

/** Classify a brain-dump into the intent whose cues fire most; ties go to the more specific intent. */
export function detectIntent(raw: string): Intent {
  const text = raw.toLowerCase();
  let best: Intent = 'feature';
  let bestScore = 0;
  for (const intent of ['bugfix', 'refactor', 'architecture', 'ui-component', 'feature'] as Intent[]) {
    const score = INTENT_CUES[intent].filter((re) => re.test(text)).length;
    if (score > bestScore) {
      best = intent;
      bestScore = score;
    }
  }
  return best;
}
