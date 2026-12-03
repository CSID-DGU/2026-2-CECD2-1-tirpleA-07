"use client";

import { useEffect, useRef, useState } from "react";

import { Button } from "@/components/ui/button";

/** 여덟 줄이 넘으면 접고 더보기 버튼을 보여주는 글 */
export function ExpandableText({ text }: { text: string }) {
  const ref = useRef<HTMLParagraphElement>(null);
  const [expanded, setExpanded] = useState(false);
  const [overflowing, setOverflowing] = useState(false);

  // 접힌 상태에서 내용이 잘리는지 측정해, 잘릴 때만 더보기 버튼을 보여줌
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new ResizeObserver(() => {
      if (!expanded) setOverflowing(el.scrollHeight > el.clientHeight + 1);
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, [expanded, text]);

  return (
    <div className="flex flex-col items-end gap-2">
      <p ref={ref} className={`w-full text-sm whitespace-pre-line ${expanded ? "" : "line-clamp-8"}`}>
        {text}
      </p>
      {(overflowing || expanded) && (
        <Button variant="link" className="h-auto p-0 text-foreground" onClick={() => setExpanded((v) => !v)}>
          {expanded ? "접기" : "더보기"}
        </Button>
      )}
    </div>
  );
}
