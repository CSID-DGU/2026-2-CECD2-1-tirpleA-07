"use client";

import { useState } from "react";

import InspectorPanel from "@/components/layout/InspectorPanel";
import InspectorSheet from "@/components/layout/InspectorSheet";
import InspectorTabs from "@/components/layout/InspectorTabs";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { useInspector } from "@/contexts/InspectorContext";
import { useMediaQuery } from "@/hooks/use-media-query";

export default function InspectorLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { tabs, activeKey } = useInspector();
  // lg(1024px) 이상은 목록 옆에 상세 패널, 그보다 좁으면 목록 위에 뜨는 모달
  const isDesktop = useMediaQuery("(min-width: 64rem)", true);

  // 창을 줄여 패널이 모달로 바뀔 때는 애니메이션 없이 바로 보여 줌.
  // 선택이 없던 상태에서 새로 열 때(행 클릭 등)만 애니메이션을 다시 켬
  const [instant, setInstant] = useState(false);
  const [prevDesktop, setPrevDesktop] = useState(isDesktop);
  const [prevKey, setPrevKey] = useState(activeKey);
  if (prevDesktop !== isDesktop) {
    setPrevDesktop(isDesktop);
    if (!isDesktop) setInstant(true);
  }
  if (prevKey !== activeKey) {
    setPrevKey(activeKey);
    if (prevKey === null) setInstant(false);
  }

  return (
    <div className="flex h-full flex-col">
      {/* 상단바. 아래 두 칸(목록 / 상세 패널)과 같은 너비로 나눠, 왼쪽 칸에 사이드바 버튼, 오른쪽 칸에 상세 패널의 탭을 둠.
          아래 선은 탭이 있는 오른쪽 칸에만 그어, 왼쪽은 목록과 이어져 보이게 함. 좁은 화면에는 탭 칸이 없음 */}
      <header className="flex h-11 shrink-0">
        {/* 버튼(28px) 안 아이콘(16px)의 왼쪽이 목록 제목과 같은 20px 선에 오도록 14px 여백 */}
        <div className="flex min-w-0 flex-1 items-center px-3.5">
          <SidebarTrigger />
        </div>
        {isDesktop && (
          <div className="w-100 min-w-0 shrink-0 border-b border-l">
            {tabs.length > 0 && <InspectorTabs />}
          </div>
        )}
      </header>

      <div className="flex min-h-0 flex-1">
        <div className="min-w-88 h-full flex-1 overflow-auto">{children}</div>
        {isDesktop && <InspectorPanel />}
      </div>

      {!isDesktop && <InspectorSheet instant={instant} />}
    </div>
  );
}
