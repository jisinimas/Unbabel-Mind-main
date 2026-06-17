'use client';

import { useEffect } from 'react';

const isEventLikeReason = (reason: unknown): reason is Event & { type?: string } => {
  if (!reason || typeof reason !== 'object') return false;
  if (typeof Event !== 'undefined' && reason instanceof Event) return true;
  return Object.prototype.toString.call(reason) === '[object Event]' || 'type' in reason;
};

const describeEventReason = (reason: Event & { type?: string }) => {
  const targetName =
    reason.target && 'constructor' in reason.target
      ? reason.target.constructor.name
      : 'browser';
  return `${targetName} ${reason.type || 'event'}`;
};

export const UnhandledEventGuard = () => {
  useEffect(() => {
    const handleUnhandledRejection = (event: PromiseRejectionEvent) => {
      if (!isEventLikeReason(event.reason)) return;

      event.preventDefault();
      console.warn('Suppressed non-fatal browser event rejection:', describeEventReason(event.reason), event.reason);
    };

    window.addEventListener('unhandledrejection', handleUnhandledRejection);
    return () => window.removeEventListener('unhandledrejection', handleUnhandledRejection);
  }, []);

  return null;
};
