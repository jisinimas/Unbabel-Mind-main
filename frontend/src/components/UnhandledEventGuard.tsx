'use client';

import { useEffect } from 'react';

const isEventLikeReason = (reason: unknown): reason is Event & { type?: string } => {
  if (reason instanceof Error && reason.message === '[object Event]') return true;
  if (!reason || typeof reason !== 'object') return false;
  if (typeof Event !== 'undefined' && reason instanceof Event) return true;
  return Object.prototype.toString.call(reason) === '[object Event]' || String(reason) === '[object Event]' || 'type' in reason;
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
      event.stopImmediatePropagation();
      console.warn('Suppressed non-fatal browser event rejection:', describeEventReason(event.reason), event.reason);
    };

    window.addEventListener('unhandledrejection', handleUnhandledRejection, true);
    return () => window.removeEventListener('unhandledrejection', handleUnhandledRejection, true);
  }, []);

  return null;
};
