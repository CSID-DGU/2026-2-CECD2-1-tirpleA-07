"use client";

import React, { useEffect, useRef, useState } from "react";
import { ListFilter, Plus, Search, X } from "lucide-react";

import { ListFooter } from "@/components/common/ListFooter";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@/components/ui/input-group";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { LABELS } from "@/constants/labels";
import { SortType } from "@/services/productService";
import { Product } from "@/types/product";
import { ProductTableRow } from "./ProductTableRow";

const SORT_OPTIONS: { value: SortType; label: string }[] = [
  { value: "CREATED_AT_DESC", label: "최근 등록 순" },
  { value: "PRICE_ASC", label: "가격 낮은 순" },
  { value: "PRICE_DESC", label: "가격 높은 순" },
  { value: "NAME_ASC", label: "가나다 순" },
  { value: "QUANTITY_DESC", label: "수량 많은 순" },
];

const COLUMNS: { label: string; className?: string }[] = [
  { label: "상품 명", className: "@2xl:w-50" }, // 썸네일 + 상품명 + #ID
  // 표가 좁으면(672px 미만) 숨기고, 넓으면 남는 너비를 모두 차지함
  { label: "상품 설명", className: "hidden @2xl:table-cell" },
  { label: "카테고리", className: "w-24" },
  { label: "가격", className: "w-28 text-right" },
  { label: "수량", className: "w-20 text-right" },
];

interface ProductTableProps {
  products: Product[];
  onSelect: (id: number) => void;
  onAddNew: () => void;
  currentPage: number;
  totalPages: number;
  totalElements: number;
  onPageChange: (page: number) => void;
  searchTerm: string;
  onSearch: (term: string) => void;
  sortType: SortType;
  onSortChange: (sort: SortType) => void;
  isLoading?: boolean;
  error?: string | null;
}

