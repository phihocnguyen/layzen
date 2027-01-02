// Says a word aloud with a voice installed on the computer. Online voices, which
// would send the word to a server, are never used.

export function englishVoice(): SpeechSynthesisVoice | null {
  const voices = typeof speechSynthesis === 'undefined' ? [] : speechSynthesis.getVoices();
  const local = voices.filter((voice) => voice.localService && /^en[-_]/i.test(voice.lang));
  return local.find((voice) => /^en[-_]US/i.test(voice.lang)) ?? local[0] ?? null;
}

/** Calls `changed` now, and again when Chrome has finished listing its voices. */
export function watchVoice(changed: (available: boolean) => void): () => void {
  const look = () => {
    changed(englishVoice() !== null);
  };
  look();
  if (typeof speechSynthesis === 'undefined') return () => undefined;
  speechSynthesis.addEventListener('voiceschanged', look);
  return () => {
    speechSynthesis.removeEventListener('voiceschanged', look);
  };
}

// Only speech started here is stopped, never the page's own.
let speaking = false;

export function stopSpeaking(): void {
  if (speaking) speechSynthesis.cancel();
  speaking = false;
}

export function speak(word: string): void {
  const voice = englishVoice();
  if (!voice) return;
  stopSpeaking();
  const utterance = new SpeechSynthesisUtterance(word);
  utterance.voice = voice;
  utterance.lang = voice.lang;
  speaking = true;
  speechSynthesis.speak(utterance);
}
