import { useCallback, useRef } from 'react';

export const useAudioNotification = () => {
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const initializeAudio = useCallback(() => {
    if (!audioRef.current) {
      audioRef.current = new Audio('/alert/alert.mp3');
      audioRef.current.volume = 0.5; // Set volume to 50%
      audioRef.current.preload = 'auto';
    }
  }, []);

  const playBlockedAlert = useCallback(() => {
    initializeAudio();

    if (audioRef.current) {
      // Reset the audio to start from beginning
      audioRef.current.currentTime = 0;

      // Play the MP3 alert sound
      audioRef.current.play().catch((error) => {
        console.warn('Could not play audio notification:', error);
      });
    }
  }, [initializeAudio]);

  // Keep other methods for backward compatibility but they won't be used
  const playAccessibleAlert = useCallback(() => {
    // Not used anymore - only blocked alerts have sound
  }, []);

  const playErrorAlert = useCallback(() => {
    // Not used anymore - only blocked alerts have sound
  }, []);

  const playCustomSound = useCallback((type: 'blocked' | 'accessible' | 'error' = 'blocked') => {
    if (type === 'blocked') {
      playBlockedAlert();
    }
    // Other types don't play sound anymore
  }, [playBlockedAlert]);

  return {
    playBlockedAlert,
    playAccessibleAlert,
    playErrorAlert,
    playCustomSound
  };
};