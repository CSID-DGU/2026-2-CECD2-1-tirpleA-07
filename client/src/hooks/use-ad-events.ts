"use client";

import { useEffect, useState } from "react";

import { useProductEditor } from "@/contexts/ProductEditorContext";
import { adService } from "@/services/adService";
import { AdEventDetail } from "@/types/adEvent";

// 처리 중인 이벤트가 있으면 이 간격으로 다시 조회해 단계 진행을 반영
const POLL_INTERVAL_MS = 5000;
const MAX_EVENTS = 20;

type Result = { productId: number; events: AdEventDetail[] | null; error: unknown };

async function loadEvents(productId: number) {
  const page = await adService.getEvents({ productId, size: MAX_EVENTS });
  // 단계·미리보기·가격 변경 정보는 상세에만 있어 이벤트마다 상세 조회
  return Promise.all(page.content.map((e) => adService.getEvent(e.eventId)));
}

/** 상품의 광고 이벤트(최신순, 최대 20개). 상품이 바뀌면(productsVersion) 다시 조회. refetch로 직접 다시 조회 */
export function useAdEvents(productId: number) {
  const { productsVersion } = useProductEditor();
  const [tick, setTick] = useState(0);
  const [result, setResult] = useState<Result | null>(null);

  useEffect(() => {
    let alive = true;
    loadEvents(productId).then(
      (events) => alive && setResult({ productId, events, error: null }),
      // 다시 조회하다 실패하면 직전 데이터를 유지
      (error) =>
        alive && setResult((prev) => ({ productId, events: prev?.productId === productId ? prev.events : null, error }))
    );
    return () => {
      alive = false;
    };
  }, [productId, productsVersion, tick]);

  // result는 조회할 때마다 새 객체라, 조회가 끝날 때마다 다음 조회를 예약함 (일시적인 실패 뒤에도 이어짐)
  useEffect(() => {
    if (!result?.events?.some((e) => e.status === "PENDING")) return;
    const timer = setTimeout(() => setTick((t) => t + 1), POLL_INTERVAL_MS);
    return () => clearTimeout(timer);
  }, [result]);

  const current = result?.productId === productId ? result : null;
  return {
    events: current?.events ?? null,
    error: current?.error ?? null,
    isLoading: !current,
    refetch: () => setTick((t) => t + 1),
  };
}
