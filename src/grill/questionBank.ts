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

const REFACTOR: Question[] = [
  {
    id: 'refactor.motivation',
    facet: 'goal',
    text: 'What pain is this refactor removing?',
    why: 'The motivation decides where to stop.',
    options: ['Hard to change / add features', 'Duplicated logic in several places', 'Hard to test', 'Performance'],
    recommended: 0,
  },
  {
    id: 'refactor.boundary',
    facet: 'constraints',
    text: 'Must the public interface stay identical?',
    options: ['Yes, behavior-preserving only, callers untouched', 'Internal API can change, update all callers', 'Breaking change is fine with a migration note'],
    recommended: 0,
  },
  {
    id: 'refactor.safety',
    facet: 'acceptance',
    text: 'What safety net exists before we move code?',
    options: ['Existing tests cover it, keep them green', 'Write characterization tests first', 'No tests, verify manually'],
    recommended: 1,
  },
  {
    id: 'refactor.data',
    facet: 'dataModel',
    text: 'Does the refactor touch persisted data or types shared across modules?',
    options: ['No, logic only', 'Shared types change, update consumers', 'Stored data shape changes, needs a migration'],
    recommended: 0,
  },
  {
    id: 'refactor.edges',
    facet: 'edgeCases',
    text: 'Which subtle behaviors must survive the move?',
    options: ['Error handling and messages', 'Ordering / timing side effects', 'Caching behavior', 'None known'],
    recommended: 0,
  },
  {
    id: 'refactor.scope',
    facet: 'nonGoals',
    text: 'What should the refactor NOT touch?',
    options: ['No behavior changes or new features', 'Leave styling/formatting alone', 'Do not rename public exports'],
    recommended: 0,
  },
  {
    id: 'refactor.steps',
    facet: 'constraints',
    text: 'One big change or a sequence of small commits?',
    options: ['Small, individually green commits', 'Single focused PR'],
    recommended: 0,
  },
];

const ARCHITECTURE: Question[] = [
  {
    id: 'arch.problem',
    facet: 'goal',
    text: 'What problem must this architecture solve that the current one cannot?',
    options: ['Scale (traffic or data volume)', 'Reliability / fault isolation', 'Team independence / deploy speed', 'New capability (realtime, offline, AI)'],
    recommended: 0,
  },
  {
    id: 'arch.load',
    facet: 'constraints',
    text: 'What load and latency targets should it meet?',
    why: '"Scalable" means nothing without numbers.',
    options: ['~100 req/s, p95 < 300ms', '~1k req/s, p95 < 200ms', '10k+ req/s, p95 < 100ms', 'Batch workload, throughput over latency'],
    recommended: 0,
  },
  {
    id: 'arch.data',
    facet: 'dataModel',
    text: 'What is the source of truth for the core data, and how consistent must reads be?',
    options: ['Single relational DB, strong consistency', 'DB + cache, eventual consistency OK', 'Event log as source of truth', 'Per-service databases'],
    recommended: 0,
  },
  {
    id: 'arch.stack',
    facet: 'stack',
    text: 'Any stack choices already fixed?',
    options: ['Keep the existing stack', 'Managed cloud services preferred', 'Self-hosted / open source only'],
    recommended: 0,
  },
  {
    id: 'arch.failure',
    facet: 'edgeCases',
    text: 'How should the system behave when a dependency is down?',
    options: ['Degrade gracefully with cached data', 'Queue work and retry with backoff', 'Fail fast with a clear error'],
    recommended: 1,
  },
  {
    id: 'arch.users',
    facet: 'users',
    text: 'Who are the clients of this system?',
    options: ['Our web/mobile apps', 'Third-party developers via public API', 'Internal services only'],
    recommended: 0,
  },
  {
    id: 'arch.nongoals',
    facet: 'nonGoals',
    text: 'What are we deliberately not designing for yet?',
    options: ['Multi-region', 'Multi-tenancy isolation', 'Zero-downtime migrations', 'Nothing, design for all of it'],
    recommended: 0,
  },
  {
    id: 'arch.deliverable',
    facet: 'acceptance',
    text: 'What should the agent deliver?',
    options: ['Design doc with diagram and trade-offs', 'Skeleton implementation with interfaces', 'ADR comparing two options'],
    recommended: 0,
  },
];

const UI_COMPONENT: Question[] = [
  {
    id: 'ui.purpose',
    facet: 'goal',
    text: 'What job does this component do for the user?',
    options: ['Collect input', 'Display data', 'Navigate', 'Give feedback (toast, progress, empty state)'],
    recommended: 0,
  },
  {
    id: 'ui.api',
    facet: 'dataModel',
    text: 'Controlled or uncontrolled, and what props does it take?',
    why: 'The props contract is the data model of a component.',
    options: ['Controlled: value + onChange', 'Uncontrolled with defaultValue', 'Both, like native inputs'],
    recommended: 0,
  },
  {
    id: 'ui.states',
    facet: 'edgeCases',
    text: 'Which states must it render?',
    options: ['Loading, empty, error and populated', 'Disabled and read-only', 'Overflowing / very long content', 'All of the above'],
    recommended: 3,
  },
  {
    id: 'ui.a11y',
    facet: 'constraints',
    text: 'What accessibility bar must it meet?',
    options: ['Full keyboard support + ARIA per WAI pattern', 'Use native elements, no custom ARIA', 'Screen-reader tested'],
    recommended: 0,
  },
  {
    id: 'ui.responsive',
    facet: 'constraints',
    text: 'How should it behave on small screens?',
    options: ['Same component, fluid layout', 'Switches to a sheet/drawer on mobile', 'Desktop only'],
    recommended: 0,
  },
  {
    id: 'ui.styling',
    facet: 'stack',
    text: 'How is it styled?',
    options: ['Tailwind utility classes', 'Existing design-system tokens/components', 'CSS modules'],
    recommended: 1,
  },
  {
    id: 'ui.users',
    facet: 'users',
    text: 'Where will it be used?',
    options: ['One screen only', 'Reusable across the app', 'Published in a shared component library'],
    recommended: 1,
  },
  {
    id: 'ui.nongoals',
    facet: 'nonGoals',
    text: 'What should it not do?',
    options: ['No data fetching inside the component', 'No animation for v1', 'No theming options beyond light/dark'],
    recommended: 0,
  },
  {
    id: 'ui.verify',
    facet: 'acceptance',
    text: 'How do we verify it?',
    options: ['Component tests for each state + keyboard interactions', 'Storybook stories for each state', 'Visual check in the app'],
    recommended: 0,
  },
];

export const QUESTION_BANK: Record<Intent, Question[]> = {
  feature: FEATURE,
  bugfix: BUGFIX,
  refactor: REFACTOR,
  architecture: ARCHITECTURE,
  'ui-component': UI_COMPONENT,
};
