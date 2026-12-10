"use client";

import { useEffect, useState } from "react";

import { useProductEditor } from "@/contexts/ProductEditorContext";
import { useAdEventsVersion } from "@/lib/adEventsVersion";
import { adService, AdEventSort, PageAdEventResponse } from "@/services/adService";
import { AdEventStatus } from "@/types/adEvent";

const PAGE_SIZE = 20;
// 처리 중인 이벤트가 보이면 이 간격으로 다시 조회
const POLL_INTERVAL_MS = 5000;

type Result = { key: string; data: PageAdEventResponse | null; error: unknown };

/** 광고 이벤트 목록 한 페이지. status가 없으면 전체 */
export function useAdEventList({
  status,
  sort,
  page,
}: {
  status: AdEventStatus | undefined;
  sort: AdEventSort;
  page: number;
}) {
  // 상품을 저장하면 광고가 생기고, 재시도하면 상태가 바뀌므로 다시 조회
  const { productsVersion } = useProductEditor();
  const eventsVersion = useAdEventsVersion();
  const [tick, setTick] = useState(0);
  const [result, setResult] = useState<Result | null>(null);
  const key = `${status ?? ""}:${sort}:${page}`;

  useEffect(() => {
    let alive = true;
    adService.getEvents({ status, sort, page, size: PAGE_SIZE }).then(
      (data) => alive && setResult({ key, data, error: null }),
      // 같은 조건을 다시 조회하다 실패하면 직전 목록을 유지
      (error) => alive && setResult((prev) => ({ key, data: prev?.key === key ? prev.data : null, error }))
    );
    return () => {
      alive = false;
    };
  }, [key, status, sort, page, productsVersion, eventsVersion, tick]);

  // '진행 중'만 볼 때는 목록이 비어 있어도 새로 시작되는 광고가 나타나도록 계속 조회
  useEffect(() => {
    const hasPending = result?.data?.content.some((e) => e.status === "PENDING");
    if (!result || (!hasPending && status !== "PENDING")) return;
    const timer = setTimeout(() => setTick((t) => t + 1), POLL_INTERVAL_MS);
    return () => clearTimeout(timer);
  }, [result, status]);

  return {
    // 조건을 바꿔 조회하는 동안에는 직전 목록을 흐리게 보여줌
    events: result?.data?.content ?? [],
    totalPages: result?.data?.totalPages ?? 0,
    totalElements: result?.data?.totalElements ?? 0,
    isLoading: result?.key !== key,
    error: result && !result.data ? result.error : null,
  };
}
