"use client";

import { ChevronLeft, ChevronRight, X } from "lucide-react";

import InspectorDetail from "@/components/layout/InspectorDetail";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { tabKey, useInspector } from "@/contexts/InspectorContext";

/**
 * 좁은 화면의 상세 모달. 선택된 탭이 있으면 열림.
 * 탭 목록 대신 이전/다음(탭 순서) 버튼을 두고, 닫으면 탭은 그대로 두고 선택만 해제함.
 * instant: 넓은 화면에서 창을 줄여 패널이 모달로 바뀔 때는 들어오는 애니메이션 없이 바로 보여 줌
 */
export default function InspectorSheet({ instant }: { instant: boolean }) {
  const { tabs, activeTab, activeKey, setActive, deactivate } = useInspector();

  const index = tabs.findIndex((t) => tabKey(t) === activeKey);
  const prev = index > 0 ? tabs[index - 1] : undefined;
  const next = index !== -1 ? tabs[index + 1] : undefined;

  return (
    <Sheet open={!!activeTab} onOpenChange={(open) => !open && deactivate()}>
      <SheetContent
        showCloseButton={false}
        aria-describedby={undefined}
        // 모바일은 화면 전체, 태블릿(640px~)은 넓은 화면의 패널과 같은 400px
        className={`gap-0 bg-background p-0 data-[side=right]:w-full data-[side=right]:sm:max-w-100 ${
          instant ? "data-open:animate-none" : ""
        }`}
      >
        {/* 상단바와 같은 44px 높이. 버튼 안 아이콘의 왼쪽이 본문 20px 선에 오도록 14px 여백 */}
        <header className="flex h-11 shrink-0 items-center gap-1 border-b px-3.5">
          <SheetTitle className="sr-only">
            {activeTab?.type === "ad" ? "광고 상세" : "상품 상세"}
          </SheetTitle>
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label="이전 탭"
            disabled={!prev}
            onClick={() => prev && setActive(tabKey(prev))}
          >
            <ChevronLeft />
          </Button>
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label="다음 탭"
            disabled={!next}
            onClick={() => next && setActive(tabKey(next))}
          >
            <ChevronRight />
          </Button>
          <Button variant="ghost" size="icon-sm" aria-label="닫기" className="ml-auto" onClick={deactivate}>
            <X />
          </Button>
        </header>
        {activeTab && <InspectorDetail tab={activeTab} />}
      </SheetContent>
    </Sheet>
  );
}
