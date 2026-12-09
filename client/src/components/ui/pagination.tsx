import * as React from "react"
import { cn } from "cn"

import { Button } from "@/components/ui/button"
import { ChevronLeftIcon, ChevronRightIcon, MoreHorizontalIcon } from "lucide-react"

// shadcn radix-nova 기본을 바탕으로 수정: 24px 아이템, 활성 페이지는 채움(primary), 이전/다음은 아이콘만.
// 감싸는 바탕 상자 없이 버튼만 나란히 둠(목록 푸터 선이 영역을 나눔).
// 페이지 이동을 클라이언트 상태로 처리하므로 링크(<a>) 대신 버튼으로 렌더링
//
// <Pagination>
//   <PaginationContent>
//     <PaginationItem><PaginationPrevious onClick={...} /></PaginationItem>
//     <PaginationItem><PaginationLink onClick={...}>1</PaginationLink></PaginationItem>
//     <PaginationItem><PaginationEllipsis /></PaginationItem>
//     <PaginationItem><PaginationLink isActive>7</PaginationLink></PaginationItem>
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
      className={cn("flex items-center gap-1", className)}
      {...props}
    />
  )
}

// flex로 둬 버튼이 글자 줄에 얹히며 생기는 0.5px 틈을 없앰
function PaginationItem({ className, ...props }: React.ComponentProps<"li">) {
  return <li data-slot="pagination-item" className={cn("flex", className)} {...props} />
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
      className={className}
      {...props}
    />
  )
}

function PaginationPrevious({
  className,
  ...props
}: React.ComponentProps<typeof PaginationLink>) {
  return (
    <PaginationLink aria-label="이전 페이지" className={cn(className)} {...props}>
      <ChevronLeftIcon />
    </PaginationLink>
  )
}

function PaginationNext({
  className,
  ...props
}: React.ComponentProps<typeof PaginationLink>) {
  return (
    <PaginationLink aria-label="다음 페이지" className={cn(className)} {...props}>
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
      className={cn(
        "flex size-6 items-center justify-center [&_svg:not([class*='size-'])]:size-4",
        className
      )}
      {...props}
    >
      <MoreHorizontalIcon />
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
  PaginationPrevious,
}
