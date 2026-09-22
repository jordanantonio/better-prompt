import { highlight } from './highlight';

describe('highlight', () => {
  it('round-trips the source text exactly', () => {
    const src = '# T\n\n<task intent="x">\n- a `b` **c**\n1. one\n- [ ] todo\n</task>';
    expect(highlight(src).map((t) => t.text).join('')).toBe(src);
  });

  it('classifies tokens', () => {
    const types = (s: string) => highlight(s).map((t) => t.type);
    expect(types('## Goal')).toEqual(['heading']);
    expect(types('<context>')).toEqual(['tag']);
    expect(types('<task intent="feature">')).toEqual(['tag']);
    expect(types('- item')).toEqual(['bullet', 'text']);
    expect(types('2. step')).toEqual(['number', 'text']);
    expect(types('- [ ] check')).toEqual(['checkbox', 'text']);
    expect(types('use `fn()` and **bold**')).toEqual(['text', 'code', 'text', 'bold']);
  });

  it('does not treat escaped entities or comparisons as tags', () => {
    expect(highlight('x &lt;a&gt; and 1 < 2 > 0').every((t) => t.type === 'text')).toBe(true);
  });

  it('merges adjacent text tokens', () => {
    expect(highlight('a\nb')).toEqual([{ type: 'text', text: 'a\nb' }]);
  });
});
