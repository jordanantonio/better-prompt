import { useEffect, useRef } from 'react';

export type HotkeyAction = 'ptt-down' | 'ptt-up' | 'toggle-mic' | null;

interface KeyLike {
  type: string;
  key: string;
  code: string;
  metaKey: boolean;
  ctrlKey: boolean;
  shiftKey: boolean;
  repeat: boolean;
  target: EventTarget | null;
}

export function isEditableTarget(t: EventTarget | null): boolean {
  const el = t as HTMLElement | null;
  if (!el || typeof el.tagName !== 'string') return false;
  return el.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(el.tagName) || el.getAttribute?.('role') === 'textbox';
}

/** Map a key event to a mic action: hold Space to talk, Cmd/Ctrl+Shift+M to toggle. */
export function matchHotkey(e: KeyLike): HotkeyAction {
  if (e.type === 'keydown' && (e.metaKey || e.ctrlKey) && e.shiftKey && e.key.toLowerCase() === 'm') {
    return e.repeat ? null : 'toggle-mic';
  }
  if (e.code !== 'Space' || e.metaKey || e.ctrlKey || isEditableTarget(e.target)) return null;
  // Buttons activate on Space; leave them alone so keyboard users can still press them.
  if ((e.target as HTMLElement | null)?.tagName === 'BUTTON') return null;
  if (e.type === 'keydown') return e.repeat ? null : 'ptt-down';
  if (e.type === 'keyup') return 'ptt-up';
  return null;
}

export function useHotkeys(handlers: { onPushStart: () => void; onPushEnd: () => void; onToggle: () => void }): void {
  const ref = useRef(handlers);
  ref.current = handlers;
  useEffect(() => {
    let holding = false;
    const listener = (e: KeyboardEvent) => {
      const action = matchHotkey(e);
      if (!action) {
        // Swallow auto-repeat Space while holding so the page does not scroll.
        if (holding && e.code === 'Space' && e.type === 'keydown') e.preventDefault();
        return;
      }
      e.preventDefault();
      if (action === 'toggle-mic') ref.current.onToggle();
      else if (action === 'ptt-down') {
        holding = true;
        ref.current.onPushStart();
      } else if (holding) {
        holding = false;
        ref.current.onPushEnd();
      }
    };
    window.addEventListener('keydown', listener);
    window.addEventListener('keyup', listener);
    return () => {
      window.removeEventListener('keydown', listener);
      window.removeEventListener('keyup', listener);
    };
  }, []);
}
