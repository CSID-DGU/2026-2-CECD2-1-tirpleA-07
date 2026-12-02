"use client";

import { useEffect, useState } from "react";

import { useProductEditor } from "@/contexts/ProductEditorContext";
import { adService } from "@/services/adService";
import { AdEventDetail } from "@/types/adEvent";

// 처리 중인 이벤트가 있으면 이 간격으로 다시 조회해 단계 진행을 반영
const POLL_INTERVAL_MS = 5000;
const MAX_EVENTS = 20;

type Result = { key: string; events?: AdEventDetail[]; error?: unknown };

async function loadEvents(productId: number) {
  const page = await adService.getEvents({ productId, size: MAX_EVENTS });
  // 단계·미리보기·가격 변경 정보는 상세에만 있어 이벤트마다 상세 조회
  return Promise.all(page.content.map((e) => adService.getEvent(e.eventId)));
}

/** 상품의 광고 이벤트(최신순, 최대 20개). 상품이 바뀌면(productsVersion) 다시 조회. refetch로 직접 다시 조회 */
export function useAdEvents(productId: number) {
  const { productsVersion } = useProductEditor();
  const [tick, setTick] = useState(0);
  const key = `${productId}:${productsVersion}:${tick}`;
  const [result, setResult] = useState<Result | null>(null);

  useEffect(() => {
    let alive = true;
    let timer: ReturnType<typeof setTimeout> | undefined;
    loadEvents(productId).then(
      (events) => {
        if (!alive) return;
        setResult({ key, events });
        if (events.some((e) => e.status === "PENDING")) {
          timer = setTimeout(() => setTick((t) => t + 1), POLL_INTERVAL_MS);
        }
      },
      (error) => alive && setResult({ key, error })
    );
    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }, [productId, key]);

  // 다시 조회하는 동안에는 직전 데이터를 유지 (같은 상품일 때만)
  const sameProduct = result?.key.startsWith(`${productId}:`) ? result : null;
  const current = result?.key === key ? result : null;

  return {
    events: sameProduct?.events ?? null,
    error: current?.error ?? null,
    isLoading: !sameProduct,
    refetch: () => setTick((t) => t + 1),
  };
}
