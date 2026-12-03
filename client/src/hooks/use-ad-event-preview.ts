"use client";

import { useEffect, useState } from "react";

import { adService } from "@/services/adService";
import { AdEventDetail, AdEventSummary } from "@/types/adEvent";

// 목록 API에는 광고 제목·이미지가 없어 행마다 상세를 조회함.
// 키가 같으면 요청을 공유해, 목록을 주기적으로 다시 조회하거나 탭·페이지를 오가도 바뀐 이벤트만 새로 조회함.
const cache = new Map<string, Promise<AdEventDetail>>();

function loadEvent(eventId: number, key: string) {
  let promise = cache.get(key);
  if (!promise) {
    promise = adService.getEvent(eventId);
    // 실패한 요청은 캐시하지 않아 다음에 다시 시도할 수 있게 함
    promise.catch(() => cache.delete(key));
    cache.set(key, promise);
  }
  return promise;
}

type Result = { eventId: number; key: string; detail: AdEventDetail | null };

/** 목록 행에 표시할 이벤트 상세. 목록에서 상태·시도 횟수·업데이트 시각이 바뀌면 다시 조회함 */
export function useAdEventPreview({ eventId, status, attemptCount, updatedAt }: AdEventSummary) {
  const key = `${eventId}:${status}:${attemptCount}:${updatedAt}`;
  const [result, setResult] = useState<Result | null>(null);

  useEffect(() => {
    let alive = true;
    loadEvent(eventId, key).then(
      (detail) => alive && setResult({ eventId, key, detail }),
      // 다시 조회하다 실패하면 직전 데이터를 유지
      () => alive && setResult((prev) => ({ eventId, key, detail: prev?.eventId === eventId ? prev.detail : null }))
    );
    return () => {
      alive = false;
    };
  }, [eventId, key]);

  return {
    detail: result?.eventId === eventId ? result.detail : null,
    isLoading: result?.key !== key,
  };
}
