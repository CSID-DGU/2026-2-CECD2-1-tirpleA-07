"use client";

import { useRef, useState } from "react";

import { INSPECTOR_DEFAULT_WIDTH, INSPECTOR_MIN_WIDTH } from "@/hooks/use-inspector-width";

/** 목록에 남겨야 하는 최소 너비(px). 목록 칸의 min-w-92와 같음 */
const LIST_MIN_WIDTH = 368;

/** 키보드 화살표 한 번에 바뀌는 너비(px) */
const KEY_STEP = 16;

/**
 * 상세 패널 왼쪽 선 위의 끌기 손잡이. 상단바부터 바닥까지 이어짐.
 * 왼쪽으로 끌면 패널이 넓어지고, 더블클릭하면 기본 너비로 돌아감.
 * 끄는 동안은 onResize로 너비만 알리고, 놓을 때 onResizeEnd로 저장함
 */
export default function InspectorResizeHandle({
  containerRef,
  width,
  onResize,
  onResizeEnd,
}: {
  /** 목록 + 패널을 담은 칸. 오른쪽 끝에서 포인터까지가 패널 너비 */
  containerRef: React.RefObject<HTMLDivElement | null>;
  width: number;
  onResize: (width: number) => void;
  onResizeEnd: (width: number) => void;
}) {
  const [dragging, setDragging] = useState(false);
  // 놓기 이벤트에서 바로 읽어야 하는 마지막 너비
  const last = useRef(width);

  const clamp = (next: number) => {
    const container = containerRef.current;
    const max = container ? container.clientWidth - LIST_MIN_WIDTH : next;
    return Math.round(Math.max(INSPECTOR_MIN_WIDTH, Math.min(next, max)));
  };

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    last.current = width;
    setDragging(true);
    // 손잡이 밖으로 빠르게 움직여도 커서가 바뀌지 않고 글자가 선택되지 않게 함
    document.body.style.cursor = "col-resize";
    document.body.style.userSelect = "none";
  };

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const container = containerRef.current;
    if (!dragging || !container) return;
    last.current = clamp(container.getBoundingClientRect().right - e.clientX);
    onResize(last.current);
  };

  const onPointerEnd = () => {
    if (!dragging) return;
    setDragging(false);
    document.body.style.cursor = "";
    document.body.style.userSelect = "";
    onResizeEnd(last.current);
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    // 패널은 오른쪽에 붙어 있어, 왼쪽 화살표가 넓히기
    const delta = e.key === "ArrowLeft" ? KEY_STEP : e.key === "ArrowRight" ? -KEY_STEP : 0;
    if (!delta) return;
    e.preventDefault();
    onResizeEnd(clamp(width + delta));
  };

  return (
    // 선(1px) 가운데에 12px 너비로 잡히는 영역을 두고, 마우스를 올리거나 끄는 동안만 2px 선을 진하게 보여 줌
    <div
      role="separator"
      aria-orientation="vertical"
      aria-label="상세 패널 너비 조절"
      aria-valuenow={width}
      aria-valuemin={INSPECTOR_MIN_WIDTH}
      tabIndex={0}
      data-dragging={dragging || undefined}
      className="absolute inset-y-0 right-(--inspector-w) z-10 w-3 translate-x-1/2 cursor-col-resize touch-none outline-none after:absolute after:inset-y-0 after:left-1/2 after:w-0.5 after:-translate-x-1/2 after:transition-colors hover:after:bg-foreground/20 focus-visible:after:bg-ring data-dragging:after:bg-foreground/20"
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerEnd}
      onPointerCancel={onPointerEnd}
      onDoubleClick={() => onResizeEnd(clamp(INSPECTOR_DEFAULT_WIDTH))}
      onKeyDown={onKeyDown}
    />
  );
}
