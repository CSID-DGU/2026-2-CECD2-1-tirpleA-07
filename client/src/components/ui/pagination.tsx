import * as React from "react"
import { cn } from "cn"

import { Button } from "@/components/ui/button"
import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react"

// 피그마 기준으로 수정: 24px 아이템, 활성 페이지 채움(default), 번호를 감싸는 보더 박스(PaginationPages),
// 이전/다음은 아이콘만 표시. 페이지 이동을 클라이언트 상태로 처리하므로 링크(<a>) 대신 버튼으로 렌더링
//
// <Pagination>
//   <PaginationContent>
//     <PaginationItem><PaginationPrevious onClick={...} /></PaginationItem>
//     <PaginationItem>
//       <PaginationPages>
//         <PaginationItem><PaginationLink onClick={...}>1</PaginationLink></PaginationItem>
//         <PaginationItem><PaginationEllipsis /></PaginationItem>
//         <PaginationItem><PaginationLink isActive>7</PaginationLink></PaginationItem>
//       </PaginationPages>
//     </PaginationItem>
//     <PaginationItem><PaginationNext onClick={...} /></PaginationItem>
//   </PaginationContent>
// </Pagination>

function Pagination({ className, ...props }: React.ComponentProps<"nav">) {
  return (
    <nav
      role="navigation"
      aria-label="pagination"
      data-slot="pagination"
      className={cn("mx-auto flex w-full justify-center", className)}
      {...props}
    />
  )
}

function PaginationContent({
  className,
  ...props
}: React.ComponentProps<"ul">) {
  return (
    <ul
      data-slot="pagination-content"
      className={cn("flex items-center gap-0.5", className)}
      {...props}
    />
  )
}

function PaginationPages({ className, ...props }: React.ComponentProps<"ul">) {
  return (
    <ul
      data-slot="pagination-pages"
      className={cn("flex items-center gap-1 rounded-lg border p-1", className)}
      {...props}
    />
  )
}

function PaginationItem({ ...props }: React.ComponentProps<"li">) {
  return <li data-slot="pagination-item" {...props} />
}

type PaginationLinkProps = {
  isActive?: boolean
} & Pick<React.ComponentProps<typeof Button>, "size"> &
  React.ComponentProps<"button">

function PaginationLink({
  className,
  isActive,
  size = "icon-xs",
  ...props
}: PaginationLinkProps) {
  return (
    <Button
      type="button"
      variant={isActive ? "default" : "ghost"}
      size={size}
      aria-current={isActive ? "page" : undefined}
      data-slot="pagination-link"
      data-active={isActive}
      className={cn("text-sm font-normal", className)}
      {...props}
    />
  )
}

function PaginationPrevious({
  className,
  ...props
}: React.ComponentProps<typeof PaginationLink>) {
  return (
    <PaginationLink
      aria-label="이전 페이지"
      className={cn("[&_svg:not([class*='size-'])]:size-5", className)}
      {...props}
    >
      <ChevronLeftIcon />
    </PaginationLink>
  )
}

function PaginationNext({
  className,
  ...props
}: React.ComponentProps<typeof PaginationLink>) {
  return (
    <PaginationLink
      aria-label="다음 페이지"
      className={cn("[&_svg:not([class*='size-'])]:size-5", className)}
      {...props}
    >
      <ChevronRightIcon />
    </PaginationLink>
  )
}

function PaginationEllipsis({
  className,
  ...props
}: React.ComponentProps<"span">) {
  return (
    <span
      aria-hidden
      data-slot="pagination-ellipsis"
      className={cn("flex size-6 items-center justify-center text-sm", className)}
      {...props}
    >
      ...
      <span className="sr-only">페이지 더 있음</span>
    </span>
  )
}

export {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPages,
  PaginationPrevious,
}
