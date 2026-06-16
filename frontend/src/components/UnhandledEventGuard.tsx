'use client';

import { useEffect } from 'react';

const describeEventReason = (reason: Event) => {
  const targetName =
    reason.target && 'constructor' in reason.target
      ? reason.target.constructor.name
      : 'browser';
  return `${targetName} ${reason.type || 'event'}`;
};

export const UnhandledEventGuard = () => {
  useEffect(() => {
    const handleUnhandledRejection = (event: PromiseRejectionEvent) => {
      if (!(event.reason instanceof Event)) return;

      event.preventDefault();
      console.warn('Suppressed non-fatal browser event rejection:', describeEventReason(event.reason), event.reason);
    };

    window.addEventListener('unhandledrejection', handleUnhandledRejection);
    return () => window.removeEventListener('unhandledrejection', handleUnhandledRejection);
  }, []);

  return null;
};
