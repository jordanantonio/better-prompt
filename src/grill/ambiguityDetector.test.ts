import { FACET_KEYS } from '../types';
import { analyze, detectIntent, extractFacets, FACET_WEIGHTS, findAmbiguities, scoreCompleteness } from './ambiguityDetector';

describe('detectIntent', () => {
  it.each([
    ['The checkout page crashes with a 500 error when the cart is empty', 'bugfix'],
    ['Refactor the auth module and extract the token logic, too much tech debt', 'refactor'],
    ['Design the architecture for an event-driven system with queues that can scale', 'architecture'],
    ['I need a dropdown component that is accessible and responsive', 'ui-component'],
    ['Add a feature so users can export their data', 'feature'],
    ['hello there', 'feature'],
  ])('%s -> %s', (text, intent) => {
    expect(detectIntent(text)).toBe(intent);
  });
});

describe('extractFacets', () => {
  const dump =
    "I want to build a todo app in React and Postgres for our sales team. It must load in under 200ms. What if the user is offline? We don't need mobile. Done when tests pass.";

  it('buckets sentences into facets', () => {
    const f = extractFacets(dump);
    expect(f.goal[0]).toMatch(/^I want to build/);
    expect(f.stack).toEqual(['React', 'Postgres']);
    expect(f.constraints).toEqual(['It must load in under 200ms.']);
    expect(f.edgeCases).toEqual(['What if the user is offline?']);
    expect(f.nonGoals).toEqual(["We don't need mobile."]);
    expect(f.acceptance).toEqual(['Done when tests pass.']);
    expect(f.dataModel).toEqual([]);
  });

  it('does not match "go" as the Go language unless capitalized', () => {
    expect(extractFacets('let us go build it').stack).toEqual([]);
    expect(extractFacets('write it in Go').stack).toEqual(['Go']);
  });

  it('falls back to the first sentence for the goal', () => {
    expect(extractFacets('Dark theme toggle. Persist it.').goal).toEqual(['Dark theme toggle.']);
  });
});

describe('completeness', () => {
  it('weights sum to 100 for every intent', () => {
    for (const w of Object.values(FACET_WEIGHTS)) {
      expect(FACET_KEYS.reduce((n, k) => n + w[k], 0)).toBe(100);
    }
  });

  it('scores an empty dump at 0 and a full one high', () => {
    expect(analyze('').completeness).toBe(0);
    const rich = analyze(
      'Build a sync feature in React with a Postgres table of records for admins. It must finish within 2s. What if the network fails? Out of scope: mobile. Done when tests pass.',
    );
    expect(rich.completeness).toBe(100);
    expect(rich.ambiguities).toEqual([]);
  });
});

describe('findAmbiguities', () => {
  it('lists missing facets by weight and flags vague words', () => {
    const raw = 'Make the dashboard fast and nice';
    const f = extractFacets(raw);
    const amb = findAmbiguities(raw, f, 'feature');
    expect(amb[0].facet).toBe('edgeCases');
    expect(amb.at(-1)?.reason).toContain('"fast", "nice"');
    expect(scoreCompleteness(f, 'feature')).toBe(20);
  });

  it('ignores zero-weight facets', () => {
    const amb = findAmbiguities('rename the util', extractFacets('rename the util'), 'refactor');
    expect(amb.find((a) => a.facet === 'users')).toBeUndefined();
  });
});
