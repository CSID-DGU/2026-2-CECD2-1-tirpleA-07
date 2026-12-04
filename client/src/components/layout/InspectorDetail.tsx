"use client";

import AdDetail from "@/components/ads/AdDetail";
import ProductDetail from "@/components/products/ProductDetail";
import { InspectorTab, tabKey } from "@/contexts/InspectorContext";

/** 탭의 상세 내용. 넓은 화면의 패널과 좁은 화면의 모달이 함께 씀 */
export default function InspectorDetail({ tab }: { tab: InspectorTab }) {
  // key: 탭을 바꾸면 스크롤 위치·확대 상태 등을 새로 시작
  return tab.type === "product" ? (
    <ProductDetail key={tabKey(tab)} id={tab.id} />
  ) : (
    <AdDetail key={tabKey(tab)} eventId={tab.id} />
  );
}
