import { AdAttempt, AdContent, AdEventDetail, AdEventType, AdGeneration, FailedStage } from "@/types/adEvent";

// 광고 파이프라인 단계. 백엔드에서 생성과 심의는 agent 호출 한 번(GENERATE 시도)이라 한 단계로 묶음
// rejected: 심의 반려(정상 처리된 판정 결과, 종료). error: 시스템 실패(재시도 가능)
export type StepStatus = "done" | "running" | "error" | "rejected" | "pending";

export type PipelineStep = {
  key: "detect" | "generate" | "publish";
  label: string;
  status: StepStatus;
  /** 단계가 끝난 시각 (없으면 null) */
  at: Date | null;
  /** 실패·반려 사유 (error, rejected, 자동 재시도 대기 중인 running일 때) */
  detail: string | null;
};

export const EVENT_TYPE_LABEL: Record<AdEventType, string> = {
  DISCOUNT: "할인",
  NEW: "신규",
};

const FAILED_STAGE_LABEL: Record<FailedStage, string> = {
  AGENT_CALL: "에이전트 호출 실패",
  MARKETING: "광고 문구 생성 실패",
  REVIEW: "심의 실패",
  PUBLISH: "발행 실패",
};

/** 타임존 없는 LocalDateTime 문자열을 로컬 시각으로 파싱 (Safari는 소수점 6자리를 못 읽어서 직접 파싱) */
export function parseLocalDateTime(value: string | null | undefined): Date | null {
  if (!value) return null;
  const m = value.match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?/);
  if (!m) return null;
  const [, y, mo, d, h, mi, s] = m;
  return new Date(Number(y), Number(mo) - 1, Number(d), Number(h), Number(mi), Number(s ?? 0));
}

/** yyyy-MM-dd HH:mm */
export function formatDateTime(value: string) {
  return value.slice(0, 16).replace("T", " ");
}

/** 오늘·어제는 "오늘 HH:mm", 그 전은 "MM.dd HH:mm", 올해가 아니면 "yyyy.MM.dd" */
export function formatRelativeDateTime(value: string) {
  const date = parseLocalDateTime(value);
  if (!date) return "";
  const time = value.slice(11, 16);
  const now = new Date();
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  if (date.toDateString() === now.toDateString()) return `오늘 ${time}`;
  if (date.toDateString() === yesterday.toDateString()) return `어제 ${time}`;
  const day = value.slice(0, 10).replaceAll("-", ".");
  return date.getFullYear() === now.getFullYear() ? `${day.slice(5)} ${time}` : day;
}

function latest(attempts: AdAttempt[], type: AdAttempt["attemptType"]) {
  // attempts는 시작 순서(오래된 것부터)
  return attempts.filter((a) => a.attemptType === type).at(-1) ?? null;
}

function failureDetail(attempt: AdAttempt) {
  const stage = attempt.failedStage ? FAILED_STAGE_LABEL[attempt.failedStage] : "처리 실패";
  return attempt.errorMessage ? `${stage}: ${attempt.errorMessage}` : stage;
}

// 실패한 시도의 단계. 이벤트가 아직 PENDING이면 백엔드가 자동 재시도를 남겨 둔 것이라
// (복구 스케줄러가 다시 시도, 수동 재시도는 불가) 실패 대신 진행 중으로 보여주고 직전 실패 사유는 펼쳐서 확인
function failedStep(
  base: Pick<PipelineStep, "key" | "label">,
  event: AdEventDetail,
  attempt: AdAttempt
): PipelineStep {
  if (event.status === "PENDING") {
    return { ...base, status: "running", at: null, detail: `직전 시도 실패: ${failureDetail(attempt)}` };
  }
  return { ...base, status: "error", at: parseLocalDateTime(attempt.finishedAt), detail: failureDetail(attempt) };
}

function generateStep(event: AdEventDetail): PipelineStep {
  const base = { key: "generate", label: "광고 생성 및 심의" } as const;
  const attempt = latest(event.attempts, "GENERATE");
  if (!attempt) return { ...base, status: "pending", at: null, detail: null };
  const at = parseLocalDateTime(attempt.finishedAt);
  switch (attempt.result) {
    case null:
      return { ...base, status: "running", at: null, detail: null };
    case "SUCCESS":
      return { ...base, status: "done", at, detail: null };
    case "REJECTED":
      return {
        ...base,
        status: "rejected",
        at,
        detail: attempt.generation?.reviewReason || null,
      };
    default:
      return failedStep(base, event, attempt);
  }
}

function publishStep(event: AdEventDetail): PipelineStep {
  const base = { key: "publish", label: "발행" } as const;
  if (event.post) {
    return { ...base, status: "done", at: parseLocalDateTime(event.post.createdAt), detail: null };
  }
  const attempt = latest(event.attempts, "PUBLISH");
  if (!attempt) return { ...base, status: "pending", at: null, detail: null };
  if (attempt.result === null) return { ...base, status: "running", at: null, detail: null };
  if (attempt.result === "SUCCESS") {
    return { ...base, status: "done", at: parseLocalDateTime(attempt.finishedAt), detail: null };
  }
  return failedStep(base, event, attempt);
}

// 단계 이름 뒤에 반려·실패 또는 진행 중인 재시도 횟수를 붙임 (예: "발행 - 실패", "발행 - 재시도 2회").
// 재시도한 생성이 성공하면 이어지는 첫 발행도 같은 triggerType(MANUAL 등)으로 기록되므로,
// triggerType 대신 단계별 시도 수에서 첫 시도를 뺀 값을 재시도 횟수로 씀
function withOutcome(step: PipelineStep, event: AdEventDetail, type: AdAttempt["attemptType"]): PipelineStep {
  const retries = event.attempts.filter((a) => a.attemptType === type).length - 1;
  let outcome: string | null = null;
  if (step.status === "rejected") outcome = "반려";
  else if (step.status === "error") outcome = "실패";
  else if (step.status === "running" && retries > 0) outcome = `재시도 ${retries}회`;
  return outcome ? { ...step, label: `${step.label} - ${outcome}` } : step;
}

export function getPipelineSteps(event: AdEventDetail): PipelineStep[] {
  return [
    { key: "detect", label: "이벤트 감지", status: "done", at: parseLocalDateTime(event.createdAt), detail: null },
    withOutcome(generateStep(event), event, "GENERATE"),
    withOutcome(publishStep(event), event, "PUBLISH"),
  ];
}

/** 마지막으로 저장된 생성 결과 (승인 또는 반려로 끝난 시도에만 있음) */
export function getLatestGeneration(event: AdEventDetail): AdGeneration | null {
  return event.attempts.map((a) => a.generation).filter((g) => g !== null).at(-1) ?? null;
}

/** 미리보기 문구: 게시물 > 승인된 문구 > 마지막 초안 순 */
export function getPreviewContent(event: AdEventDetail): AdContent | null {
  if (event.post?.content) return event.post.content;
  const last = getLatestGeneration(event);
  return last?.content ?? last?.draft ?? null;
}

/** 광고 제목이 아직 없을 때 대신 쓰는 이름 */
export function getFallbackTitle(productName: string, eventType: AdEventType) {
  return `${productName} - ${EVENT_TYPE_LABEL[eventType]}`;
}

/** 광고 제목. 표와 상세 창이 같은 제목을 쓰게 함 */
export function getAdTitle(event: AdEventDetail) {
  return getPreviewContent(event)?.title || getFallbackTitle(event.productSnapshot.productNew.name, event.eventType);
}
