"use client";

import { useState } from "react";

import AdTable, { StatusFilter } from "@/components/ads/AdTable";
import { useInspector } from "@/contexts/InspectorContext";
import { useAdEventList } from "@/hooks/use-ad-event-list";
import { AdEventSort } from "@/services/adService";

export default function AdDashboardClient() {
  const { open } = useInspector();
  const [status, setStatus] = useState<StatusFilter>("ALL");
  const [sort, setSort] = useState<AdEventSort>("CREATED_AT_DESC");
  const [page, setPage] = useState(0);

  const { events, totalPages, totalElements, isLoading, error } = useAdEventList({
    status: status === "ALL" ? undefined : status,
    sort,
    page,
  });

  // 자동 갱신 중에 광고가 다른 상태로 넘어가 마지막 페이지가 없어지면, 남은 마지막 페이지로 이동
  if (!isLoading && totalPages > 0 && page >= totalPages) setPage(totalPages - 1);

  return (
    <div className="h-full">
      <AdTable
        events={events}
        onSelect={(event) => open({ type: "ad", id: event.eventId, productName: event.productName })}
        status={status}
        onStatusChange={(next) => {
          setStatus(next);
          setPage(0);
        }}
        sort={sort}
        onSortChange={(next) => {
          setSort(next);
          setPage(0);
        }}
        currentPage={page}
        totalPages={totalPages}
        totalElements={totalElements}
        onPageChange={setPage}
        isLoading={isLoading}
        hasError={!!error}
      />
    </div>
  );
}