export default function ProductTable({
  products,
  onSelect,
  onAddNew,
  currentPage,
  totalPages,
  totalElements,
  onPageChange,
  searchTerm,
  onSearch,
  sortType,
  onSortChange,
  isLoading = false,
  error = null,
}: ProductTableProps) {
  const [localSearchTerm, setLocalSearchTerm] = useState(searchTerm);
  const [isComposing, setIsComposing] = useState(false);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const tableRef = useRef<HTMLTableElement>(null);

  // 페이지·정렬·검색어가 바뀌면 테이블 스크롤을 맨 위로 (스크롤 컨테이너는 table의 부모 div)
  useEffect(() => {
    tableRef.current?.parentElement?.scrollTo({ top: 0 });
  }, [currentPage, sortType, searchTerm]);

  useEffect(() => {
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, []);

  const scheduleSearch = (value: string) => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => onSearch(value), 300);
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setLocalSearchTerm(value);
    if (!isComposing) scheduleSearch(value);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      if (debounceRef.current) clearTimeout(debounceRef.current);
      onSearch(localSearchTerm);
    }
  };

  const handleCompositionEnd = (e: React.CompositionEvent<HTMLInputElement>) => {
    setIsComposing(false);
    scheduleSearch(e.currentTarget.value);
  };

  const handleClear = () => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    setLocalSearchTerm("");
    onSearch("");
  };

  return (
    // 위쪽 여백 16px로 제목이 상단바와 붙어 보이지 않게 함. 상단바 왼쪽에는 선이 없어, 사이드바 버튼과 제목이 하나의 머리 영역으로 이어져 보임
    <section className="flex h-full flex-col gap-3 px-5 pt-4">
      <header className="flex items-center gap-3">
        <h1 className="flex-1 truncate text-2xl font-medium">{LABELS.products.nav}</h1>

        <Button onClick={onAddNew}>
          <Plus data-icon="inline-start" />
          새 상품 추가
        </Button>
      </header>

      <div className="flex items-center gap-3">
        <InputGroup variant="filled">
          <InputGroupAddon>
            <Search />
          </InputGroupAddon>
          <InputGroupInput
            type="search"
            placeholder="검색어를 입력해주세요"
            aria-label="상품 검색"
            value={localSearchTerm}
            onChange={handleChange}
            onKeyDown={handleKeyDown}
            onCompositionStart={() => setIsComposing(true)}
            onCompositionEnd={handleCompositionEnd}
          />
          {localSearchTerm && (
            <InputGroupAddon align="inline-end">
              <InputGroupButton size="icon-xs" aria-label="검색어 지우기" onClick={handleClear}>
                <X />
              </InputGroupButton>
            </InputGroupAddon>
          )}
        </InputGroup>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline" size="icon" aria-label="정렬">
              <ListFilter />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-36">
            <DropdownMenuLabel>정렬</DropdownMenuLabel>
            <DropdownMenuRadioGroup
              value={sortType}
              onValueChange={(value) => onSortChange(value as SortType)}
            >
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
          테이블 영역만 스크롤. 고정 너비 열 합계(288px) + 상품 명 최소 192px라 좁으면 가로 스크롤.
          영역 아래 선은 스크롤 밖의 푸터 위 테두리로 그려 바운스 때도 움직이지 않음.
          영역을 -mb-px로 푸터 아래 1px 파고들게 해, 끝까지 스크롤하면 마지막 행의 선이 푸터 선에 가려 한 줄로 보임 */}
      <Table
        ref={tableRef}
        aria-busy={isLoading}
        containerClassName="isolate -mx-5 -mb-px w-auto @container flex min-h-0 flex-1 flex-col overflow-auto"
        className={`min-w-120 shrink-0 table-fixed [&_tr>*:first-child]:pl-5 [&_tr>*:last-child]:pr-5 transition-opacity ${isLoading ? "pointer-events-none opacity-50" : ""}`}
      >
        {/* 스크롤해도 머리글 고정. border-collapse에서 sticky 행의 border가 따라오지 않아 그림자로 구분선 표시.
            Safari는 thead의 그림자를 그리지 않으므로 th에 지정.
            Safari에서 머리글 위에 1px 미만의 틈이 생겨 뒤의 행이 비치므로, 위로 1px 배경색 그림자를 더해 덮음 */}
        <TableHeader className="sticky top-0 z-10 bg-background [&_th]:shadow-[inset_0_1px_0_var(--color-border),inset_0_-1px_0_var(--color-border),0_-1px_0_var(--color-background)] [&_tr]:border-b-0">
          <TableRow className="hover:bg-transparent">
            {COLUMNS.map(({ label, className }) => (
              <TableHead key={label} className={className}>
                {label}
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        {/* Safari는 행 선을 겹쳐 그려 다크의 반투명 테두리가 더 밝아지므로, 같은 밝기의 불투명한 색으로 지정.
            마지막 행에도 선을 넣음 (빈 목록 안내는 제외) */}
        <TableBody
          className={`dark:[&_tr]:border-[color-mix(in_srgb,var(--background),white_10%)] ${products.length > 0 ? "[&_tr:last-child]:border-b" : ""}`}
        >
          {products.length === 0 && !isLoading ? (
            <TableRow className="hover:bg-transparent">
              {/* 상품 설명 열이 숨겨지면 colSpan도 하나 줄여야 머리글 너비가 틀어지지 않아, 둘 중 하나만 표시 */}
              {[
                { colSpan: COLUMNS.length - 1, className: "@2xl:hidden" },
                { colSpan: COLUMNS.length, className: "hidden @2xl:table-cell" },
              ].map(({ colSpan, className }) => (
                <TableCell
                  key={colSpan}
                  colSpan={colSpan}
                  className={`h-40 text-center ${error ? "text-destructive" : "text-muted-foreground"} ${className}`}
                >
                  {error ?? "상품이 없습니다"}
                </TableCell>
              ))}
            </TableRow>
          ) : (
            products.map((product) => (
              <ProductTableRow
                key={product.id}
                product={product}
                onSelect={onSelect}
              />
            ))
          )}
        </TableBody>
      </Table>

      <ListFooter
        totalCount={error ? null : totalElements}
        currentPage={currentPage}
        totalPages={totalPages}
        onPageChange={onPageChange}
      />
    </section>
  );
}
