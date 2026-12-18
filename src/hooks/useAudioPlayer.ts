import { useCallback, useEffect, useRef, useState } from 'react';
import { requestSpeechAudio } from '../lib/api';
import type { SpeakingPace, VoiceName } from '../types';

const MAX_CACHE_ENTRIES = 36;

function base64ToBlobUrl(base64: string, mimeType: string): string {
  const binary = window.atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  const blob = new Blob([bytes], { type: mimeType || 'audio/wav' });
  return URL.createObjectURL(blob);
}

export function useAudioPlayer(pace: SpeakingPace, voice: VoiceName) {
  const [playingKey, setPlayingKey] = useState<string | null>(null);
  const [loadingKey, setLoadingKey] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const cacheRef = useRef<Map<string, string>>(new Map());
  const requestIdRef = useRef(0);

  const stop = useCallback(() => {
    requestIdRef.current += 1;
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      audioRef.current = null;
    }
    setPlayingKey(null);
    setLoadingKey(null);
  }, []);

  const clearError = useCallback(() => setError(null), []);

  const play = useCallback(
    async (key: string, text: string) => {
      const trimmed = text.trim();
      if (!trimmed) return;

      if (playingKey === key || loadingKey === key) {
        stop();
        return;
      }

      stop();
      setError(null);
      const currentReqId = ++requestIdRef.current;
      const cacheKey = `${voice}|${pace}|${trimmed}`;

      try {
        let objectUrl = cacheRef.current.get(cacheKey);
        if (!objectUrl) {
          setLoadingKey(key);
          const { audioBase64, mimeType } = await requestSpeechAudio({
            text: trimmed,
            pace,
            voice,
          });
          if (requestIdRef.current !== currentReqId) return;

          objectUrl = base64ToBlobUrl(audioBase64, mimeType);
          cacheRef.current.set(cacheKey, objectUrl);

          if (cacheRef.current.size > MAX_CACHE_ENTRIES) {
            const oldestKey = cacheRef.current.keys().next().value;
            if (oldestKey) {
              const oldestUrl = cacheRef.current.get(oldestKey);
              if (oldestUrl) URL.revokeObjectURL(oldestUrl);
              cacheRef.current.delete(oldestKey);
            }
          }
        }

        if (requestIdRef.current !== currentReqId) return;

        const audio = new Audio(objectUrl);
        audioRef.current = audio;

        audio.onended = () => {
          if (audioRef.current === audio) {
            audioRef.current = null;
            setPlayingKey(null);
          }
        };

        audio.onerror = () => {
          if (audioRef.current === audio) {
            audioRef.current = null;
            setPlayingKey(null);
            setError('Could not play the audio clip in this browser.');
          }
        };

        setLoadingKey(null);
        setPlayingKey(key);
        await audio.play();
      } catch (err) {
        if (requestIdRef.current !== currentReqId) return;
        setLoadingKey(null);
        setPlayingKey(null);
        setError(err instanceof Error ? err.message : 'Audio playback failed.');
      }
    },
    [loadingKey, pace, playingKey, stop, voice],
  );

  useEffect(() => {
    const cache = cacheRef.current;
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
      for (const url of cache.values()) {
        URL.revokeObjectURL(url);
      }
      cache.clear();
    };
  }, []);

  return {
    playingKey,
    loadingKey,
    error,
    clearError,
    play,
    stop,
  };
}
