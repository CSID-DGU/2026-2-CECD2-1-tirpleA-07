"use client";

import { useEffect, useRef, useState } from "react";
import { LoaderCircle, Pencil } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useProductEditor } from "@/contexts/ProductEditorContext";
import { useProduct } from "@/hooks/use-product";
import ProductAdHistory from "./ProductAdHistory";
import { ProductImageViewer } from "./ProductImageViewer";
import { ProductProperties } from "./ProductProperties";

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
  const { product, error, isLoading, reload } = useProduct(id);
  const { openEdit } = useProductEditor();
  const [isOpening, setIsOpening] = useState(false);
  const isMounted = useRef(false);

  useEffect(() => {
    isMounted.current = true;
    return () => {
      isMounted.current = false;
    };
  }, []);

  // 저장하면 상품 전체를 보내므로, 화면의 옛 값으로 다른 변경을 덮지 않게 최신 값을 받아 편집을 엶
  const handleEdit = async () => {
    setIsOpening(true);
    try {
      const fresh = await reload();
      // 조회하는 동안 다른 탭으로 옮겼으면 열지 않음
      if (isMounted.current) openEdit(fresh);
    } catch {
      if (isMounted.current) toast.error("최신 상품 정보를 불러오지 못했습니다");
    }
    setIsOpening(false);
  };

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

  return (
    <div className="relative min-h-0 flex-1">
      {/* isolate: 안쪽의 z-index(고정 섹션 제목 등)를 이 스크롤 영역 안에 가둠.
          없으면 섹션 제목이 바깥의 플로팅 버튼과 Safari의 스크롤바 위에 그려짐 */}
      <div className="isolate h-full scroll-pt-14 overflow-y-auto">
        <article className="flex flex-col gap-4 px-5 pt-1 pb-6">
          <header className="flex flex-col gap-1">
            <h2 className="text-2xl font-medium break-keep">{product.name}</h2>
            <p className="text-sm text-muted-foreground">상품 #{product.id}</p>
          </header>

          <ProductImageViewer src={product.imageUrl} alt={product.name} />

          <ProductProperties product={product} />
        </article>

        {/* 상품 정보와 광고 기록을 나누는 띠 */}
        <div className="h-2 bg-muted" />

        {/* pb-20: 하단 플로팅 버튼에 내용이 가리지 않게 */}
        <div className="px-5 pt-6 pb-20">
          <ProductAdHistory productId={product.id} />
        </div>
      </div>

      <Button
        className="absolute right-5 bottom-5 shadow-[0_6px_24px_0_rgb(0_0_0/0.4)]"
        disabled={isOpening}
        onClick={handleEdit}
      >
        상품 정보 수정
        {isOpening ? (
          <LoaderCircle data-icon="inline-end" className="size-3.5 animate-spin" />
        ) : (
          <Pencil data-icon="inline-end" className="size-3.5" />
        )}
      </Button>
    </div>
  );
}
