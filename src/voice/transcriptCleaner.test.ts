import {
  applySpokenPunctuation,
  cleanTranscript,
  fixPunctuation,
  normalizeTechTerms,
  protectIdentifiers,
  removeFillers,
} from './transcriptCleaner';

describe('removeFillers', () => {
  it('drops um/uh and multi-word fillers', () => {
    expect(removeFillers('um so I want uh a login page you know')).toBe('so I want a login page');
  });

  it('keeps meaningful "like"', () => {
    expect(removeFillers("I'd like a dashboard that looks like Linear")).toBe(
      "I'd like a dashboard that looks like Linear",
    );
  });

  it('drops filler "like," and leading like', () => {
    expect(removeFillers('it should, like, cache results')).toBe('it should, cache results');
    expect(removeFillers('like we need auth')).toBe('we need auth');
  });

  it('collapses stutters', () => {
    expect(removeFillers('the the user user clicks')).toBe('the user clicks');
  });
});

describe('punctuation', () => {
  it('converts spoken punctuation', () => {
    expect(applySpokenPunctuation('first comma second question mark')).toBe('first, second?');
    expect(applySpokenPunctuation('one new line two')).toBe('one\ntwo');
  });

  it('capitalizes sentences and adds a final period', () => {
    expect(fixPunctuation('build it. then ship it')).toBe('Build it. Then ship it.');
    expect(fixPunctuation('i think so')).toBe('I think so.');
  });

  it('replaces a dangling comma with a period', () => {
    expect(fixPunctuation('ship it,')).toBe('Ship it.');
  });

  it('does not double terminal punctuation', () => {
    expect(fixPunctuation('really?')).toBe('Really?');
    expect(fixPunctuation('done..')).toBe('Done.');
  });
});

describe('tech terms and identifiers', () => {
  it('normalizes spoken tech names', () => {
    expect(normalizeTechTerms('a type script react app with post gres and jason api')).toBe(
      'a TypeScript React app with Postgres and JSON API',
    );
  });

  it('protects identifiers from cleanup', () => {
    const { text, restore } = protectIdentifiers('rename useAuthStore in src/store/auth.ts and max_retries');
    expect(text).not.toContain('useAuthStore');
    expect(restore(text)).toBe('rename useAuthStore in src/store/auth.ts and max_retries');
  });
});

describe('cleanTranscript', () => {
  it('runs the full pipeline and keeps code identifiers verbatim', () => {
    expect(cleanTranscript('um so like the useSession hook uh breaks in type script comma you know')).toBe(
      'So the useSession hook breaks in TypeScript.',
    );
    expect(cleanTranscript('uh fix getUserById in api.ts')).toBe('Fix getUserById in api.ts.');
  });

  it('returns empty string for pure filler', () => {
    expect(cleanTranscript('um uh you know')).toBe('');
  });
});
