'use client';

import { useSyncExternalStore } from 'react';

function everySecond(onTick: () => void): () => void {
  const timer = setInterval(onTick, 1000);
  return () => clearInterval(timer);
}
const never = () => () => undefined;

/** Whole seconds until a moment (milliseconds or an ISO time), counting down; 0 once it has passed. */
export function useSecondsUntil(moment: number | string | null | undefined): number {
  const target = typeof moment === 'string' ? Date.parse(moment) : (moment ?? null);
  return useSyncExternalStore(
    target === null ? never : everySecond,
    () => (target === null ? 0 : Math.max(0, Math.ceil((target - Date.now()) / 1000) || 0)),
    () => 0,
  );
}

/** 75 -> "1:15". */
export function clock(seconds: number): string {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
}
