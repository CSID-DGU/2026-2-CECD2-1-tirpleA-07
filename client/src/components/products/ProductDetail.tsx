"use client";

import { useEffect, useRef, useState } from "react";
import { DollarSign, FileText, Inbox, Pencil, Shapes, Tag, type LucideIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useProductEditor } from "@/contexts/ProductEditorContext";
import { useProduct } from "@/hooks/use-product";
import { getDisplayDiscountRate } from "@/lib/discount";
import { CategoryBadge } from "./CategoryBadge";
import ProductAdHistory from "./ProductAdHistory";
import { ProductImageViewer } from "./ProductImageViewer";

// dl 안의 한 항목(div 그룹). children은 라벨 오른쪽에 놓일 dd들, detail은 라벨 아래에 놓일 dd
function PropertyRow({
  icon: Icon,
  label,
  children,
  detail,
  className = "",
}: {
  icon: LucideIcon;
  label: string;
  children?: React.ReactNode;
  detail?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={className}>
      <div className="flex h-11 items-center gap-1 text-sm">
        <dt className="flex flex-1 items-center gap-2 text-muted-foreground">
          <Icon className="size-4" />
          {label}
        </dt>
        {children}
      </div>
      {detail}
    </div>
  );
}

function Description({ text }: { text: string }) {
  const ref = useRef<HTMLParagraphElement>(null);
  const [expanded, setExpanded] = useState(false);
  const [overflowing, setOverflowing] = useState(false);

  // 접힌 상태에서 내용이 잘리는지 측정해, 잘릴 때만 더보기 버튼을 보여줌
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new ResizeObserver(() => {
      if (!expanded) setOverflowing(el.scrollHeight > el.clientHeight + 1);
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, [expanded, text]);

  if (!text.trim()) {
    return <p className="border-l pl-3 text-sm text-muted-foreground">설명이 없습니다</p>;
  }

  return (
    <div className="flex flex-col items-end gap-2 border-l pl-3">
      <p ref={ref} className={`w-full text-sm whitespace-pre-line ${expanded ? "" : "line-clamp-8"}`}>
        {text}
      </p>
      {(overflowing || expanded) && (
        <Button variant="link" className="h-auto p-0 text-foreground" onClick={() => setExpanded((v) => !v)}>
          {expanded ? "접기" : "더보기"}
        </Button>
      )}
    </div>
  );
}

function ProductDetailSkeleton() {
  return (
    <div className="flex flex-col gap-4 px-5 pt-1 pb-4">
      <div className="flex flex-col gap-2">
        <Skeleton className="h-8 w-2/3" />
        <Skeleton className="h-4 w-16" />
      </div>
      <Skeleton className="aspect-3/2 w-full rounded-3xl" />
      <div className="flex flex-col gap-3">
        {Array.from({ length: 5 }, (_, i) => (
          <Skeleton key={i} className="h-8 w-full" />
        ))}
      </div>
    </div>
  );
}

export default function ProductDetail({ id }: { id: number }) {
  const { product, error, isLoading } = useProduct(id);
  const { openEdit } = useProductEditor();

  if (!product) {
    if (isLoading) return <ProductDetailSkeleton />;
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-1 px-5 text-center">
        <p className="text-sm">상품 정보를 불러오지 못했습니다.</p>
        <p className="text-xs text-muted-foreground">
          {error instanceof Error ? error.message : "삭제되었거나 일시적인 오류일 수 있습니다."}
        </p>
      </div>
    );
  }

  const isDiscounted = product.listPrice > product.price;
  const discountRate = getDisplayDiscountRate(product.listPrice, product.price);

  return (
    <div className="relative min-h-0 flex-1">
      <div className="h-full overflow-y-auto">
        <article className="flex flex-col gap-4 px-5 pt-1 pb-6">
          <header className="flex flex-col gap-1">
            <h2 className="text-2xl font-medium break-keep">{product.name}</h2>
            <p className="text-sm text-muted-foreground">상품 #{product.id}</p>
          </header>

          <ProductImageViewer src={product.imageUrl} alt={product.name} />

          <dl>
            <PropertyRow icon={Shapes} label="카테고리">
              {/* 긴 카테고리가 라벨을 밀지 않게 너비 제한 */}
              <dd className="max-w-2/3">
                <CategoryBadge category={product.category} />
              </dd>
            </PropertyRow>
            <PropertyRow icon={DollarSign} label="정가" className="border-t">
              <dd className="tabular-nums">{product.listPrice.toLocaleString()} 원</dd>
            </PropertyRow>
            <PropertyRow icon={Tag} label="판매가" className="border-t">
              {isDiscounted && (
                <dd className="text-event-discount tabular-nums">{discountRate}%↓</dd>
              )}
              <dd className="tabular-nums">{product.price.toLocaleString()} 원</dd>
            </PropertyRow>
            <PropertyRow icon={Inbox} label="수량" className="border-t">
              <dd className="tabular-nums">{product.quantity.toLocaleString()}</dd>
            </PropertyRow>
            <PropertyRow
              icon={FileText}
              label="상품 설명"
              className="border-t"
              detail={
                <dd>
                  <Description text={product.description ?? ""} />
                </dd>
              }
            />
          </dl>
        </article>

        {/* 상품 정보와 광고 기록을 나누는 띠 */}
        <div className="h-2 bg-muted" />

        {/* pb-20: 하단 플로팅 버튼에 내용이 가리지 않게 */}
        <div className="px-5 pt-6 pb-20">
          <ProductAdHistory productId={product.id} />
        </div>
      </div>

      <Button
        size="sm"
        className="absolute right-5 bottom-5 shadow-[0_6px_24px_0_rgb(0_0_0/0.4)]"
        onClick={() => openEdit(product)}
      >
        상품 정보 수정
        <Pencil data-icon="inline-end" className="size-3.5" />
      </Button>
    </div>
  );
}
