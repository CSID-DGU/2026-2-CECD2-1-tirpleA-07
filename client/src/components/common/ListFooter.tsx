import { PagePagination } from "@/components/common/PagePagination";

interface ListFooterProps {
  /** 조건에 맞는 전체 항목 수. null이면 표시하지 않음(불러오기 실패 등) */
  totalCount: number | null;
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
}

// 목록 푸터: 왼쪽에 전체 개수, 오른쪽에 페이지 이동.
// 위 테두리 1px + 내용 48px로 사이드바 푸터(49px)와 높이를 맞춤(box-content라 테두리가 높이에 더해짐).
// 좌우로 목록 칸 끝까지 넓혀 선이 표와 같은 폭으로 가로지르게 하고, 글자는 20px 선에 맞춤.
// -mt-3으로 목록 section의 gap을 없앰. 표 영역이 -mb-px로 1px 파고들어, 그 위에 그려지도록 relative로 둠.
// 다크에서는 표의 행 선과 같은 불투명한 색을 써, 겹쳐도 한 줄로 보이게 함
export function ListFooter({ totalCount, currentPage, totalPages, onPageChange }: ListFooterProps) {
  return (
    <footer className="relative -mx-5 -mt-3 box-content flex h-12 shrink-0 items-center gap-3 border-t px-5 dark:border-[color-mix(in_srgb,var(--background),white_10%)]">
      {totalCount !== null && (
        <span className="text-sm text-muted-foreground tabular-nums">총 {totalCount.toLocaleString()}개</span>
      )}
      {/* 바탕 없는(ghost) 버튼은 버튼 끝이 아니라 아이콘을 20px 선에 맞춤(상단바 사이드바 버튼과 같은 원칙).
          다음 버튼(24px) 안 아이콘(12px)이 6px 안쪽에 있어 그만큼 오른쪽으로 내보냄.
          테두리·바탕이 보이는 버튼(outline, 채움)은 버튼 끝을 선에 맞춤 */}
      <PagePagination
        currentPage={currentPage}
        totalPages={totalPages}
        onPageChange={onPageChange}
        className="mx-0 ml-auto -mr-1.5 w-auto"
      />
    </footer>
  );
}
