import { ChevronRight, ImageIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useInspector } from "@/contexts/InspectorContext";
import { getPreviewContent, parseLocalDateTime } from "@/lib/adPipeline";
import { resolveApiUrl } from "@/services/api";
import { AdEventDetail } from "@/types/adEvent";
import { AdEventTypeBadge } from "./AdBadges";
import { AdPipelineTrace } from "./AdPipelineTrace";
import { AdPriceChange } from "./AdPriceChange";

const pad = (n: number) => String(n).padStart(2, "0");
const formatTime = (d: Date) => `${pad(d.getHours())}:${pad(d.getMinutes())}`;

// 미리보기 마스크. 이미지와 문구가 한 덩어리로 위에서 아래로 일정하게 투명해짐.
// 내용 자체를 투명하게 하므로 배경색과 무관함
const PREVIEW_MASK: React.CSSProperties = { maskImage: "linear-gradient(to bottom, #000, transparent)" };

function AdPreview({ event }: { event: AdEventDetail }) {
  const { open } = useInspector();
  const content = getPreviewContent(event);
  const image = resolveApiUrl(content?.imageUrl);
  const text = [content?.title, content?.body].filter(Boolean).join(" ");
  // 아직 문구가 없는 광고는 스켈레톤으로 대체. 생성 중(PENDING)일 때만 깜빡이고, 실패하면 멈춰 있음.
  // 기본색(muted)은 미리보기 배경과 같아 보이지 않으므로 덮어씀
  const isGenerating = event.status === "PENDING";
  const skeletonClass = `bg-foreground/10 ${isGenerating ? "" : "animate-none"}`;

  return (
    <div className="relative border-t p-3">
      {/* 흐려지는 것으로 이어짐을 나타내므로 문구에 말줄임표는 쓰지 않음 */}
      <div className="flex gap-3" style={PREVIEW_MASK}>
        {content ? (
          <>
            <div className="flex size-16 shrink-0 items-center justify-center overflow-hidden rounded-md bg-card text-muted-foreground">
              {image ? (
                // 외부 URL을 그대로 쓰므로 next/image 대신 img 사용
                // eslint-disable-next-line @next/next/no-img-element
                <img src={image} alt="" className="size-full object-cover" />
              ) : (
                <ImageIcon className="size-5" />
              )}
            </div>
            {/* 문구 세 줄 (20px × 3) */}
            <p className="max-h-15 min-w-0 flex-1 overflow-hidden text-sm">{text}</p>
          </>
        ) : (
          <>
            <span className="sr-only">{isGenerating ? "광고 문구 생성 중" : "생성된 광고 문구 없음"}</span>
            <Skeleton className={`size-16 shrink-0 ${skeletonClass}`} />
            {/* 문구 세 줄과 같은 높이 (막대 14px + 위아래 3px = 20px) */}
            <div aria-hidden className="flex h-15 min-w-0 flex-1 flex-col justify-around">
              <Skeleton className={`h-3.5 w-full rounded-sm ${skeletonClass}`} />
              <Skeleton className={`h-3.5 w-5/6 rounded-sm ${skeletonClass}`} />
              <Skeleton className={`h-3.5 w-1/2 rounded-sm ${skeletonClass}`} />
            </div>
          </>
        )}
      </div>
      {/* 버튼은 흐려지지 않게 마스크 밖에서 문구 위에 겹침.
          다크 모드의 outline 버튼은 배경이 반투명이라, 겹친 글자가 비치지 않게 불투명한 색으로 바꿈 */}
      <Button
        variant="outline"
        size="xs"
        className="absolute right-3 bottom-3 text-[13px] dark:bg-[color-mix(in_oklch,var(--muted),var(--foreground)_5%)] dark:hover:bg-[color-mix(in_oklch,var(--muted),var(--foreground)_10%)]"
        onClick={() => open({ type: "ad", id: event.eventId, productName: event.productSnapshot.productNew.name })}
      >
        자세히 보기
        <ChevronRight data-icon="inline-end" />
      </Button>
    </div>
  );
}

export function AdEventCard({ event, onRetried }: { event: AdEventDetail; onRetried: () => void }) {
  const createdAt = parseLocalDateTime(event.createdAt);

  return (
    // 흰 섹션을 1px 선으로 나누고, 미리보기만 카드 배경(muted)을 그대로 보여줌
    <article className="flex flex-col overflow-hidden rounded-xl border bg-muted shadow-[0_4px_16px_0_rgb(0_0_0/0.08)]">
      <div className="flex flex-col gap-3 bg-card p-3">
        <header className="flex items-center gap-2">
          <span className="text-sm text-muted-foreground tabular-nums">{createdAt ? formatTime(createdAt) : ""}</span>
          <span className="flex-1" />
          <AdEventTypeBadge type={event.eventType} />
        </header>
        <AdPriceChange event={event} />
      </div>

      <div className="border-t bg-card p-3">
        <AdPipelineTrace event={event} onRetried={onRetried} />
      </div>

      <AdPreview event={event} />
    </article>
  );
}
