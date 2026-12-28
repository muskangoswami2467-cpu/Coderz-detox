export type HeroVoiceLang = 'en' | 'hi';
export type HeroVoiceContext = 'welcome' | 'owner';

const audioUrlCache = new Map<string, string>();
let activeAudio: HTMLAudioElement | null = null;

function base64ToWavUrl(base64: string, mimeType = 'audio/wav'): string {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  const blob = new Blob([bytes], { type: mimeType });
  return URL.createObjectURL(blob);
}

export function stopHeroVoice() {
  if (activeAudio) {
    try {
      activeAudio.pause();
      activeAudio.currentTime = 0;
    } catch {
      // ignore
    }
    activeAudio = null;
  }
}

export async function playHeroVoice(options: {
  lang: HeroVoiceLang;
  context: HeroVoiceContext;
  onStart?: () => void;
  onEnd?: () => void;
  onError?: (msg: string) => void;
}): Promise<'playing' | 'blocked' | 'error'> {
  const { lang, context, onStart, onEnd, onError } = options;
  const cacheKey = `${context}:${lang}`;

  stopHeroVoice();

  try {
    let url = audioUrlCache.get(cacheKey);
    if (!url) {
      const response = await fetch('/api/welcome-voice', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ lang, context }),
      });
      const data = (await response.json()) as {
        audioBase64?: string;
        mimeType?: string;
        error?: string;
      };
      if (!response.ok || !data.audioBase64) {
        onError?.(data.error || 'Could not load hero voice.');
        return 'error';
      }
      url = base64ToWavUrl(data.audioBase64, data.mimeType || 'audio/wav');
      audioUrlCache.set(cacheKey, url);
    }

    const audio = new Audio(url);
    audio.volume = 1.0;
    activeAudio = audio;

    audio.onplay = () => onStart?.();
    audio.onended = () => {
      if (activeAudio === audio) activeAudio = null;
      onEnd?.();
    };
    audio.onerror = () => {
      if (activeAudio === audio) activeAudio = null;
      onError?.('Audio playback failed.');
    };

    try {
      await audio.play();
      return 'playing';
    } catch {
      if (activeAudio === audio) activeAudio = null;
      return 'blocked';
    }
  } catch {
    onError?.('Could not reach voice server.');
    return 'error';
  }
}
