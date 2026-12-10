import { ImageIcon } from "lucide-react";

import { RowImageGlow } from "@/components/common/RowImageGlow";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { TableCell, TableRow } from "@/components/ui/table";
import { useAdEventPreview } from "@/hooks/use-ad-event-preview";
import { formatRelativeDateTime, getAdTitle, getFallbackTitle, getPreviewContent } from "@/lib/adPipeline";
import { resolveApiUrl } from "@/services/api";
import { AdEventSummary } from "@/types/adEvent";
import { AdEventTypeBadge, AdProductLabel, AdStatusBadge } from "./AdBadges";

// 상품 표의 상품 명 셀과 같은 구성 (썸네일 + 광고 제목 + #ID)
function AdTitle({ event }: { event: AdEventSummary }) {
  const { detail, isLoading } = useAdEventPreview(event);
  const content = detail && getPreviewContent(detail);
  // 제목이 있는지 모르는 첫 조회 중에만 제목을 비워 둠 (대신 쓰는 이름이 잠깐 보였다 바뀌지 않게)
  const isUnknown = !detail && isLoading;
  const title = detail ? getAdTitle(detail) : getFallbackTitle(event.productName, event.eventType);
  // 글만 게시되는 광고는 이미지가 없음. 이미지가 있는 광고로 보이지 않게 상품 이미지로 대신하지 않음
  const image = resolveApiUrl(content?.imageUrl);

  return (
    <div className="flex items-center gap-3">
      {/* 첫 칸(relative) 기준으로 깔림 */}
      {image && <RowImageGlow src={image} />}
      {content ? (
        <div className="flex size-9 shrink-0 items-center justify-center overflow-hidden rounded-md bg-muted text-muted-foreground">
          {image ? (
            // 외부 URL을 그대로 쓰므로 next/image 대신 img 사용
            // eslint-disable-next-line @next/next/no-img-element
            <img src={image} alt="" className="size-full object-cover" />
          ) : (
            <ImageIcon className="size-4" />
          )}
        </div>
      ) : (
        // 더 진행되지 않는 광고(실패 등)는 기다리는 것처럼 보이지 않게 깜빡이지 않음
        <Skeleton className={`size-9 shrink-0 ${isLoading || event.status === "PENDING" ? "" : "animate-none"}`} />
      )}
      <div className="min-w-0 flex-1">
        {isUnknown ? (
          <div className="flex h-5 items-center">
            <Skeleton className="h-3.5 w-full max-w-40 rounded-sm" />
            <span className="sr-only">광고 제목 불러오는 중</span>
          </div>
        ) : (
          <div className="truncate" title={title}>
            {title}
          </div>
        )}
        <div className="text-xs text-muted-foreground tabular-nums">#{event.eventId}</div>
      </div>
    </div>
  );
}

interface AdTableRowProps {
  event: AdEventSummary;
  onSelect: (event: AdEventSummary) => void;
}

export function AdTableRow({ event, onSelect }: AdTableRowProps) {
  return (
    <TableRow
      tabIndex={0}
      onClick={() => onSelect(event)}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onSelect(event);
        }
      }}
      // 누르는 동안 회색. 터치 기기는 hover가 없어(Tailwind v4 hover는 hover 가능한 기기에서만) 이게 유일한 눌림 피드백
      className="cursor-pointer outline-none focus-visible:bg-muted/50 active:bg-muted"
    >
      <TableCell className="relative py-1.5">
        <AdTitle event={event} />
      </TableCell>
      <TableCell>
        <Badge variant="outline" className="max-w-full align-middle font-normal" title={event.productName}>
          <AdProductLabel id={event.productId} name={event.productName} />
        </Badge>
      </TableCell>
      <TableCell>
        <AdEventTypeBadge type={event.eventType} />
      </TableCell>
      <TableCell>
        <AdStatusBadge status={event.status} />
      </TableCell>
      <TableCell className="py-1.5 text-right tabular-nums">
        <div>{formatRelativeDateTime(event.createdAt)}</div>
        <div className="text-xs text-muted-foreground">{formatRelativeDateTime(event.updatedAt)}</div>
      </TableCell>
    </TableRow>
  );
}
