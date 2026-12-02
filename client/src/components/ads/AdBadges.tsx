import { BadgePercent, Sparkles } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { AdEventStatus, AdEventType } from "@/types/adEvent";

export const EVENT_TYPE_LABEL: Record<AdEventType, string> = {
  DISCOUNT: "할인",
  NEW: "신규",
};

export function AdEventTypeBadge({ type }: { type: AdEventType }) {
  const Icon = type === "DISCOUNT" ? BadgePercent : Sparkles;
  return (
    <Badge variant={type === "DISCOUNT" ? "discount" : "new"}>
      <Icon data-icon="inline-start" />
      {EVENT_TYPE_LABEL[type]}
    </Badge>
  );
}

const EVENT_STATUS_LABEL: Record<AdEventStatus, string> = {
  PENDING: "진행 중",
  PUBLISHED: "완료",
  FAILED: "실패",
  REJECTED: "반려",
};

const STATUS_COLOR: Record<AdEventStatus, string> = {
  PENDING: "text-foreground",
  PUBLISHED: "text-muted-foreground",
  FAILED: "text-destructive",
  REJECTED: "text-warning",
};

/** 상태 색의 점과 글자. 상태 배지와 목록의 상태 탭이 같이 씀 */
export function AdStatusLabel({ status }: { status: AdEventStatus }) {
  return (
    <span className={`inline-flex items-center gap-1 ${STATUS_COLOR[status]}`}>
      <span aria-hidden className="size-2 rounded-full bg-current" />
      {EVENT_STATUS_LABEL[status]}
    </span>
  );
}

export function AdStatusBadge({ status }: { status: AdEventStatus }) {
  return (
    <Badge variant="secondary" className="bg-muted font-normal">
      <AdStatusLabel status={status} />
    </Badge>
  );
}

/** 상품 배지 안의 글자 (상품 #번호 + 이름). 긴 이름은 말줄임표로 자름 */
export function AdProductLabel({ id, name }: { id: number; name: string }) {
  return (
    <>
      <span className="text-muted-foreground">상품 #{id}</span>
      <span className="truncate">{name}</span>
    </>
  );
}
