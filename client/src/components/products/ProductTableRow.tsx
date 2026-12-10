import { ImageIcon } from "lucide-react";

import { RowImageGlow } from "@/components/common/RowImageGlow";
import { TableCell, TableRow } from "@/components/ui/table";
import { Product } from "@/types/product";
import { CategoryBadge } from "./CategoryBadge";

interface ProductTableRowProps {
  product: Product;
  onSelect: (id: number) => void;
}

export function ProductTableRow({ product, onSelect }: ProductTableRowProps) {
  const isDiscounted = product.listPrice > product.price;

  return (
    <TableRow
      tabIndex={0}
      onClick={() => onSelect(product.id)}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onSelect(product.id);
        }
      }}
      // 누르는 동안 회색. 터치 기기는 hover가 없어(Tailwind v4 hover는 hover 가능한 기기에서만) 이게 유일한 눌림 피드백
      className="cursor-pointer outline-none focus-visible:bg-muted/50 active:bg-muted"
    >
      <TableCell className="relative py-1.5">
        {product.imageUrl && <RowImageGlow src={product.imageUrl} />}
        <div className="flex items-center gap-3">
          <div className="flex size-9 shrink-0 items-center justify-center overflow-hidden rounded-md bg-muted text-muted-foreground">
            {product.imageUrl ? (
              // 외부 URL을 그대로 쓰므로 next/image 대신 img 사용
              // eslint-disable-next-line @next/next/no-img-element
              <img src={product.imageUrl} alt="" className="size-full object-cover" />
            ) : (
              <ImageIcon className="size-4" />
            )}
          </div>
          <div className="min-w-0">
            <div className="truncate" title={product.name}>
              {product.name}
            </div>
            <div className="text-xs text-muted-foreground tabular-nums">#{product.id}</div>
          </div>
        </div>
      </TableCell>
      <TableCell className="hidden text-muted-foreground @2xl:table-cell">
        {/* 줄바꿈은 공백으로 이어져 한 줄로 표시됨 */}
        <div className="truncate">{product.description?.trim() || "-"}</div>
      </TableCell>
      <TableCell>
        <CategoryBadge category={product.category} />
      </TableCell>
      <TableCell className="py-1.5 text-right tabular-nums">
        {isDiscounted && (
          <div className="text-xs text-muted-foreground line-through">
            {product.listPrice.toLocaleString()}
          </div>
        )}
        <div>{product.price.toLocaleString()}</div>
      </TableCell>
      <TableCell className="text-right tabular-nums">{product.quantity.toLocaleString()}</TableCell>
    </TableRow>
  );
}
