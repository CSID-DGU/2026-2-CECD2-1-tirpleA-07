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

// 활성 탭에서만 진하게. 접두어도 같은 색을 써서, 탭이 줄어 접두어만 남아도 활성 탭을 알아볼 수 있게 함
function TabTitle({ children }: { children: React.ReactNode }) {
  return <span className="min-w-0 truncate in-data-[state=active]:text-foreground">{children}</span>;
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
      {/* 테두리(위아래 1px씩)만큼 높이를 32 → 34px로 늘려 안쪽 탭 높이를 유지.
          원본 높이가 group-data-horizontal/tabs 조건으로 걸려 있어 같은 조건으로 덮어씀.
          모서리는 11px (단계 값 lg 10px보다 테두리만큼 살짝 크게) */}
      <TabsList
        ref={listRef}
        className="no-scrollbar w-full justify-start overflow-x-auto rounded-[11px] border group-data-horizontal/tabs:h-[34px]"
      >
        {tabs.map((tab) => {
          const key = tabKey(tab);
          const prefix = tabPrefix(tab);
          return (
            // 내용만큼의 너비(최대 224px)에서 시작해, 공간이 모자라면 줄어듦. 최소 너비는 접두어까지
            <div key={key} data-tab-key={key} className="group/tab relative flex h-full max-w-56 min-w-min items-center">
              <TabsTrigger
                value={key}
                className="min-w-0 flex-1 justify-start"
                // 가운데 버튼 클릭으로 닫기
                onAuxClick={(e) => {
                  if (e.button === 1) {
                    e.preventDefault();
                    close(key);
                  }
                }}
              >
                {/* 닫기 버튼이 보일 때(마우스를 올리거나 키보드로 버튼에 갔을 때)만 그 아래 글자를 흐리게 가림
                    (버튼 16px + 오른쪽 여백 6px - 트리거 여백 6px). 탭을 눌러 포커스가 트리거에 있을 때는 걸지 않음 */}
                {/* 이름 칸(minmax(0, auto))은 최소 너비에 들어가지 않아, 줄어들 때 이름부터 사라지고 접두어는 남음 */}
                <span className="grid min-w-0 flex-1 grid-cols-[auto_minmax(0,auto)] items-center justify-start gap-1 group-has-[[data-tab-close]:focus-visible]/tab:mask-[linear-gradient(to_left,transparent_16px,#000_26px)] group-hover/tab:mask-[linear-gradient(to_left,transparent_16px,#000_26px)]">
                  <span className="shrink-0">{prefix}</span>
                  {tab.type === "product" ? <ProductTabTitle id={tab.id} /> : <TabTitle>{tab.productName}</TabTitle>}
                </span>
              </TabsTrigger>
              {/* 트리거(button) 안에 버튼을 넣을 수 없어 형제로 두고 위에 겹침. 마우스를 올린 탭에서만 보여 자리를 차지하지 않음 */}
              <button
                type="button"
                data-tab-close
                aria-label={`${prefix} 탭 닫기`}
                onClick={() => close(key)}
                className="absolute right-1.5 flex size-4 items-center justify-center rounded-sm text-muted-foreground opacity-0 transition-opacity group-hover/tab:opacity-100 hover:bg-foreground/10 hover:text-foreground focus-visible:opacity-100 focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none"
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
