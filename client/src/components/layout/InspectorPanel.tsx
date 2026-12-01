"use client";

import AdDetail from "@/components/ads/AdDetail";
import InspectorTabs from "@/components/layout/InspectorTabs";
import ProductDetail from "@/components/products/ProductDetail";
import { tabKey, useInspector } from "@/contexts/InspectorContext";

export default function InspectorPanel() {
  const { activeTab } = useInspector();

  return (
    <div
      className={`min-w-88 h-full flex flex-col lg:w-100 lg:shrink-0 lg:border-l ${
        activeTab ? "flex-1 lg:flex-none" : "hidden lg:flex"
      }`}
    >
      {!activeTab ? (
        <div className="flex h-full items-center justify-center">
          <p className="text-sm text-muted-foreground">선택된 항목이 없습니다</p>
        </div>
      ) : (
        <>
          <InspectorTabs />
          {/* key: 탭을 바꾸면 스크롤 위치·확대 상태 등을 새로 시작 */}
          {activeTab.type === "product" ? (
            <ProductDetail key={tabKey(activeTab)} id={activeTab.id} />
          ) : (
            // TODO: 광고 탭은 다음 범위에서 새 디자인으로 교체
            <AdDetail key={tabKey(activeTab)} ad={activeTab.ad} />
          )}
        </>
      )}
    </div>
  );
}
