import { ImageIcon } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { TableCell, TableRow } from "@/components/ui/table";
import { useAdEventPreview } from "@/hooks/use-ad-event-preview";
import { formatRelativeDateTime, getPreviewContent } from "@/lib/adPipeline";
import { resolveApiUrl } from "@/services/api";
import { AdEventSummary } from "@/types/adEvent";
import { AdEventTypeBadge, AdProductLabel, AdStatusBadge } from "./AdBadges";

// 상품 표의 상품 명 셀과 같은 구성 (썸네일 + 광고 제목 + #ID)
function AdTitle({ event }: { event: AdEventSummary }) {
  const { detail, isLoading } = useAdEventPreview(event);
  const content = detail && getPreviewContent(detail);

  if (!content) {
    // 생성 전이면 ID만 표시. 더 진행되지 않는 광고(실패 등)는 기다리는 것처럼 보이지 않게 깜빡이지 않음
    const animation = isLoading || event.status === "PENDING" ? "" : "animate-none";
    return (
      <div className="flex items-center gap-3">
        <Skeleton className={`size-9 shrink-0 ${animation}`} />
        <div className="min-w-0 flex-1">
          <div className="flex h-5 items-center">
            <Skeleton className={`h-3.5 w-full max-w-40 rounded-sm ${animation}`} />
            <span className="sr-only">{isLoading ? "광고 제목 불러오는 중" : "생성된 광고 제목 없음"}</span>
          </div>
          <div className="text-xs text-muted-foreground tabular-nums">#{event.eventId}</div>
        </div>
      </div>
    );
  }

  // 글만 게시되는 광고는 이미지가 없어 광고를 만들 때의 상품 이미지로 대신함
  const image = resolveApiUrl(content.imageUrl) ?? detail.productSnapshot.productNew.imageUrl;
  const title = content.title ?? "제목 없음";

  return (
    <div className="flex items-center gap-3">
      <div className="flex size-9 shrink-0 items-center justify-center overflow-hidden rounded-md bg-muted text-muted-foreground">
        {image ? (
          // 외부 URL을 그대로 쓰므로 next/image 대신 img 사용
          // eslint-disable-next-line @next/next/no-img-element
          <img src={image} alt="" className="size-full object-cover" />
        ) : (
          <ImageIcon className="size-4" />
        )}
      </div>
      <div className="min-w-0">
        <div className="truncate" title={title}>
          {title}
        </div>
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
      className="cursor-pointer outline-none focus-visible:bg-muted/50"
    >
      <TableCell className="py-1.5">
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
