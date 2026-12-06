import { useSyncExternalStore } from 'react';
import {
  getActiveSpeakingKey,
  isSpeechSupported,
  speakGerman,
  stopSpeaking,
  subscribeSpeakingChange,
} from '../utils/speech';
import { normalizeSpeechText } from '../utils/speechHash';
import { IconSpeaker } from './Icons';

interface SpeakButtonProps {
  text: string;
  size?: number;
  ariaLabel: string;
  stopPropagation?: boolean;
  className?: string;
}

export function SpeakButton({
  text,
  size = 19,
  ariaLabel,
  stopPropagation = false,
  className = '',
}: SpeakButtonProps) {
  const activeKey = useSyncExternalStore(subscribeSpeakingChange, getActiveSpeakingKey);
  if (!isSpeechSupported()) return null;

  const clean = normalizeSpeechText(text);
  if (!clean) return null;

  const isPlaying = activeKey === clean;

  return (
    <button
      type="button"
      className={`speak-icon-btn ${isPlaying ? 'playing' : ''} ${className}`.trim()}
      onClick={(e) => {
        if (stopPropagation) e.stopPropagation();
        if (isPlaying) {
          stopSpeaking();
        } else {
          speakGerman(text);
        }
      }}
      aria-label={ariaLabel}
      aria-pressed={isPlaying}
    >
      <IconSpeaker size={size} />
    </button>
  );
}
