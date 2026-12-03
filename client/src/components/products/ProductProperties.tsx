import { Boxes, DollarSign, FileText, LayoutGrid, Tag } from "lucide-react";

import { ExpandableText } from "@/components/common/ExpandableText";
import { PropertyRow } from "@/components/common/PropertyRow";
import { getDisplayDiscountRate } from "@/lib/discount";
import { Product } from "@/types/product";
import { CategoryBadge } from "./CategoryBadge";

type ProductPropertiesProps = {
  product: Pick<Product, "category" | "listPrice" | "price" | "quantity" | "description">;
};

/** 상품 정보 목록. 상품 상세와 광고 상세의 상품 스냅샷이 함께 씀 */
export function ProductProperties({ product }: ProductPropertiesProps) {
  const isDiscounted = product.listPrice > product.price;
  const discountRate = getDisplayDiscountRate(product.listPrice, product.price);

  return (
    <dl>
      <PropertyRow icon={LayoutGrid} label="카테고리">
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
      <PropertyRow icon={Boxes} label="수량" className="border-t">
        <dd className="tabular-nums">{product.quantity.toLocaleString()}</dd>
      </PropertyRow>
      <PropertyRow
        icon={FileText}
        label="상품 설명"
        className="border-t"
        detail={
          <dd>
            {product.description?.trim() ? (
              <div className="border-l pl-3">
                <ExpandableText text={product.description} />
              </div>
            ) : (
              <p className="border-l pl-3 text-sm text-muted-foreground">설명이 없습니다</p>
            )}
          </dd>
        }
      />
    </dl>
  );
}
