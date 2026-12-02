"use client";

import { useEffect, useRef } from "react";
import { X } from "lucide-react";

import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { InspectorTab, tabKey, useInspector } from "@/contexts/InspectorContext";
import { useProduct } from "@/hooks/use-product";

function ProductTabTitle({ id }: { id: number }) {
  const { product } = useProduct(id);
  return product ? <TabTitle>{product.name}</TabTitle> : null;
}

// 활성 탭에서만 진하게 (피그마: 접두어는 항상 muted, 이름은 활성 탭에서 foreground)
function TabTitle({ children }: { children: React.ReactNode }) {
  return (
    <span className="max-w-40 truncate in-data-[state=active]:text-foreground">{children}</span>
  );
}

function tabPrefix(tab: InspectorTab) {
  return tab.type === "product" ? `상품 #${tab.id}` : `광고 #${tab.id}`;
}

export default function InspectorTabs() {
  const { tabs, activeKey, setActive, close } = useInspector();
  const listRef = useRef<HTMLDivElement>(null);

  // 새로 열거나 활성화한 탭이 스크롤 영역 밖이면 보이게 스크롤.
  // 탭 이름은 조회 후에 채워져 탭 너비가 늦게 바뀌므로, 탭 크기가 바뀔 때도 다시 맞춤
  useEffect(() => {
    const list = listRef.current;
    if (!list || !activeKey) return;
    const reveal = () =>
      list
        .querySelector(`[data-tab-key="${activeKey}"]`)
        ?.scrollIntoView({ block: "nearest", inline: "nearest" });
    reveal();
    const observer = new ResizeObserver(reveal);
    list.querySelectorAll("[data-tab-key]").forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [activeKey, tabs.length]);

  return (
    <Tabs value={activeKey ?? ""} onValueChange={setActive} className="shrink-0 px-5 py-4">
      {/* 테두리(위아래 1px씩)만큼 높이를 36 → 38px로 늘려 안쪽 탭 높이를 유지.
          원본 높이가 group-data-horizontal/tabs 조건으로 걸려 있어 같은 조건으로 덮어씀.
          모서리는 11px (단계 값 lg 10px보다 테두리만큼 살짝 크게) */}
      <TabsList
        ref={listRef}
        className="no-scrollbar w-full justify-start overflow-x-auto rounded-[11px] border group-data-horizontal/tabs:h-[38px]"
      >
        {tabs.map((tab) => {
          const key = tabKey(tab);
          const prefix = tabPrefix(tab);
          return (
            <div key={key} data-tab-key={key} className="group/tab relative flex h-full shrink-0 items-center">
              <TabsTrigger
                value={key}
                className="pr-6"
                // 가운데 버튼 클릭으로 닫기
                onAuxClick={(e) => {
                  if (e.button === 1) {
                    e.preventDefault();
                    close(key);
                  }
                }}
              >
                {/* 트리거의 활성·hover 글자색(foreground)을 물려받지 않도록 직접 지정 */}
                <span className="text-muted-foreground">{prefix}</span>
                {tab.type === "product" ? <ProductTabTitle id={tab.id} /> : <TabTitle>{tab.productName}</TabTitle>}
              </TabsTrigger>
              {/* 트리거(button) 안에 버튼을 넣을 수 없어 형제로 두고 위에 겹침. 활성·hover 탭에서만 보임 */}
              <button
                type="button"
                aria-label={`${prefix} 탭 닫기`}
                onClick={() => close(key)}
                className="absolute right-1.5 flex size-4 items-center justify-center rounded-sm text-muted-foreground opacity-0 transition-opacity group-hover/tab:opacity-100 group-has-data-[state=active]/tab:opacity-100 hover:bg-foreground/10 hover:text-foreground focus-visible:opacity-100 focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none"
              >
                <X className="size-3" />
              </button>
            </div>
          );
        })}
      </TabsList>
    </Tabs>
  );
}
