"use client";

import { useEffect, useEffectEvent, useState } from "react";
import { LoaderCircle, RotateCcw } from "lucide-react";

import { Button } from "@/components/ui/button";
import { notifyAdEventsChanged } from "@/lib/adEventsVersion";
import { parseLocalDateTime } from "@/lib/adPipeline";
import { adService } from "@/services/adService";
import { ApiError } from "@/services/api";
import { AdEventDetail } from "@/types/adEvent";

// 대기 시각이 지났는데도 재시도할 수 없는 상태면(서버와의 시계 차이, 조회 실패) 이 간격으로 다시 조회
const RECHECK_INTERVAL_MS = 5000;

const pad = (n: number) => String(n).padStart(2, "0");

/** 오늘이면 HH:mm, 아니면 MM.dd HH:mm */
function formatWhen(date: Date) {
  const time = `${pad(date.getHours())}:${pad(date.getMinutes())}`;
  return date.toDateString() === new Date().toDateString()
    ? time
    : `${pad(date.getMonth() + 1)}.${pad(date.getDate())} ${time}`;
}

// 백엔드 message는 개발자용(eventId 포함)이라 code로 화면 문구를 정함
function retryErrorMessage(error: unknown) {
  if (error instanceof ApiError) {
    switch (error.code) {
      case "PUBLISH_WAIT": {
        const until = parseLocalDateTime(error.body.retryAvailableAt as string | undefined);
        return until ? `발행 실패 후 대기 중입니다. ${formatWhen(until)} 이후 다시 시도해 주세요.` : "발행 실패 후 대기 중입니다.";
      }
      case "NOT_FAILED":
        return "이미 다시 처리 중이거나 재시도할 수 없는 상태입니다.";
      case "CONFLICT":
        return "다른 요청이 먼저 재시도를 시작했습니다.";
    }
  }
  return "재시도를 시작하지 못했습니다.";
}

/**
 * 실패한 광고 이벤트 수동 재시도. 서버는 시도를 시작하고 바로 응답하므로,
 * 성공하면 onRetried로 다시 조회해 진행 상황(처리 중 → 자동 갱신)을 보여줌
 */
export function AdRetryButton({ event, onRetried }: { event: AdEventDetail; onRetried: () => void }) {
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const waitUntil = event.retryable ? null : parseLocalDateTime(event.retryAvailableAt);
  const waitUntilMs = waitUntil?.getTime() ?? null;
  const recheck = useEffectEvent(onRetried);

  // 안내한 시각이 되면 다시 조회해 버튼을 켬. 서버 시각이 초 아래로 남을 수 있어 1초 뒤에 조회함
  useEffect(() => {
    if (waitUntilMs === null) return;
    let timer: ReturnType<typeof setTimeout>;
    const run = () => {
      recheck();
      timer = setTimeout(run, RECHECK_INTERVAL_MS);
    };
    timer = setTimeout(run, Math.max(waitUntilMs - Date.now(), 0) + 1000);
    return () => clearTimeout(timer);
  }, [waitUntilMs]);

  const handleClick = async () => {
    setPending(true);
    setMessage(null);
    try {
      await adService.retryEvent(event.eventId);
      onRetried();
      notifyAdEventsChanged();
    } catch (error) {
      setMessage(retryErrorMessage(error));
      // 거절됐다면 서버 상태가 화면과 달라진 것이므로 다시 맞춤
      if (error instanceof ApiError && error.status === 409) onRetried();
    } finally {
      setPending(false);
    }
  };

  return (
    <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1">
      {/* 펼친 영역은 글자가 muted라, 버튼 글자색을 직접 지정 (outline은 글자색을 물려받음) */}
      <Button
        variant="outline"
        size="xs"
        className="text-[13px] text-foreground"
        disabled={pending || !event.retryable}
        onClick={handleClick}
      >
        {pending ? (
          <LoaderCircle data-icon="inline-start" className="animate-spin" />
        ) : (
          <RotateCcw data-icon="inline-start" />
        )}
        재시도
      </Button>
      {waitUntil && <span className="text-xs">{formatWhen(waitUntil)} 이후 재시도 가능</span>}
      {message && (
        <span role="alert" className="text-xs text-destructive">
          {message}
        </span>
      )}
    </div>
  );
}
