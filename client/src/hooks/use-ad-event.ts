"use client";

import { useEffect, useState } from "react";

import { adService } from "@/services/adService";
import { AdEventDetail } from "@/types/adEvent";

// 처리 중이면 이 간격으로 다시 조회해 단계 진행을 반영
const POLL_INTERVAL_MS = 5000;

type Result = { eventId: number; event: AdEventDetail | null; error: unknown };

/** 광고 이벤트 상세. 처리 중(PENDING)이면 주기적으로, refetch로는 바로 다시 조회 */
export function useAdEvent(eventId: number) {
  const [tick, setTick] = useState(0);
  const [result, setResult] = useState<Result | null>(null);

  useEffect(() => {
    let alive = true;
    adService.getEvent(eventId).then(
      (event) => alive && setResult({ eventId, event, error: null }),
      // 다시 조회하다 실패하면 직전 데이터를 유지
      (error) =>
        alive && setResult((prev) => ({ eventId, event: prev?.eventId === eventId ? prev.event : null, error }))
    );
    return () => {
      alive = false;
    };
  }, [eventId, tick]);

  // result는 조회할 때마다 새 객체라, 조회가 끝날 때마다 다음 조회를 예약함 (일시적인 실패 뒤에도 이어짐)
  useEffect(() => {
    if (result?.event?.status !== "PENDING") return;
    const timer = setTimeout(() => setTick((t) => t + 1), POLL_INTERVAL_MS);
    return () => clearTimeout(timer);
  }, [result]);

  const current = result?.eventId === eventId ? result : null;
  return {
    event: current?.event ?? null,
    error: current?.error ?? null,
    isLoading: !current,
    refetch: () => setTick((t) => t + 1),
  };
}
