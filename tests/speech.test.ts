// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';

import { createCard } from '../src/caption/card';
import { englishVoice, speak, stopSpeaking } from '../src/ui/speech';

const voice = (lang: string, localService = true) => ({ lang, localService }) as SpeechSynthesisVoice;

function stubVoices(voices: SpeechSynthesisVoice[]) {
  const synthesis = {
    getVoices: () => voices,
    speak: vi.fn(),
    cancel: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  };
  vi.stubGlobal('speechSynthesis', synthesis);
  vi.stubGlobal('SpeechSynthesisUtterance', function (this: { text: string }, text: string) {
    this.text = text;
  });
  return synthesis;
}

const speaker = () =>
  createCard('read', () => Promise.resolve({ kind: 'none' }), () => undefined).querySelector<HTMLButtonElement>(
    '[aria-label="Đọc từ read"]',
  );

afterEach(() => {
  stopSpeaking();
  vi.unstubAllGlobals();
});

describe('saying a word', () => {
  it('uses an installed English voice, American first, never an online one', () => {
    const american = voice('en-US');
    stubVoices([voice('en-US', false), voice('vi-VN'), voice('en-GB'), american]);
    expect(englishVoice()).toBe(american);
  });

  it('starts again rather than talking over itself', () => {
    const synthesis = stubVoices([voice('en-GB')]);
    speak('one');
    expect(synthesis.cancel).not.toHaveBeenCalled();
    speak('two');
    expect(synthesis.cancel).toHaveBeenCalledOnce();
    expect(synthesis.speak).toHaveBeenCalledTimes(2);
  });

  it('has a button on the card only where there is a voice', () => {
    const synthesis = stubVoices([voice('en-US')]);
    const button = speaker();
    expect(button?.hidden).toBe(false);
    button?.click();
    expect(synthesis.speak).toHaveBeenCalledOnce();

    stubVoices([voice('en-US', false)]);
    expect(speaker()?.hidden).toBe(true);
  });
});
