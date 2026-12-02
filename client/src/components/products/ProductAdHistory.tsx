"use client";

import { AdEventCard } from "@/components/ads/AdEventCard";
import { StickySectionTitle } from "@/components/common/StickySectionTitle";
import { Skeleton } from "@/components/ui/skeleton";
import { useAdEvents } from "@/hooks/use-ad-events";
import { parseLocalDateTime } from "@/lib/adPipeline";
import { AdEventDetail } from "@/types/adEvent";

const pad = (n: number) => String(n).padStart(2, "0");

function dateLabel(date: Date) {
  const today = new Date();
  const yesterday = new Date(today);
  yesterday.setDate(today.getDate() - 1);
  if (date.toDateString() === today.toDateString()) return "오늘";
  if (date.toDateString() === yesterday.toDateString()) return "어제";
  return `${date.getFullYear()}.${pad(date.getMonth() + 1)}.${pad(date.getDate())}`;
}

// 최신순 이벤트를 날짜별로 묶음 (순서 유지)
function groupByDate(events: AdEventDetail[]) {
  const groups: { label: string; events: AdEventDetail[] }[] = [];
  for (const event of events) {
    const date = parseLocalDateTime(event.createdAt);
    const label = date ? dateLabel(date) : "날짜 없음";
    const last = groups.at(-1);
    if (last?.label === label) last.events.push(event);
    else groups.push({ label, events: [event] });
  }
  return groups;
}

export default function ProductAdHistory({ productId }: { productId: number }) {
  const { events, error, isLoading, refetch } = useAdEvents(productId);

  return (
    <section className="flex flex-col gap-4">
      <StickySectionTitle>광고 기록</StickySectionTitle>

      {isLoading ? (
        <div className="flex flex-col gap-3">
          <Skeleton className="h-4 w-10" />
          <Skeleton className="h-64 w-full rounded-xl" />
        </div>
      ) : !events ? (
        <p className="text-sm text-muted-foreground">
          광고 기록을 불러오지 못했습니다.
          {error instanceof Error && <span className="block text-xs">{error.message}</span>}
        </p>
      ) : events.length === 0 ? (
        <p className="text-sm text-muted-foreground">아직 광고 기록이 없습니다.</p>
      ) : (
        groupByDate(events).map(({ label, events }) => (
          <div key={label} className="flex flex-col gap-2">
            <h4 className="text-sm">{label}</h4>
            <div className="flex flex-col gap-2">
              {events.map((event) => (
                <AdEventCard key={event.eventId} event={event} onRetried={refetch} />
              ))}
            </div>
          </div>
        ))
      )}
    </section>
  );
}
