import type { Intent, Question } from '../types';

/**
 * Deterministic grill-me trees for the zero-API-key mode. Each question targets one
 * facet, proposes concrete options and marks a recommended default.
 */
const FEATURE: Question[] = [
  {
    id: 'feature.outcome',
    facet: 'goal',
    text: 'What is the single observable outcome when this feature works?',
    why: 'A crisp outcome keeps the agent from gold-plating.',
    options: ['A user can complete a new workflow end to end', 'An existing workflow gets faster or simpler', 'Data becomes visible that was hidden before'],
    recommended: 0,
  },
  {
    id: 'feature.users',
    facet: 'users',
    text: 'Who triggers this feature, and are there permission differences?',
    options: ['Any signed-in user, same permissions', 'Admins only', 'Anonymous visitors too', 'Different behavior per role'],
    recommended: 0,
  },
  {
    id: 'feature.roles',
    facet: 'users',
    dependsOn: 'feature.users',
    text: 'If roles differ, what should an unauthorized user see?',
    options: ['Hide the entry point entirely', 'Show it disabled with an explanation', 'Return 403 from the API only'],
    recommended: 0,
  },
  {
    id: 'feature.data',
    facet: 'dataModel',
    text: 'Where does the data for this feature live?',
    why: 'Storage decisions drive migrations, validation and tests.',
    options: ['New table/collection with a migration', 'New fields on an existing model', 'Client-side only (local state / localStorage)', 'Fetched from an external API'],
    recommended: 1,
  },
  {
    id: 'feature.validation',
    facet: 'edgeCases',
    text: 'How should invalid or empty input be handled?',
    options: ['Inline field errors, block submit', 'Accept and normalize silently', 'Server rejects with 422 and a message'],
    recommended: 0,
  },
  {
    id: 'feature.failure',
    facet: 'edgeCases',
    text: 'What happens when the network or backend call fails mid-action?',
    options: ['Show an error with retry, keep user input', 'Optimistic update then roll back', 'Queue and retry in the background'],
    recommended: 0,
  },
  {
    id: 'feature.concurrency',
    facet: 'edgeCases',
    text: 'Can two people (or two tabs) edit the same thing at once?',
    options: ['Last write wins', 'Detect conflicts and warn', 'Not possible in this feature'],
    recommended: 2,
  },
  {
    id: 'feature.constraints',
    facet: 'constraints',
    text: 'Any hard constraints the implementation must respect?',
    options: ['No new dependencies', 'Must stay backwards compatible with the current API', 'Performance budget (e.g. < 200ms p95)', 'None beyond existing conventions'],
    recommended: 3,
  },
  {
    id: 'feature.nongoals',
    facet: 'nonGoals',
    text: 'What is explicitly out of scope for this first version?',
    options: ['Mobile / responsive polish', 'Admin tooling and analytics', 'Internationalization', 'Nothing, ship it complete'],
    recommended: 1,
  },
  {
    id: 'feature.acceptance',
    facet: 'acceptance',
    text: 'How will we know it is done?',
    options: ['Unit tests for logic + one integration test for the happy path', 'Manual demo checklist', 'E2E test covering the full flow'],
    recommended: 0,
  },
];

const BUGFIX: Question[] = [
  {
    id: 'bug.repro',
    facet: 'goal',
    text: 'What are the exact steps to reproduce, and how often does it happen?',
    why: 'An agent that cannot reproduce the bug will guess at the fix.',
    options: ['Always, with clear steps', 'Intermittent / only under load', 'Only in production, cannot repro locally'],
    recommended: 0,
  },
  {
    id: 'bug.expected',
    facet: 'acceptance',
    text: 'What is the expected behavior versus what actually happens?',
    options: ['It should succeed but throws an error', 'It returns wrong data', 'It hangs or is too slow', 'UI shows the wrong state'],
    recommended: 0,
  },
  {
    id: 'bug.evidence',
    facet: 'edgeCases',
    text: 'What evidence do you have (stack trace, logs, failing input)?',
    options: ['Stack trace / error message', 'A specific failing input', 'Only user reports'],
    recommended: 0,
  },
  {
    id: 'bug.regression',
    facet: 'constraints',
    text: 'Is this a regression? If so, since when?',
    options: ['Yes, after a recent change (bisect it)', 'No, it has always been broken', 'Unknown'],
    recommended: 2,
  },
  {
    id: 'bug.blast',
    facet: 'users',
    text: 'Who is affected and how badly?',
    options: ['All users, blocking', 'A subset of users / one browser', 'Internal only, cosmetic'],
    recommended: 1,
  },
  {
    id: 'bug.data',
    facet: 'dataModel',
    text: 'Has bad data already been written that needs repair?',
    options: ['No, read path only', 'Yes, needs a backfill / migration', 'Unsure, investigate first'],
    recommended: 0,
  },
  {
    id: 'bug.scope',
    facet: 'nonGoals',
    text: 'Should the fix stay minimal, or is nearby cleanup welcome?',
    options: ['Minimal root-cause fix only', 'Fix plus refactor of the touched function', 'Fix plus hardening of similar call sites'],
    recommended: 0,
  },
  {
    id: 'bug.test',
    facet: 'acceptance',
    text: 'How do we prove it stays fixed?',
    options: ['Failing regression test first, then fix', 'Manual verification steps', 'Monitoring/alert after deploy'],
    recommended: 0,
  },
];

export const QUESTION_BANK: Record<Intent, Question[]> = {
  feature: FEATURE,
  bugfix: BUGFIX,
  refactor: FEATURE,
  architecture: FEATURE,
  'ui-component': FEATURE,
};
