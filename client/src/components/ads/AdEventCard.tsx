import { ArrowRight, BadgePercent, Circle, CircleCheck, CircleX, ImageIcon, LoaderCircle, Sparkles } from "lucide-react";

import { Badge } from "@/components/ui/badge";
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
import {
  getPipelineSteps,
  getPreviewContent,
  getRetryCount,
  parseLocalDateTime,
  PipelineStep,
  StepStatus,
} from "@/lib/adPipeline";
import { AdEventDetail } from "@/types/adEvent";

const pad = (n: number) => String(n).padStart(2, "0");
const formatTime = (d: Date) => `${pad(d.getHours())}:${pad(d.getMinutes())}`;
const isSameDay = (a: Date, b: Date) => a.toDateString() === b.toDateString();

const STEP_ICON: Record<StepStatus, React.ReactNode> = {
  done: <CircleCheck />,
  running: <LoaderCircle className="animate-spin" />,
  error: <CircleX />,
  pending: <Circle />,
};

// trace 원본 그대로 쓰고, 시각만 줄 오른쪽 끝에 정렬
function StepLine({ step, eventDate }: { step: PipelineStep; eventDate: Date | null }) {
  const time = step.at
    ? eventDate && isSameDay(step.at, eventDate)
      ? formatTime(step.at)
      : `${pad(step.at.getMonth() + 1)}.${pad(step.at.getDate())} ${formatTime(step.at)}`
    : step.status === "pending"
      ? "—"
      : null;
  return (
    <TraceLine status={step.status === "done" ? undefined : step.status} className="w-full">
      <TraceIcon>{STEP_ICON[step.status]}</TraceIcon>
      <TraceTitle>{step.label}</TraceTitle>
      {/* 시각은 오른쪽 끝 정렬, 글자색은 줄 상태(완료·실패·대기)를 따라감 */}
      {time && <TraceDescription className="ml-auto text-inherit">{time}</TraceDescription>}
    </TraceLine>
  );
}

function PipelineTrace({ event }: { event: AdEventDetail }) {
  const eventDate = parseLocalDateTime(event.createdAt);
  return (
    // trace는 놓이는 영역에서 글자 크기를 정하는 전제 (단계 줄만 자체 text-sm).
    // 펼친 사유도 단계와 같은 14px이 되도록 영역에 text-sm 지정
    <Trace className="text-sm">
      {getPipelineSteps(event).map((step) =>
        step.detail ? (
          // 실패·반려 단계는 눌러서 사유를 펼침
          <TraceCollapsible key={step.key}>
            <TraceCollapsibleTrigger className="w-full max-w-full">
              <StepLine step={step} eventDate={eventDate} />
            </TraceCollapsibleTrigger>
            <TraceCollapsibleContent>{step.detail}</TraceCollapsibleContent>
          </TraceCollapsible>
        ) : (
          <StepLine key={step.key} step={step} eventDate={eventDate} />
        )
      )}
    </Trace>
  );
}

function PriceChange({ event }: { event: AdEventDetail }) {
  const { productNew, productOld } = event.productSnapshot;
  return (
    <div className="flex items-center gap-1 rounded-lg bg-muted p-2 text-base tabular-nums">
      {event.eventType === "DISCOUNT" && productOld ? (
        <>
          <span className="text-muted-foreground line-through">{productOld.price.toLocaleString()} 원</span>
          <ArrowRight className="size-4 text-muted-foreground" aria-hidden />
          <span className="font-medium">{productNew.price.toLocaleString()} 원</span>
        </>
      ) : (
        <span className="font-medium">상품 등록</span>
      )}
    </div>
  );
}

function AdPreview({ event }: { event: AdEventDetail }) {
  const content = getPreviewContent(event);
  if (!content) return null;
  const image = content.imageUrl ?? event.productSnapshot.productNew.imageUrl;
  const text = content.title || content.body;

  const body = (
    <div className="flex gap-3">
      {/* 썸네일 높이 = 문구 세 줄 높이 (text-sm 20px × 3 = 60px) */}
      <div className="flex size-15 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-muted text-muted-foreground">
        {image ? (
          // 외부 URL을 그대로 쓰므로 next/image 대신 img 사용
          // eslint-disable-next-line @next/next/no-img-element
          <img src={image} alt="" className="size-full object-cover" />
        ) : (
          <ImageIcon className="size-5" />
        )}
      </div>
      {/* 최대 세 줄 (썸네일 높이와 같음).
          self-start: 줄 높이로 늘어나면 잘린 다음 줄이 비쳐 보일 수 있어 높이를 내용에 맞춤 */}
      <p className="line-clamp-3 min-w-0 flex-1 self-start text-sm">{text}</p>
    </div>
  );

  return (
    <div className="bg-card p-3">
      {event.post ? (
        <a
          href={event.post.adUrl}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="게시물 열기"
          className="block rounded-md outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          {body}
        </a>
      ) : (
        body
      )}
    </div>
  );
}

export function AdEventCard({ event }: { event: AdEventDetail }) {
  const createdAt = parseLocalDateTime(event.createdAt);
  const retryCount = getRetryCount(event);

  return (
    <article className="flex flex-col gap-2 overflow-hidden rounded-xl border bg-muted shadow-[0_4px_16px_0_rgb(0_0_0/0.08)]">
      <header className="flex items-center gap-2 px-3 pt-2">
        <span className="text-sm text-muted-foreground tabular-nums">{createdAt ? formatTime(createdAt) : ""}</span>
        {retryCount > 0 && <span className="text-xs text-muted-foreground">재시도 {retryCount}회</span>}
        <span className="flex-1" />
        {event.eventType === "DISCOUNT" ? (
          <Badge variant="discount">
            <BadgePercent data-icon="inline-start" />
            할인
          </Badge>
        ) : (
          <Badge variant="new">
            <Sparkles data-icon="inline-start" />
            새 상품
          </Badge>
        )}
      </header>

      <div className="flex flex-col gap-3 bg-card p-3">
        <PriceChange event={event} />
        <PipelineTrace event={event} />
      </div>

      <AdPreview event={event} />
    </article>
  );
}
