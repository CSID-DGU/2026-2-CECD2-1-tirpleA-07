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
      {/* 페이지 이동 묶음은 muted 바탕이 보이므로, 아이콘이 아니라 바탕 끝을 20px 선에 맞춤
          (바탕 없는 ghost 버튼만 아이콘을 선에 맞추는 원칙) */}
      <PagePagination
        currentPage={currentPage}
        totalPages={totalPages}
        onPageChange={onPageChange}
        className="mx-0 ml-auto w-auto"
      />
    </footer>
  );
}
