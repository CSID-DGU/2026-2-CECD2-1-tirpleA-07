import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPages,
  PaginationPrevious,
} from "@/components/ui/pagination";

interface PagePaginationProps {
  /** 0부터 시작하는 현재 페이지 */
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  className?: string;
}

const ELLIPSIS = -1;

// 최대 7칸: 처음·끝 페이지는 항상 보이고, 나머지는 현재 페이지 주변만 보여줌
function getPageItems(current: number, total: number): number[] {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i);
  if (current < 3) return [0, 1, 2, 3, 4, ELLIPSIS, total - 1];
  if (current > total - 4) return [0, ELLIPSIS, total - 5, total - 4, total - 3, total - 2, total - 1];
  return [0, ELLIPSIS, current - 1, current, current + 1, ELLIPSIS, total - 1];
}

export function PagePagination({ currentPage, totalPages, onPageChange, className }: PagePaginationProps) {
  if (totalPages <= 0) return null;

  return (
    <Pagination className={className}>
      <PaginationContent>
        <PaginationItem>
          <PaginationPrevious
            onClick={() => onPageChange(currentPage - 1)}
            disabled={currentPage === 0}
          />
        </PaginationItem>
        <PaginationItem>
          <PaginationPages>
            {getPageItems(currentPage, totalPages).map((page, i) => (
              <PaginationItem key={page === ELLIPSIS ? `ellipsis-${i}` : page}>
                {page === ELLIPSIS ? (
                  <PaginationEllipsis />
                ) : (
                  <PaginationLink
                    isActive={page === currentPage}
                    onClick={() => onPageChange(page)}
                  >
                    {page + 1}
                  </PaginationLink>
                )}
              </PaginationItem>
            ))}
          </PaginationPages>
        </PaginationItem>
        <PaginationItem>
          <PaginationNext
            onClick={() => onPageChange(currentPage + 1)}
            disabled={currentPage >= totalPages - 1}
          />
        </PaginationItem>
      </PaginationContent>
    </Pagination>
  );
}
