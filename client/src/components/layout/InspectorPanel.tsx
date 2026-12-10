"use client";

import InspectorDetail from "@/components/layout/InspectorDetail";
import { useInspector } from "@/contexts/InspectorContext";

/** 넓은 화면의 오른쪽 상세 패널. 너비는 레이아웃이 정한 --inspector-w(끌어서 조절). 선택된 탭이 없으면(탭은 남아 있을 수 있음) 빈 상태를 보여 줌 */
export default function InspectorPanel() {
  const { activeTab } = useInspector();

  return (
    <div className="flex h-full w-(--inspector-w) shrink-0 flex-col border-l">
      {activeTab ? (
        <InspectorDetail tab={activeTab} />
      ) : (
        <div className="flex h-full items-center justify-center">
          <p className="text-sm text-muted-foreground">선택된 항목이 없습니다</p>
        </div>
      )}
    </div>
  );
}
