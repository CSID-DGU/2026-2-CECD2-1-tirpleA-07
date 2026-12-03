// 백엔드 광고 이벤트 API (/api/v1/advertisements/events) 응답 타입
// 날짜는 타임존 없는 LocalDateTime 문자열 (예: "2026-05-25T01:08:23.302455")

export type AdEventType = "NEW" | "DISCOUNT";
export type AdEventStatus = "PENDING" | "PUBLISHED" | "REJECTED" | "FAILED";
export type AttemptType = "GENERATE" | "PUBLISH";
export type AttemptTrigger = "AUTO" | "RECOVERY" | "MANUAL";
/** 진행 중이면 null */
export type AttemptResult = "SUCCESS" | "REJECTED" | "FAILED" | "UNKNOWN" | null;
export type FailedStage = "AGENT_CALL" | "MARKETING" | "REVIEW" | "PUBLISH";

export type AdContent = {
  title: string | null;
  body: string | null;
  cta: string | null;
  hashtags: string[] | null;
  imageUrl: string | null;
};

export type ProductInfo = {
  name: string;
  description: string;
  listPrice: number;
  price: number;
  quantity: number;
  category: string;
  imageUrl: string | null;
};

/** 심의 항목 하나의 판정. 항목 번호(item)는 agent 내부 값이라 쓰지 않음 */
export type ReviewCheck = {
  violated: boolean | null;
  reason: string | null;
  /** 모델이 지목한 문제 문구. 초안에 없는 문구일 수도 있음 */
  phrases: string[];
};

export type ReviewVote = {
  isAccepted: boolean | null;
  reason: string | null;
  checks: ReviewCheck[];
};

export type AdGeneration = {
  draft: AdContent | null;
  /** 승인된 문구 (반려면 null) */
  content: AdContent | null;
  reviewReason: string | null;
  /** 채택된 투표의 votes 인덱스 */
  selectedVote: number | null;
  votes: ReviewVote[];
};

export type AdAttempt = {
  attemptId: number;
  attemptType: AttemptType;
  triggerType: AttemptTrigger;
  result: AttemptResult;
  failedStage: FailedStage | null;
  errorMessage: string | null;
  startedAt: string;
  finishedAt: string | null;
  generation: AdGeneration | null;
};

export type AdEventSummary = {
  eventId: number;
  productId: number;
  productName: string;
  eventType: AdEventType;
  status: AdEventStatus;
  createdAt: string;
  updatedAt: string;
  attemptCount: number;
  postUrl: string | null;
};

export type AdEventDetail = {
  eventId: number;
  productId: number;
  eventType: AdEventType;
  status: AdEventStatus;
  createdAt: string;
  updatedAt: string;
  productSnapshot: {
    productNew: ProductInfo;
    /** DISCOUNT일 때 변경 전 상품 정보 (NEW면 null) */
    productOld: ProductInfo | null;
  };
  /** 시작 순서 (오래된 것부터) */
  attempts: AdAttempt[];
  post: { postId: number; adUrl: string; content: AdContent | null; createdAt: string } | null;
  retryable: boolean;
  retryAvailableAt: string | null;
};
