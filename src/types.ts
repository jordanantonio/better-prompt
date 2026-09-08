export type Intent = 'feature' | 'bugfix' | 'refactor' | 'architecture' | 'ui-component';

export type FacetKey =
  | 'goal'
  | 'users'
  | 'stack'
  | 'dataModel'
  | 'edgeCases'
  | 'constraints'
  | 'nonGoals'
  | 'acceptance';

export const FACET_LABELS: Record<FacetKey, string> = {
  goal: 'Goal',
  users: 'Target Users',
  stack: 'Tech Stack',
  dataModel: 'Data Model',
  edgeCases: 'Edge Cases',
  constraints: 'Constraints',
  nonGoals: 'Non-Goals',
  acceptance: 'Acceptance Criteria',
};

export const FACET_KEYS = Object.keys(FACET_LABELS) as FacetKey[];

export type Facets = Record<FacetKey, string[]>;

export interface Ambiguity {
  facet: FacetKey;
  reason: string;
}

export interface Analysis {
  intent: Intent;
  facets: Facets;
  /** 0–100 */
  completeness: number;
  ambiguities: Ambiguity[];
}

export interface Question {
  id: string;
  facet: FacetKey;
  text: string;
  why?: string;
  options: string[];
  /** index into options */
  recommended?: number;
  /** only ask if this question id was answered (not skipped) */
  dependsOn?: string;
  /** ...and only if that answer matches */
  dependsOnAnswer?: RegExp;
}

export type AnswerSource = 'option' | 'voice' | 'typed' | 'delegated' | 'skipped';

export interface Decision {
  questionId: string;
  facet: FacetKey;
  question: string;
  answer: string;
  source: AnswerSource;
  /** 0–1: how sure the user was (delegated answers are weaker than explicit ones) */
  confidence: number;
}

export type OutputFormat = 'spec' | 'xml' | 'compact' | 'issue';
