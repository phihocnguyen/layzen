import { useEffect, useState } from 'react';

import { speak, watchVoice } from '../ui/speech';
import { SECONDARY } from '../ui/styles';

export function SpeakButton({ word }: { word: string }) {
  const [available, setAvailable] = useState(false);
  useEffect(() => watchVoice(setAvailable), []);
  if (!available) return null;
  return (
    <button
      type="button"
      className={`${SECONDARY} px-2 py-0.5 text-sm`}
      aria-label={`Đọc từ ${word}`}
      onClick={() => {
        speak(word);
      }}
    >
      🔊
    </button>
  );
}
