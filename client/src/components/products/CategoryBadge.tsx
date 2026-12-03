import { Badge } from "@/components/ui/badge";

// 상품 카테고리 배지. 카테고리는 자유 입력이라 색을 나누지 않음
export function CategoryBadge({ category }: { category: string | null }) {
  if (!category?.trim()) return null;
  return (
    <Badge variant="secondary" className="max-w-full bg-muted align-middle" title={category}>
      <span className="truncate">{category}</span>
    </Badge>
  );
}
