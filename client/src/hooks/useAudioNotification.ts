
import { useCallback, useRef } from 'react';

export const useAudioNotification = () => {
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const initializeAudio = useCallback(() => {
    if (!audioRef.current) {
      // Create audio context with different notification sounds
      audioRef.current = new Audio();
    }
  }, []);

  const playNotificationSound = useCallback((type: 'blocked' | 'accessible' | 'error' = 'blocked') => {
    initializeAudio();
    
    if (audioRef.current) {
      // Create different tones for different statuses
      const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
      
      const oscillator = audioContext.createOscillator();
      const gainNode = audioContext.createGain();
      
      oscillator.connect(gainNode);
      gainNode.connect(audioContext.destination);
      
      // Different frequencies for different alerts
      const frequencies = {
        blocked: [800, 600, 400], // Descending tone for blocked (warning)
        accessible: [400, 600, 800], // Ascending tone for accessible (positive)
        error: [500, 500, 500] // Flat tone for error
      };
      
      const freq = frequencies[type];
      let currentTone = 0;
      
      const playTone = () => {
        if (currentTone < freq.length) {
          oscillator.frequency.value = freq[currentTone];
          gainNode.gain.setValueAtTime(0.1, audioContext.currentTime);
          gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.3);
          
          currentTone++;
          setTimeout(playTone, 300);
        } else {
          oscillator.stop();
        }
      };
      
      oscillator.type = 'sine';
      oscillator.start();
      playTone();
    }
  }, [initializeAudio]);

  const playSystemSound = useCallback((type: 'blocked' | 'accessible' | 'error' = 'blocked') => {
    // Fallback to system notification sound
    try {
      // Create a data URL for a simple beep sound
      const beepSound = type === 'blocked' 
        ? 'data:audio/wav;base64,UklGRnoGAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQoGAACBhYqFbF1fdJivrJBhNjVgodDbq2EcBj+a2/LDciUFLIHO8tiJNwgZaLvt559NEAxQp+PwtmMcBjiR1/LMeSwFJHfH8N2QQAoUXrTp66hVFApGn+DyvmwZCziG0fDadSYGKYnH8NuPOwgMV7rq6aBNEAxFpt7vs2Tr...'
        : 'data:audio/wav;base64,UklGRm4GAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQoGAACBhYqFbF1fdJivrJBhNjVgodDbq2EcBj+a2/LDciUFLIHO8tiJNwgZaLvt559NEAxQp+PwtmMcBjiR1/LMeSwFJHfH8N2QQAoUXrTp66hVFApGn+DyvmwZCziG0fDadSYGKYnH8NuPOwgMV7rq6aBNEAxFpt7vs2Tr...';
      
      const audio = new Audio(beepSound);
      audio.volume = 0.3;
      audio.play().catch(() => {
        // If audio fails, use Web Audio API fallback
        playNotificationSound(type);
      });
    } catch (error) {
      // Fallback to Web Audio API
      playNotificationSound(type);
    }
  }, [playNotificationSound]);

  return {
    playBlockedAlert: () => playSystemSound('blocked'),
    playAccessibleAlert: () => playSystemSound('accessible'),
    playErrorAlert: () => playSystemSound('error'),
    playCustomSound: playNotificationSound
  };
};
