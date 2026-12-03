import { ArrowRight } from "lucide-react";

import { cn } from "@/lib/utils";
import { AdEventDetail } from "@/types/adEvent";

/** 이벤트의 가격 변동. 새 상품이면 "상품 등록" */
export function AdPriceChange({ event, className }: { event: AdEventDetail; className?: string }) {
  const { productNew, productOld } = event.productSnapshot;
  return (
    <div className={cn("flex items-center gap-1 rounded-lg bg-muted p-2 text-base tabular-nums", className)}>
      {event.eventType === "DISCOUNT" && productOld ? (
        <>
          <span className="text-muted-foreground line-through">{productOld.price.toLocaleString()} 원</span>
          <ArrowRight className="size-4 text-muted-foreground" aria-hidden />
          <span className="font-medium">{productNew.price.toLocaleString()} 원</span>
        </>
      ) : (
        <span className="font-medium">상품 등록</span>
      )}
    </div>
  );
}
