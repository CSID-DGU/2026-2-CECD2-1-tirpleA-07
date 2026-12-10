"use client";

import { useSyncExternalStore } from "react";

/**
 * CSS 미디어 쿼리가 맞는지. 창 크기가 바뀌면 다시 그림.
 * 서버와 첫 hydration에서는 serverValue를 씀
 */
export function useMediaQuery(query: string, serverValue = false) {
  return useSyncExternalStore(
    (onChange) => {
      const mql = window.matchMedia(query);
      mql.addEventListener("change", onChange);
      return () => mql.removeEventListener("change", onChange);
    },
    () => window.matchMedia(query).matches,
    () => serverValue
  );
}
