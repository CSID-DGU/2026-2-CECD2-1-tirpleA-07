"use client";

import { useEffect, useRef } from "react";
import { ListFilter } from "lucide-react";

import { PagePagination } from "@/components/common/PagePagination";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { LABELS } from "@/constants/labels";
import { AdEventSort } from "@/services/adService";
import { AdEventStatus, AdEventSummary } from "@/types/adEvent";
import { AdStatusLabel } from "./AdBadges";
import { AdTableRow } from "./AdTableRow";

export type StatusFilter = AdEventStatus | "ALL";

const STATUS_FILTERS: { value: StatusFilter; empty: string }[] = [
  { value: "ALL", empty: "광고가 없습니다" },
  { value: "PENDING", empty: "진행 중인 광고가 없습니다" },
  { value: "PUBLISHED", empty: "완료된 광고가 없습니다" },
  { value: "FAILED", empty: "실패한 광고가 없습니다" },
  { value: "REJECTED", empty: "반려된 광고가 없습니다" },
];

const SORT_OPTIONS: { value: AdEventSort; label: string }[] = [
  { value: "CREATED_AT_DESC", label: "최신순" },
  { value: "CREATED_AT_ASC", label: "오래된순" },
];

const COLUMNS: { label: string; subLabel?: string; className?: string }[] = [
  { label: "광고 제목" }, // 썸네일 + 광고 제목 + #ID
  { label: "상품 명", className: "w-44" },
  { label: "종류", className: "w-22" },
  { label: "상태", className: "w-21" },
  // 셀처럼 두 줄로 표시
  { label: "시작 시각", subLabel: "마지막 업데이트", className: "w-28 text-right" },
];

interface AdTableProps {
  events: AdEventSummary[];
  onSelect: (event: AdEventSummary) => void;
  status: StatusFilter;
  onStatusChange: (status: StatusFilter) => void;
  sort: AdEventSort;
  onSortChange: (sort: AdEventSort) => void;
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  isLoading: boolean;
  hasError: boolean;
}

