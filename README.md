# Better Prompt

**A voice dictation layer for prompting that grills you before your AI coding agent has to guess.**

You talk. Better Prompt listens, then interviews you — one sharp question at a time — about the
branches you skipped: data shapes, failure modes, permissions, limits, non-goals and how to prove
it works. Then it compiles everything into a structured engineering prompt you can paste straight
into Claude Code, Codex or Cursor.

Inspired by Matt Pocock's `grill-me` workflow: instead of dumping a rambling voice note into an agent
and hoping, you walk down the decision tree together until there are no open questions.

```
 🎙  voice brain-dump  ──▶  🔥 grill-me interview  ──▶  📋 structured prompt
   "um so I want a CSV        "What happens when the       # Add a CSV export for invoices
    export for invoices"       network fails mid-export?"  ## Edge Cases …
                               ① retry  ② roll back  ③ …   ## Verification Plan …
```

## Features

- **Voice dictation** — continuous Web Speech API recognition with live interim text, pause/resume
  and a real-time waveform (Web Audio `AnalyserNode`). Optional **Whisper** transcription with your
  own OpenAI key for better accuracy on technical vocabulary.
- **Transcript cleanup** — strips fillers ("um", "uh", "you know", filler "like"), stutters and spoken
  punctuation, normalizes tech terms (*type script* → TypeScript, *post gres* → Postgres) and never
  touches code identifiers like `useAuthStore` or `src/api/client.ts`.
- **Voice commands** — "option two", "you decide", "skip", "scratch that", "finish spec".
- **Grill-me interview engine**
  - **Smart local mode** (no API key): deterministic question trees for *Feature*, *Bug fix*,
    *Refactor*, *Architecture* and *UI component* intents, ordered so the branches your dump left
    open come first, with follow-ups that only appear when the parent answer takes that branch.
  - **LLM mode** (BYOK Anthropic, OpenAI or OpenRouter): an engineered grill-me system prompt that
    asks exactly one high-leverage question per turn with a recommended answer.
  - Tracks decisions, skipped branches, answer confidence and a **readiness score** (0–100%).
- **Prompt compiler** — four output formats from the same spec:
  - **Engineering Spec** (Context, Goal, Requirements, Constraints, Edge Cases, Non-Goals,
    Acceptance Criteria, Open Questions, Verification Plan)
  - **Claude Code / Codex XML** (`<context>`, `<task>`, `<constraints>`, `<verification>`)
  - **Compact Action** prompt for quick tasks
  - **GitHub Issue / RFC** markdown with checklists
- **Quality meter** — before/after scores for Specificity, Testability, Scope Clarity and Edge-Case
  Coverage, plus a token estimate.
- **History & templates** — compiled prompts are saved in `localStorage`; start from built-in or
  your own templates.

## Quick start

```bash
git clone https://github.com/jordanantonio/better-prompt
cd better-prompt
npm install
npm run dev
```

Open the printed URL in Chrome, Edge or Safari (live dictation needs the Web Speech API; in other
browsers, type your dump or enable Whisper in Settings).

## Workflow

1. **Dictate** — hold <kbd>Space</kbd> (or press <kbd>⌘/Ctrl</kbd>+<kbd>Shift</kbd>+<kbd>M</kbd>) and
   ramble. The transcript is cleaned as it lands and shows how complete it already is.
2. **Grill me** — answer each question by clicking an option, typing, or speaking. "You decide"
   accepts the recommendation; "Skip" leaves the branch as an explicit open question for the agent.
3. **Ship** — pick a format, check the quality delta, copy or download the `.md`.

## Keyboard shortcuts

| Shortcut | Action |
| --- | --- |
| Hold <kbd>Space</kbd> | Push-to-talk (outside text fields) |
| <kbd>⌘/Ctrl</kbd>+<kbd>Shift</kbd>+<kbd>M</kbd> | Toggle continuous dictation (works everywhere) |
| <kbd>1</kbd>–<kbd>5</kbd> | Pick an option during the interview |
| <kbd>Enter</kbd> | Submit a typed answer |

## Voice commands

| Say | Does |
| --- | --- |
| "option two", "the first one", "go with option 3" | Pick an option |
| "you decide", "use the recommendation" | Accept the recommended answer |
| "skip", "next question" | Leave this branch open |
| "scratch that", "go back" | Undo the last answer |
| "finish spec", "that's it" | Compile now (from the dump screen: start the grill) |
| "pause" / "resume" | Pause or resume listening |

Commands only fire when they are the whole utterance, so "skip the cache for anonymous users" stays
dictation.

## Bring your own key (optional)

Everything works offline-first in **Smart local** mode. For adaptive questions, open **Settings**:

- **Grill mode:** *LLM-powered*
- **Provider:** Anthropic (default model `claude-opus-5-5`), OpenAI or OpenRouter — override the model
  if you like
- **API key:** stored only in your browser's `localStorage` and sent directly to that provider. Use a
  key with a spending limit.
- **Whisper:** tick *Use Whisper for dictation* and add an OpenAI key.

## Development

```bash
npm test            # Vitest unit + smoke tests
npm run typecheck   # tsc --noEmit
npm run build       # type-check and production build
```

```
src/
  voice/      dictation engine, audio meter, Whisper adapter, transcript cleaner, voice commands
  grill/      ambiguity detector, question bank, interview state machine, LLM grill
  compiler/   spec model, four prompt formats, quality scorer
  storage/    history, templates, settings (localStorage)
  components/ mic bar, waveform, transcript editor, interview panel, decision tree, preview
```

## License

[MIT](LICENSE)
