"use client";

import InspectorPanel from "@/components/layout/InspectorPanel";
import InspectorTabs from "@/components/layout/InspectorTabs";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { useInspector } from "@/contexts/InspectorContext";

export default function InspectorLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { activeTab } = useInspector();

  return (
    <div className="flex h-full flex-col">
      {/* 상단바. 아래 두 칸(목록 / 상세 패널)과 같은 너비로 나눠, 왼쪽 칸에 사이드바 버튼, 오른쪽 칸에 상세 패널의 탭을 둠.
          아래 선은 탭이 있는 오른쪽 칸에만 그어, 왼쪽은 목록과 이어져 보이게 함.
          좁은 화면에서 상세 패널이 열려 목록이 가려지면 왼쪽 칸에도 선을 그어 탭 칸과 이어지게 함 */}
      <header className="flex h-11 shrink-0">
        {/* 버튼(28px) 안 아이콘(16px)의 왼쪽이 목록 제목과 같은 20px 선에 오도록 14px 여백 */}
        <div
          className={`flex items-center px-3.5 ${activeTab ? "shrink-0 border-b lg:min-w-88 lg:flex-1 lg:border-b-0" : "min-w-0 flex-1"}`}
        >
          <SidebarTrigger />
        </div>
        <div
          className={`min-w-0 border-b lg:w-100 lg:shrink-0 lg:border-l ${activeTab ? "flex-1 lg:flex-none" : "hidden lg:block"}`}
        >
          {activeTab && <InspectorTabs />}
        </div>
      </header>

      <div className="flex min-h-0 flex-1">
        <div className={`min-w-88 h-full overflow-auto ${activeTab ? "hidden lg:block lg:flex-1" : "flex-1"}`}>
          {children}
        </div>
        <InspectorPanel />
      </div>
    </div>
  );
}
