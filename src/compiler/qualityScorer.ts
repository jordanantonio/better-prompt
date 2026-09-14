export interface QualityScore {
  specificity: number;
  testability: number;
  scopeClarity: number;
  edgeCaseCoverage: number;
  /** mean of the four, 0–100 */
  overall: number;
  tokens: number;
}

/**
 * Rough token estimate (~4 chars per token for English, code-ish text a bit denser).
 * shortcut: heuristic, swap for a real tokenizer if exact counts matter.
 */
export function estimateTokens(text: string): number {
  if (!text.trim()) return 0;
  const words = text.trim().split(/\s+/).length;
  const symbols = (text.match(/[{}()<>[\];:=`#*_\-/\\|]/g) ?? []).length;
  return Math.max(1, Math.round(Math.max(text.length / 4, words * 1.3) + symbols * 0.3));
}

const clamp = (n: number) => Math.max(0, Math.min(100, Math.round(n)));
const count = (text: string, re: RegExp) => (text.match(re) ?? []).length;

const VAGUE = /\b(?:fast|quick|simple|nice|clean|better|good|some|stuff|things?|etc|maybe|probably|somehow|whatever|kinda|robust|modern)\b/gi;
const CONCRETE = /\b\d+(?:\.\d+)?\s*(?:ms|s|seconds?|minutes?|mb|kb|gb|%|px|req\/s|users?|items?|rows?)?\b|`[^`]+`|\b[a-z]+[A-Z]\w*\b|\b\w+\.(?:tsx?|jsx?|json|css|py|go|rs)\b|\b(?:must|exactly|only|never|always)\b/g;
const TESTABLE = /\b(?:tests?|verify|verification|assert|expect|acceptance|done when|passes|fails before|regression|e2e|unit|integration|checklist)\b|- \[ \]/gi;
const SCOPE = /\b(?:non-?goals?|out of scope|do not|don'?t|won'?t|only|skip|limit(?:ed)? to|constraints?)\b/gi;
const EDGES = /\b(?:edge cases?|empty|invalid|error|fail(?:s|ure)?|offline|time ?outs?|concurren\w*|duplicates?|race|retr(?:y|ies)|null|missing|large|zero|permission|unauthori[sz]ed|rate.?limit)\b/gi;

/** Score a prompt on how well an agent could execute it without guessing. */
export function scorePrompt(text: string): QualityScore {
  const words = Math.max(1, text.trim().split(/\s+/).filter(Boolean).length);
  const per100 = (n: number) => (n / words) * 100;
  const hasHeadings = /^#{1,3} |<\w+>/m.test(text) ? 1 : 0;

  const specificity = clamp(per100(count(text, CONCRETE)) * 6 - per100(count(text, VAGUE)) * 8 + hasHeadings * 15 + 10);
  const testability = clamp(count(text, TESTABLE) * 14 + (/verification|acceptance/i.test(text) ? 20 : 0));
  const scopeClarity = clamp(count(text, SCOPE) * 12 + (/non-?goals|out of scope|<non_goals>/i.test(text) ? 30 : 0) + hasHeadings * 10);
  const edgeCaseCoverage = clamp(count(text, EDGES) * 12 + (/edge cases|<edge_cases>/i.test(text) ? 20 : 0));
  const overall = clamp((specificity + testability + scopeClarity + edgeCaseCoverage) / 4);
  return text.trim()
    ? { specificity, testability, scopeClarity, edgeCaseCoverage, overall, tokens: estimateTokens(text) }
    : { specificity: 0, testability: 0, scopeClarity: 0, edgeCaseCoverage: 0, overall: 0, tokens: 0 };
}

export interface QualityDelta {
  before: QualityScore;
  after: QualityScore;
  /** overall points gained */
  delta: number;
}

export function compareQuality(raw: string, compiled: string): QualityDelta {
  const before = scorePrompt(raw);
  const after = scorePrompt(compiled);
  return { before, after, delta: after.overall - before.overall };
}
