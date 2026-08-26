import { parseVoiceCommand } from './voiceCommands';

describe('parseVoiceCommand', () => {
  it.each([
    ['next question', { type: 'next' }],
    ['Skip.', { type: 'skip' }],
    ['you decide', { type: 'delegate' }],
    ['option one', { type: 'choose', index: 0 }],
    ['option two please', { type: 'choose', index: 1 }],
    ['the third one', { type: 'choose', index: 2 }],
    ['go with option 4', { type: 'choose', index: 3 }],
    ['finish spec', { type: 'finish' }],
    ["okay that's it", { type: 'finish' }],
    ['scratch that', { type: 'undo' }],
    ['pause', { type: 'pause' }],
    ['resume', { type: 'resume' }],
  ])('%s', (utterance, expected) => {
    expect(parseVoiceCommand(utterance)).toEqual(expected);
  });

  it('ignores commands embedded in dictation', () => {
    expect(parseVoiceCommand('skip the cache for anonymous users')).toBeNull();
    expect(parseVoiceCommand('the next step is auth')).toBeNull();
  });

  it('rejects unknown option numbers', () => {
    expect(parseVoiceCommand('option banana')).toBeNull();
  });
});
