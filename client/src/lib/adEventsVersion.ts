import { useSyncExternalStore } from "react";

// 화면에서 광고 이벤트의 상태를 바꿨을 때(수동 재시도) 떨어져 있는 목록도 다시 조회하게 하는 신호
let version = 0;
const listeners = new Set<() => void>();

export function notifyAdEventsChanged() {
  version += 1;
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export const useAdEventsVersion = () =>
  useSyncExternalStore(
    subscribe,
    () => version,
    () => 0
  );
