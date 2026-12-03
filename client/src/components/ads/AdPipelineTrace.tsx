import { Circle, CircleCheck, CircleX, LoaderCircle, ShieldAlert } from "lucide-react";

import {
  Trace,
  TraceCollapsible,
  TraceCollapsibleContent,
  TraceCollapsibleTrigger,
  TraceDescription,
  TraceIcon,
  TraceLine,
  TraceTitle,
} from "@/components/ui/trace";
import { getPipelineSteps, parseLocalDateTime, PipelineStep, StepStatus } from "@/lib/adPipeline";
import { AdEventDetail } from "@/types/adEvent";
import { AdRetryButton } from "./AdRetryButton";

const pad = (n: number) => String(n).padStart(2, "0");
const formatTime = (d: Date) => `${pad(d.getHours())}:${pad(d.getMinutes())}`;
const isSameDay = (a: Date, b: Date) => a.toDateString() === b.toDateString();

const STEP_ICON: Record<StepStatus, React.ReactNode> = {
  done: <CircleCheck />,
  running: <LoaderCircle className="animate-spin" />,
  error: <CircleX />,
  rejected: <ShieldAlert />,
  pending: <Circle />,
};

function stepTime(step: PipelineStep, eventDate: Date | null) {
  if (!step.at) return step.status === "pending" ? "—" : null;
  return eventDate && isSameDay(step.at, eventDate)
    ? formatTime(step.at)
    : `${pad(step.at.getMonth() + 1)}.${pad(step.at.getDate())} ${formatTime(step.at)}`;
}

// trace의 status는 running·error·pending만 있어 반려는 status 없이 색을 직접 지정.
// 펼침 버튼 hover 시 글자를 진하게 하는 원본 규칙도 덮어써 실패(빨강)처럼 색을 유지
const lineStatus = (step: PipelineStep) =>
  step.status === "done" || step.status === "rejected" ? undefined : step.status;
const REJECTED_LINE = "text-warning in-[a:hover,button:hover]:text-warning";
const lineClass = (step: PipelineStep, extra?: string) =>
  [step.status === "rejected" ? REJECTED_LINE : "", extra ?? ""].join(" ").trim() || undefined;

// 시각은 줄 오른쪽 끝 정렬, 글자색은 줄 상태(완료·실패·대기)를 따라감
function StepTime({ time }: { time: string | null }) {
  if (!time) return null;
  return <TraceDescription className="ml-auto text-inherit">{time}</TraceDescription>;
}

// trace 원본 그대로 쓰고, 시각만 줄 오른쪽 끝에 정렬
function StepLine({ step, time }: { step: PipelineStep; time?: string | null }) {
  return (
    <TraceLine status={lineStatus(step)} className={lineClass(step, time !== undefined ? "w-full" : undefined)}>
      <TraceIcon>{STEP_ICON[step.status]}</TraceIcon>
      <TraceTitle>{step.label}</TraceTitle>
      {time !== undefined && <StepTime time={time} />}
    </TraceLine>
  );
}

/**
 * 광고 파이프라인 단계 목록. 실패·반려 단계는 펼쳐서 사유와 재시도 버튼을 볼 수 있음.
 * 반려 사유를 다른 곳에서 보여주는 화면에서는 hideReviewReason으로 반려 단계를 펼치지 않게 함
 */
export function AdPipelineTrace({
  event,
  onRetried,
  hideReviewReason = false,
}: {
  event: AdEventDetail;
  onRetried: () => void;
  hideReviewReason?: boolean;
}) {
  const eventDate = parseLocalDateTime(event.createdAt);
  return (
    // trace는 놓이는 영역에서 글자 크기를 정하는 전제 (단계 줄만 자체 text-sm).
    // 펼친 사유도 단계와 같은 14px이 되도록 영역에 text-sm 지정
    <Trace className="text-sm">
      {getPipelineSteps(event).map((step) => {
        const time = stepTime(step, eventDate);
        if (!step.detail || (hideReviewReason && step.status === "rejected"))
          return <StepLine key={step.key} step={step} time={time} />;
        // 실패·반려 단계는 눌러서 사유를 펼침.
        // 펼침 버튼은 안의 내용 맨 뒤에 화살표를 붙이므로, 시각은 버튼 밖에 두어
        // 화살표가 원본처럼 항목 이름 바로 뒤에 오고 시각 정렬도 다른 줄과 맞게 함
        return (
          <TraceCollapsible key={step.key}>
            <div className="flex items-center">
              {/* 화살표 아이콘은 버튼 글자색을 따르므로 반려일 때 버튼 색도 지정 */}
              <TraceCollapsibleTrigger
                className={step.status === "rejected" ? "text-warning hover:text-warning" : undefined}
              >
                <StepLine step={step} />
              </TraceCollapsibleTrigger>
              <TraceLine status={lineStatus(step)} className={lineClass(step, "ml-auto")}>
                <StepTime time={time} />
              </TraceLine>
            </div>
            <TraceCollapsibleContent>
              <p>{step.detail}</p>
              {/* 실패(FAILED) 이벤트의 실패 단계에만. 심의 반려는 종료 상태라 재시도 대상이 아님 */}
              {step.status === "error" && event.status === "FAILED" && (
                <AdRetryButton event={event} onRetried={onRetried} />
              )}
            </TraceCollapsibleContent>
          </TraceCollapsible>
        );
      })}
    </Trace>
  );
}
