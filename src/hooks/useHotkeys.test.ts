// @vitest-environment jsdom
import { isEditableTarget, matchHotkey } from './useHotkeys';

const ev = (over: Partial<Parameters<typeof matchHotkey>[0]>) => ({
  type: 'keydown',
  key: ' ',
  code: 'Space',
  metaKey: false,
  ctrlKey: false,
  shiftKey: false,
  repeat: false,
  target: document.body,
  ...over,
});

describe('matchHotkey', () => {
  it('maps space hold to push-to-talk', () => {
    expect(matchHotkey(ev({}))).toBe('ptt-down');
    expect(matchHotkey(ev({ type: 'keyup' }))).toBe('ptt-up');
    expect(matchHotkey(ev({ repeat: true }))).toBeNull();
  });

  it('maps cmd/ctrl+shift+m to toggle', () => {
    expect(matchHotkey(ev({ key: 'M', code: 'KeyM', metaKey: true, shiftKey: true }))).toBe('toggle-mic');
    expect(matchHotkey(ev({ key: 'm', code: 'KeyM', ctrlKey: true, shiftKey: true }))).toBe('toggle-mic');
    expect(matchHotkey(ev({ key: 'm', code: 'KeyM', metaKey: true }))).toBeNull();
  });

  it('never steals space from text fields or buttons', () => {
    expect(matchHotkey(ev({ target: document.createElement('textarea') }))).toBeNull();
    expect(matchHotkey(ev({ target: document.createElement('input') }))).toBeNull();
    expect(matchHotkey(ev({ target: document.createElement('button') }))).toBeNull();
  });

  it('still toggles from inside a text field', () => {
    expect(matchHotkey(ev({ key: 'm', code: 'KeyM', metaKey: true, shiftKey: true, target: document.createElement('textarea') }))).toBe('toggle-mic');
  });
});

describe('isEditableTarget', () => {
  it('detects contenteditable and role=textbox', () => {
    const div = document.createElement('div');
    div.setAttribute('role', 'textbox');
    expect(isEditableTarget(div)).toBe(true);
    expect(isEditableTarget(null)).toBe(false);
    expect(isEditableTarget(document.createElement('div'))).toBe(false);
  });
});