export default function AdTable({
  events,
  onSelect,
  status,
  onStatusChange,
  sort,
  onSortChange,
  currentPage,
  totalPages,
  onPageChange,
  isLoading,
  hasError,
}: AdTableProps) {
  const tableRef = useRef<HTMLTableElement>(null);

  // 페이지·정렬·상태가 바뀌면 테이블 스크롤을 맨 위로 (스크롤 컨테이너는 table의 부모 div)
  useEffect(() => {
    tableRef.current?.parentElement?.scrollTo({ top: 0 });
  }, [currentPage, sort, status]);

  return (
    // 위쪽 여백 16px로 제목이 상단바와 붙어 보이지 않게 함. 상단바 왼쪽에는 선이 없어, 사이드바 버튼과 제목이 하나의 머리 영역으로 이어져 보임
    <section className="flex h-full flex-col gap-3 px-5 pt-4 pb-5">
      <header className="flex items-center gap-3">
        <h1 className="flex-1 truncate text-2xl font-medium">{LABELS.ads.nav}</h1>
      </header>

      {/* 탭이 내 상품의 검색창보다 2px 높아, 화면을 오갈 때 정렬 버튼이 움직이지 않게 위쪽에 맞춤 */}
      <div className="flex items-start gap-3">
        {/* 테두리 없이 muted 바탕만 둠. 높이 34px·모서리 11px은 그대로 둬 정렬이 바뀌지 않게 함 */}
        <Tabs value={status} onValueChange={(value) => onStatusChange(value as StatusFilter)} className="min-w-0 flex-1">
          <TabsList
            aria-label="광고 상태"
            className="no-scrollbar w-fit max-w-full justify-start overflow-x-auto rounded-[11px] group-data-horizontal/tabs:h-[34px]"
          >
            {STATUS_FILTERS.map(({ value }) => (
              <TabsTrigger key={value} value={value}>
                {value === "ALL" ? "전체" : <AdStatusLabel status={value} />}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline" size="icon" aria-label="정렬">
              <ListFilter />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-36">
            <DropdownMenuLabel>정렬</DropdownMenuLabel>
            <DropdownMenuRadioGroup value={sort} onValueChange={(value) => onSortChange(value as AdEventSort)}>
              {SORT_OPTIONS.map(({ value, label }) => (
                <DropdownMenuRadioItem key={value} value={value}>
                  {label}
                </DropdownMenuRadioItem>
              ))}
            </DropdownMenuRadioGroup>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      {/* 표는 목록 칸의 좌우 여백(20px) 밖까지 넓혀, 머리글 위·아래 선이 목록 칸을 끝에서 끝까지 가로지르게 함.
          대신 첫·마지막 칸 안쪽 여백을 20px로 둬 글자는 위 줄과 같은 선에 맞춤.
          테이블 영역만 스크롤. 고정 너비 열 합계(460px) + 광고 제목 최소 184px라 좁으면 가로 스크롤.
          영역 맨 아래 선은 after로 고정하고 table의 -mb-px로 1px 겹쳐, 끝까지 스크롤해도 마지막 행의 선과 두 줄이 되지 않음 */}
      <Table
        ref={tableRef}
        aria-busy={isLoading}
        containerClassName="isolate -mx-5 w-auto flex min-h-0 flex-1 flex-col overflow-auto after:sticky after:bottom-0 after:left-0 after:mt-auto after:h-px after:shrink-0 after:bg-border dark:after:bg-[color-mix(in_srgb,var(--background),white_10%)]"
        className={`min-w-161 -mb-px shrink-0 table-fixed [&_tr>*:first-child]:pl-5 [&_tr>*:last-child]:pr-5 transition-opacity ${isLoading ? "pointer-events-none opacity-50" : ""}`}
      >
        {/* 스크롤해도 머리글 고정. border-collapse에서 sticky 행의 border가 따라오지 않아 그림자로 구분선 표시.
            Safari는 thead의 그림자를 그리지 않으므로 th에 지정.
            Safari에서 머리글 위에 1px 미만의 틈이 생겨 뒤의 행이 비치므로, 위로 1px 배경색 그림자를 더해 덮음 */}
        <TableHeader className="sticky top-0 z-10 bg-background [&_th]:shadow-[inset_0_1px_0_var(--color-border),inset_0_-1px_0_var(--color-border),0_-1px_0_var(--color-background)] [&_tr]:border-b-0">
          <TableRow className="hover:bg-transparent">
            {COLUMNS.map(({ label, subLabel, className }) => (
              <TableHead key={label} className={className}>
                {label}
                {subLabel && <div className="text-xs font-normal text-muted-foreground">{subLabel}</div>}
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        {/* Safari는 행 선을 겹쳐 그려 다크의 반투명 테두리가 더 밝아지므로, 같은 밝기의 불투명한 색으로 지정.
            마지막 행에도 선을 넣음 (빈 목록 안내는 제외) */}
        <TableBody
          className={`dark:[&_tr]:border-[color-mix(in_srgb,var(--background),white_10%)] ${events.length > 0 ? "[&_tr:last-child]:border-b" : ""}`}
        >
          {events.length === 0 && !isLoading ? (
            <TableRow className="hover:bg-transparent">
              <TableCell
                colSpan={COLUMNS.length}
                className={`h-40 text-center ${hasError ? "text-destructive" : "text-muted-foreground"}`}
              >
                {hasError ? "광고 목록을 불러오지 못했습니다" : STATUS_FILTERS.find((f) => f.value === status)?.empty}
              </TableCell>
            </TableRow>
          ) : (
            events.map((event) => <AdTableRow key={event.eventId} event={event} onSelect={onSelect} />)
          )}
        </TableBody>
      </Table>

      <PagePagination currentPage={currentPage} totalPages={totalPages} onPageChange={onPageChange} />
    </section>
  );
}
