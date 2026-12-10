"use client";

import { createContext, useContext, useMemo, useReducer, ReactNode } from "react";

// 상세 패널에 열린 탭. id만 들고 패널이 조회함. 광고의 id는 이벤트 id.
// 광고의 상품명은 이벤트 시점의 값이라 바뀌지 않으므로 탭 이름용으로 함께 저장함
export type InspectorTab =
  | { type: "product"; id: number }
  | { type: "ad"; id: number; productName: string };

export const tabKey = (tab: Pick<InspectorTab, "type" | "id">) => `${tab.type}:${tab.id}`;

// activeKey가 null이면 선택된 탭이 없음. 탭이 남아 있어도 null일 수 있음
// (좁은 화면에서 상세 모달을 닫으면 탭은 두고 선택만 해제함)
type TabsState = { tabs: InspectorTab[]; activeKey: string | null };

type TabsAction =
  | { type: "open"; tab: InspectorTab }
  | { type: "close"; key: string }
  | { type: "activate"; key: string }
  | { type: "deactivate" };

function tabsReducer(state: TabsState, action: TabsAction): TabsState {
  switch (action.type) {
    case "open": {
      const key = tabKey(action.tab);
      const exists = state.tabs.some((t) => tabKey(t) === key);
      const tabs = exists
        ? state.tabs.map((t) => (tabKey(t) === key ? action.tab : t))
        : [...state.tabs, action.tab];
      return { tabs, activeKey: key };
    }
    case "close": {
      const index = state.tabs.findIndex((t) => tabKey(t) === action.key);
      if (index === -1) return state;
      const tabs = state.tabs.filter((_, i) => i !== index);
      if (state.activeKey !== action.key) return { ...state, tabs };
      // 활성 탭을 닫으면 오른쪽 탭, 없으면 왼쪽 탭을 활성화
      const neighbor = tabs[index] ?? tabs[index - 1];
      return { tabs, activeKey: neighbor ? tabKey(neighbor) : null };
    }
    case "activate":
      return state.tabs.some((t) => tabKey(t) === action.key)
        ? { ...state, activeKey: action.key }
        : state;
    case "deactivate":
      return state.activeKey === null ? state : { ...state, activeKey: null };
  }
}

interface InspectorContextType {
  tabs: InspectorTab[];
  activeTab: InspectorTab | null;
  activeKey: string | null;
  /** 이미 열린 탭이면 활성화, 없으면 끝에 추가하고 활성화 */
  open: (tab: InspectorTab) => void;
  /** 탭을 닫고, 활성 탭이었으면 옆 탭(오른쪽 우선)을 활성화 */
  close: (key: string) => void;
  setActive: (key: string) => void;
  /** 탭은 그대로 두고 선택만 해제 */
  deactivate: () => void;
}

const InspectorContext = createContext<InspectorContextType | null>(null);

export function InspectorProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(tabsReducer, { tabs: [], activeKey: null });

  const value = useMemo<InspectorContextType>(
    () => ({
      tabs: state.tabs,
      activeKey: state.activeKey,
      activeTab: state.tabs.find((t) => tabKey(t) === state.activeKey) ?? null,
      open: (tab) => dispatch({ type: "open", tab }),
      close: (key) => dispatch({ type: "close", key }),
      setActive: (key) => dispatch({ type: "activate", key }),
      deactivate: () => dispatch({ type: "deactivate" }),
    }),
    [state]
  );

  return <InspectorContext.Provider value={value}>{children}</InspectorContext.Provider>;
}

export function useInspector() {
  const ctx = useContext(InspectorContext);
  if (!ctx) throw new Error("useInspector must be used within InspectorProvider");
  return ctx;
}
