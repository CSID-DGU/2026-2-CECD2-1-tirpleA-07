"use client";

import { useSyncExternalStore } from "react";

const STORAGE_KEY = "inspector-width";
/** 상세 패널 기본 너비(px). 더블클릭하면 이 너비로 돌아감 */
export const INSPECTOR_DEFAULT_WIDTH = 400;
/** 상세 패널 최소 너비(px) */
export const INSPECTOR_MIN_WIDTH = 320;

// 같은 탭 안에서 저장할 때도 다시 그리도록 직접 알림. 다른 탭에서 바꾼 값은 storage 이벤트로 받음
const listeners = new Set<() => void>();

function subscribe(onChange: () => void) {
  listeners.add(onChange);
  window.addEventListener("storage", onChange);
  return () => {
    listeners.delete(onChange);
    window.removeEventListener("storage", onChange);
  };
}

function read() {
  const value = Number(localStorage.getItem(STORAGE_KEY));
  return Number.isFinite(value) && value >= INSPECTOR_MIN_WIDTH ? value : INSPECTOR_DEFAULT_WIDTH;
}

/** 넓은 화면의 상세 패널 너비(px). 브라우저에 저장해 새로고침해도 유지. 서버와 첫 hydration에서는 기본 너비 */
export function useInspectorWidth() {
  const width = useSyncExternalStore(subscribe, read, () => INSPECTOR_DEFAULT_WIDTH);

  const saveWidth = (next: number) => {
    if (next === INSPECTOR_DEFAULT_WIDTH) localStorage.removeItem(STORAGE_KEY);
    else localStorage.setItem(STORAGE_KEY, String(Math.round(next)));
    listeners.forEach((l) => l());
  };

  return [width, saveWidth] as const;
}
