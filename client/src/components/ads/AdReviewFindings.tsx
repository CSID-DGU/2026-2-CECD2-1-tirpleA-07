"use client";

import { createContext, useContext, useId, useState } from "react";

import { HoverCard, HoverCardContent, HoverCardTrigger } from "@/components/ui/hover-card";
import { ReviewFinding, splitByFindings } from "@/lib/reviewFindings";

type FindingsContextValue = {
  findings: ReviewFinding[];
  /** 마우스를 올린 각주 번호. 본문의 강조와 목록의 항목을 함께 진하게 함 */
  active: number[];
  setActive: React.Dispatch<React.SetStateAction<number[]>>;
  itemId: (number: number) => string;
};

const FindingsContext = createContext<FindingsContextValue | null>(null);

/** 본문 강조와 지적 목록이 각주 번호와 마우스 오버 상태를 공유하는 영역 */
export function ReviewFindingsProvider({
  findings,
  children,
}: {
  findings: ReviewFinding[];
  children: React.ReactNode;
}) {
  const id = useId();
  const [active, setActive] = useState<number[]>([]);
  return (
    <FindingsContext value={{ findings, active, setActive, itemId: (number) => `${id}-${number}` }}>
      {children}
    </FindingsContext>
  );
}

function useFindings() {
  const context = useContext(FindingsContext);
  if (!context) throw new Error("ReviewFindingsProvider 안에서 사용해야 합니다");
  return context;
}

// 마우스를 올리면 떠 있는 카드로 사유를 보여줌. 같은 내용이 아래 목록에도 있어 터치·키보드로도 볼 수 있음
function ReasonCard({ numbers, children }: { numbers: number[]; children: React.ReactNode }) {
  const { findings, setActive } = useFindings();
  // 카드는 조금 늦게 닫히므로, 그 사이 다른 항목으로 옮겨 갔으면 그 강조를 지우지 않음
  const handleOpenChange = (open: boolean) =>
    setActive((prev) => (open ? numbers : prev.join() === numbers.join() ? [] : prev));
  return (
    <HoverCard openDelay={100} closeDelay={100} onOpenChange={handleOpenChange}>
      <HoverCardTrigger asChild>{children}</HoverCardTrigger>
      <HoverCardContent side="top" collisionPadding={12} className="flex w-80 flex-col gap-2">
        {findings
          .filter(({ number }) => numbers.includes(number))
          .map(({ number, reason }) => (
            <div key={number} className="flex gap-2">
              <span className="font-medium text-warning tabular-nums">{number}</span>
              <p>{reason}</p>
            </div>
          ))}
      </HoverCardContent>
    </HoverCard>
  );
}

// 강조색은 심의 반려 카드와 같은 계열. 라이트의 본문은 회색 배경 위라 옅은 배경색(50) 대신 테두리색(200)을 씀
/** 심의에서 지적된 문구를 강조하고 각주를 붙인 글 */
export function HighlightedText({ text }: { text: string }) {
  const { findings, active, itemId } = useFindings();

  const showItem = (number: number) => {
    const item = document.getElementById(itemId(number));
    item?.scrollIntoView({ block: "nearest", behavior: "smooth" });
    item?.focus({ preventScroll: true });
  };

  return splitByFindings(text, findings).map((segment, i) => (
    <span key={i}>
      {segment.numbers.length ? (
        <ReasonCard numbers={segment.numbers}>
          <mark
            className={`cursor-help text-inherit underline decoration-warning/60 underline-offset-4 transition-colors ${
              segment.numbers.some((number) => active.includes(number))
                ? "bg-amber-200 dark:bg-amber-400/30"
                : "bg-amber-200/50 dark:bg-amber-400/15"
            }`}
          >
            {segment.text}
          </mark>
        </ReasonCard>
      ) : (
        segment.text
      )}
      {segment.footnotes.map((number) => (
        <ReasonCard key={number} numbers={[number]}>
          <button
            type="button"
            aria-label={`발견된 문제 ${number}번으로 이동`}
            className="cursor-pointer rounded-sm px-0.5 align-super text-[11px] leading-none font-medium text-warning tabular-nums outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
            onClick={() => showItem(number)}
          >
            {number}
          </button>
        </ReasonCard>
      ))}
    </span>
  ));
}

/** 발견된 문제 목록. 본문에서 찾지 못한 문구의 사유도 여기에는 나옴 */
export function ReviewFindingList() {
  const { findings, active, setActive, itemId } = useFindings();
  return (
    <section className="flex flex-col gap-2 text-sm">
      <h4 className="font-medium">
        발견된 문제 <span className="text-muted-foreground tabular-nums">{findings.length}</span>
      </h4>
      <ol className="flex flex-col overflow-hidden rounded-xl border">
        {findings.map(({ number, reason, phrases }) => (
          <li
            key={number}
            id={itemId(number)}
            tabIndex={-1}
            onMouseEnter={() => setActive([number])}
            onMouseLeave={() => setActive([])}
            className={`flex gap-2 p-3 transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:ring-inset ${
              active.includes(number) ? "bg-amber-50 dark:bg-amber-400/10" : ""
            }`}
          >
            <span className="font-medium text-warning tabular-nums">{number}</span>
            <div className="flex min-w-0 flex-col gap-0.5">
              {!!phrases.length && <p className="break-words">{phrases.map((phrase) => `“${phrase}”`).join(", ")}</p>}
              <p className="text-muted-foreground">{reason}</p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
