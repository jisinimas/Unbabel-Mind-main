import { useCallback, useEffect, useRef, useState } from 'react';

type TimerResetKey = string | number | null | undefined;

type UseTimerOptions = {
  resetKey?: TimerResetKey;
  autoStart?: boolean;
};

export function useTimer({ resetKey = 'default', autoStart = true }: UseTimerOptions = {}) {
  const [timeSeconds, setTimeSeconds] = useState(0);
  const [timerRunning, setTimerRunning] = useState(false);
  const timerStarted = useRef(false);

  const resetTimer = useCallback(() => {
    setTimeSeconds(0);
    setTimerRunning(false);
    timerStarted.current = false;
  }, []);

  const startTimer = useCallback(() => {
    if (!timerStarted.current) {
      setTimerRunning(true);
      timerStarted.current = true;
    }
  }, []);

  const stopTimer = useCallback(() => {
    setTimerRunning(false);
  }, []);

  useEffect(() => {
    resetTimer();
  }, [resetKey, resetTimer]);

  useEffect(() => {
    if (timerRunning) {
      const interval = setInterval(() => {
        setTimeSeconds(prev => prev + 1);
      }, 1000);
      return () => clearInterval(interval);
    }
  }, [timerRunning]);

  useEffect(() => {
    if (!autoStart) return;

    document.addEventListener('scroll', startTimer, true);
    document.addEventListener('click', startTimer);

    return () => {
      document.removeEventListener('scroll', startTimer, true);
      document.removeEventListener('click', startTimer);
    };
  }, [autoStart, startTimer]);

  const timeFormatted = `${Math.floor(timeSeconds / 60).toString().padStart(2, '0')}:${(timeSeconds % 60).toString().padStart(2, '0')}`;

  return { timeSeconds, timerRunning, timeFormatted, startTimer, stopTimer, resetTimer };
}
