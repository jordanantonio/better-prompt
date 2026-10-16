// @vitest-environment jsdom
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import App from './App';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let root: Root;

const byText = (text: string) =>
  [...container.querySelectorAll('button')].find((b) => b.textContent?.trim().startsWith(text)) as HTMLButtonElement | undefined;

function typeInto(el: HTMLTextAreaElement, value: string) {
  const setter = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value')!.set!;
  setter.call(el, value);
  el.dispatchEvent(new Event('input', { bubbles: true }));
}

beforeEach(() => {
  localStorage.clear();
  HTMLCanvasElement.prototype.getContext = (() => null) as never;
  container = document.createElement('div');
  document.body.append(container);
  root = createRoot(container);
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
});

describe('App (local grill mode)', () => {
  it('goes from brain-dump to grilled, compiled prompt and saves history', async () => {
    act(() => root.render(<App />));
    const textarea = container.querySelector('textarea')!;
    act(() => typeInto(textarea, 'um so I want to add a CSV export for invoices in React'));
    expect(container.textContent).toContain('% complete');

    act(() => byText('Grill me')!.click());
    expect(container.textContent).toContain('Grill-me interview');
    expect(container.querySelector('[aria-label="Decision tree"]')).not.toBeNull();

    const firstQuestion = container.querySelector('#grill-heading')!.parentElement!.parentElement!.textContent;
    act(() => window.dispatchEvent(new KeyboardEvent('keydown', { key: '1' })));
    expect(container.querySelector('#grill-heading')!.parentElement!.parentElement!.textContent).not.toBe(firstQuestion);
    expect(container.textContent).toContain('1 / ');

    act(() => byText('You decide')!.click());
    act(() => byText('Skip')!.click());
    act(() => byText('Finish spec')!.click());

    const pre = container.querySelector('pre')!;
    expect(pre.textContent).toContain('# Add a CSV export for invoices in React');
    expect(pre.textContent).toContain('## Open Questions');
    expect(container.textContent).toContain('Prompt quality');

    act(() => (container.querySelector('[role="tab"]:nth-child(2)') as HTMLButtonElement).click());
    expect(container.querySelector('pre')!.textContent).toContain('<context>');

    const saved = JSON.parse(localStorage.getItem('better-prompt:history:v1')!);
    expect(saved).toHaveLength(1);
    expect(saved[0].format).toBe('xml');
  });

  it('saves the current dump as a custom template', () => {
    act(() => root.render(<App />));
    act(() => typeInto(container.querySelector('textarea')!, 'Fix the flaky login test'));
    vi.spyOn(window, 'prompt').mockReturnValue('Flaky test');
    act(() => byText('Save as template')!.click());
    expect(byText('Flaky test')).toBeDefined();
    expect(JSON.parse(localStorage.getItem('better-prompt:templates:v1')!)[0]).toMatchObject({ intent: 'bugfix', starter: 'Fix the flaky login test' });
  });

  it('fills the dump from a template', () => {
    act(() => root.render(<App />));
    act(() => byText('Bug report')!.click());
    expect(container.querySelector('textarea')!.value).toMatch(/^When I \[steps\]/);
  });
});
