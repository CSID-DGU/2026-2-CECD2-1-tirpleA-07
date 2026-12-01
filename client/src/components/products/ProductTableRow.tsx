import { ImageIcon } from "lucide-react";

import { TableCell, TableRow } from "@/components/ui/table";
import { Product } from "@/types/product";

interface ProductTableRowProps {
  product: Product;
  isSelected: boolean;
  onSelect: (id: number) => void;
}

export function ProductTableRow({ product, isSelected, onSelect }: ProductTableRowProps) {
  const isDiscounted = product.listPrice > product.price;

  return (
    <TableRow
      data-state={isSelected ? "selected" : undefined}
      aria-selected={isSelected}
      tabIndex={0}
      onClick={() => onSelect(product.id)}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onSelect(product.id);
        }
      }}
      className="cursor-pointer outline-none focus-visible:bg-muted/50"
    >
      <TableCell className="py-1.5">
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
            <div className="truncate">{product.name}</div>
            <div className="text-xs text-muted-foreground tabular-nums">#{product.id}</div>
          </div>
        </div>
      </TableCell>
      <TableCell className="truncate">{product.category}</TableCell>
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
