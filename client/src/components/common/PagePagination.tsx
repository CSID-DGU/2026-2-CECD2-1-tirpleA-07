import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";

interface PagePaginationProps {
  /** 0부터 시작하는 현재 페이지 */
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  className?: string;
}

// 이전 · "현재 / 전체" · 다음. 번호 목록 없이 좁은 폭에서도 한 줄로 들어감.
// "현재 / 전체"를 누르면 페이지 목록이 열려 먼 페이지로 바로 이동
export function PagePagination({ currentPage, totalPages, onPageChange, className }: PagePaginationProps) {
  if (totalPages <= 0) return null;

  return (
    <Pagination className={className}>
      {/* 꺾쇠 아이콘 바깥에 이미 10.5px 빈 공간이 있어, 버튼 간격 0 + 숫자 버튼 좌우 여백 4px로 꺾쇠와 숫자 사이를 약 15px로 맞춤 */}
      <PaginationContent className="gap-0">
        <PaginationItem>
          <PaginationPrevious
            onClick={() => onPageChange(currentPage - 1)}
            disabled={currentPage === 0}
          />
        </PaginationItem>
        <PaginationItem>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              {/* 자릿수가 바뀌어도 화살표가 움직이지 않게 고정폭 숫자 사용 */}
              <Button variant="ghost" size="xs" aria-label="페이지 선택" className="px-1 text-sm font-normal tabular-nums">
                {currentPage + 1} / {totalPages}
              </Button>
            </DropdownMenuTrigger>
            {/* 페이지가 많아도 목록이 화면을 덮지 않게 높이를 제한하고 스크롤 */}
            <DropdownMenuContent side="top" align="center" className="max-h-72 w-auto min-w-24">
              <DropdownMenuRadioGroup
                value={String(currentPage)}
                onValueChange={(value) => onPageChange(Number(value))}
              >
                {Array.from({ length: totalPages }, (_, page) => (
                  <DropdownMenuRadioItem key={page} value={String(page)} className="tabular-nums">
                    {page + 1}
                  </DropdownMenuRadioItem>
                ))}
              </DropdownMenuRadioGroup>
            </DropdownMenuContent>
          </DropdownMenu>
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
