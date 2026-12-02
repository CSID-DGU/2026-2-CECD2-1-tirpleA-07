import { ChevronRight, ImageIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useInspector } from "@/contexts/InspectorContext";
import { getPreviewContent, getRetryCount, parseLocalDateTime } from "@/lib/adPipeline";
import { resolveApiUrl } from "@/services/api";
import { AdEventDetail } from "@/types/adEvent";
import { AdEventTypeBadge } from "./AdBadges";
import { AdPipelineTrace } from "./AdPipelineTrace";
import { AdPriceChange } from "./AdPriceChange";

const pad = (n: number) => String(n).padStart(2, "0");
const formatTime = (d: Date) => `${pad(d.getHours())}:${pad(d.getMinutes())}`;

// 미리보기 문구 마스크 (세 줄 60px 기준). 첫 줄부터 아래로 갈수록 일정하게 투명해짐.
// 글자 자체를 투명하게 하므로 배경색과 무관함
const PREVIEW_TEXT_MASK: React.CSSProperties = {
  maskImage: "linear-gradient(to bottom, #000, transparent)",
  maskSize: "100% 60px",
  maskRepeat: "no-repeat",
};

function AdPreview({ event }: { event: AdEventDetail }) {
  const { open } = useInspector();
  const content = getPreviewContent(event);
  const image = resolveApiUrl(content?.imageUrl) ?? event.productSnapshot.productNew.imageUrl;
  const text = [content?.title, content?.body].filter(Boolean).join(" ");
  // 아직 문구가 없는 광고는 스켈레톤으로 대체. 생성 중(PENDING)일 때만 깜빡이고, 실패하면 멈춰 있음.
  // 기본색(muted)은 미리보기 배경과 같아 보이지 않으므로 덮어씀
  const isGenerating = event.status === "PENDING";
  const skeletonClass = `bg-foreground/10 ${isGenerating ? "" : "animate-none"}`;
  const { post } = event;

  // 광고 탭은 아직 게시물(AD_POST) 기준이라 발행된 광고만 열 수 있음.
  // id를 게시물 id로 맞춰 광고 목록(/ads)에서 연 탭과 같은 탭이 되게 함
  // TODO: 새 광고 탭이 이벤트 기준으로 바뀌면 발행 전 광고도 열 수 있게 변경
  const openAdTab = () => {
    if (!post) return;
    open({
      type: "ad",
      id: post.postId,
      ad: {
        id: post.postId,
        productId: event.productId,
        eventType: event.eventType,
        adUrl: post.adUrl,
        adContent: JSON.stringify(post.content),
        createdAt: post.createdAt,
      },
    });
  };

  return (
    <div className="flex gap-3 border-t p-3">
      {content ? (
        <div className="flex size-16 shrink-0 items-center justify-center overflow-hidden rounded-md bg-card text-muted-foreground">
          {image ? (
            // 외부 URL을 그대로 쓰므로 next/image 대신 img 사용
            // eslint-disable-next-line @next/next/no-img-element
            <img src={image} alt="" className="size-full object-cover" />
          ) : (
            <ImageIcon className="size-5" />
          )}
        </div>
      ) : (
        <Skeleton className={`size-16 shrink-0 ${skeletonClass}`} />
      )}
      {/* 문구 세 줄(20px × 3) 위에 버튼을 겹침. 흐려지는 것으로 이어짐을 나타내므로 말줄임표는 쓰지 않음 */}
      <div className="relative min-w-0 flex-1">
        {content ? (
          <p className="max-h-15 overflow-hidden text-sm" style={PREVIEW_TEXT_MASK}>
            {text}
          </p>
        ) : (
          <>
            <span className="sr-only">{isGenerating ? "광고 문구 생성 중" : "생성된 광고 문구 없음"}</span>
            {/* 문구 세 줄과 같은 높이 (막대 14px + 위아래 3px = 20px) */}
            <div aria-hidden className="flex h-15 flex-col justify-around" style={PREVIEW_TEXT_MASK}>
              <Skeleton className={`h-3.5 w-full rounded-sm ${skeletonClass}`} />
              <Skeleton className={`h-3.5 w-5/6 rounded-sm ${skeletonClass}`} />
              <Skeleton className={`h-3.5 w-1/2 rounded-sm ${skeletonClass}`} />
            </div>
          </>
        )}
        {/* 다크 모드의 outline 버튼은 배경이 반투명이라, 겹친 글자가 비치지 않게 불투명한 색으로 바꿈 */}
        <Button
          variant="outline"
          size="xs"
          className="absolute right-0 bottom-0 text-[13px] dark:bg-[color-mix(in_oklch,var(--muted),var(--foreground)_5%)] dark:hover:bg-[color-mix(in_oklch,var(--muted),var(--foreground)_10%)]"
          disabled={!post}
          onClick={openAdTab}
        >
          자세히 보기
          <ChevronRight data-icon="inline-end" />
        </Button>
      </div>
    </div>
  );
}

export function AdEventCard({ event, onRetried }: { event: AdEventDetail; onRetried: () => void }) {
  const createdAt = parseLocalDateTime(event.createdAt);
  const retryCount = getRetryCount(event);

  return (
    // 흰 섹션을 1px 선으로 나누고, 미리보기만 카드 배경(muted)을 그대로 보여줌
    <article className="flex flex-col overflow-hidden rounded-xl border bg-muted shadow-[0_4px_16px_0_rgb(0_0_0/0.08)]">
      <div className="flex flex-col gap-3 bg-card p-3">
        <header className="flex items-center gap-2">
          <span className="text-sm text-muted-foreground tabular-nums">{createdAt ? formatTime(createdAt) : ""}</span>
          {retryCount > 0 && <span className="text-xs text-muted-foreground">재시도 {retryCount}회</span>}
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
