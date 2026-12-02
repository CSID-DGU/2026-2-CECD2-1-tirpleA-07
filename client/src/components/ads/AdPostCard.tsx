"use client";

import { Copy } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { AGENCY_NAME } from "@/constants/labels";
import { formatDateTime } from "@/lib/adPipeline";
import { resolveApiUrl } from "@/services/api";
import { AdContent, AdEventDetail } from "@/types/adEvent";

// 게시된 글과 같은 순서(제목 → 본문 → CTA → 해시태그). Facebook 글에는 굵기가 없어 해시태그만 색으로 구분함.
// 전체 글은 아래 "생성된 컨텐츠"에 있으므로 세 줄(20px × 3)까지만 보여주고, 더 보기도 게시물로 이동함
function PostText({ content }: { content: AdContent }) {
  const ref = useRef<HTMLParagraphElement>(null);
  const [overflowing, setOverflowing] = useState(false);
  const text = [content.title, content.body, content.cta].filter(Boolean).join("\n");
  const hashtags = content.hashtags?.join(" ");

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new ResizeObserver(() => setOverflowing(el.scrollHeight > el.clientHeight + 1));
    observer.observe(el);
    return () => observer.disconnect();
  }, [text, hashtags]);

  if (!text && !hashtags) return null;

  return (
    <div className="relative mx-3 mb-3">
      <p ref={ref} className="max-h-15 overflow-hidden leading-5 wrap-anywhere whitespace-pre-line">
        {text}
        {hashtags && (
          <span className="text-blue-600 dark:text-blue-400">
            {text && "\n"}
            {hashtags}
          </span>
        )}
      </p>
      {overflowing && (
        <span aria-hidden className="absolute right-0 bottom-0 bg-card pl-1 leading-5">
          … <span className="font-medium text-muted-foreground">더 보기</span>
        </span>
      )}
    </div>
  );
}

/** Facebook 게시물 모양의 카드. 링크 복사 버튼을 뺀 어디를 눌러도 실제 게시물을 새 탭으로 엶 */
export function AdPostCard({ post }: { post: NonNullable<AdEventDetail["post"]> }) {
  // 이미지가 없는 광고는 글만 게시되므로 이미지 칸도 두지 않음
  const image = resolveApiUrl(post.content?.imageUrl);

  const copyUrl = async () => {
    try {
      await navigator.clipboard.writeText(post.adUrl);
      toast.success("게시물 링크를 복사했습니다");
    } catch {
      toast.error("링크를 복사하지 못했습니다");
    }
  };

  return (
    <article className="group/post relative overflow-hidden rounded-xl border bg-card text-sm shadow-[0_4px_16px_0_rgb(0_0_0/0.08)]">
      <header className="flex items-center gap-2 p-3">
        <span
          aria-hidden
          className="flex size-10 shrink-0 items-center justify-center rounded-full bg-muted font-medium text-muted-foreground"
        >
          {AGENCY_NAME[0]}
        </span>
        <div className="min-w-0 flex-1">
          {/* after: 링크 영역을 카드 전체로 넓히고, 마우스를 올리면 카드 전체에 옅은 색을 덮음 */}
          <a
            href={post.adUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`${AGENCY_NAME} Facebook 게시물 보기 (새 탭)`}
            className="block truncate leading-5 font-medium outline-none after:absolute after:inset-0 after:z-10 after:rounded-xl after:transition-colors group-hover/post:after:bg-foreground/4 focus-visible:after:ring-3 focus-visible:after:ring-ring/50 focus-visible:after:ring-inset"
          >
            {AGENCY_NAME}
          </a>
          <p className="text-[13px] leading-5 text-muted-foreground tabular-nums">
            {formatDateTime(post.createdAt)} · Facebook
          </p>
        </div>
        <Button
          variant="ghost"
          size="icon-xs"
          aria-label="게시물 링크 복사"
          className="relative z-10 self-start"
          onClick={copyUrl}
        >
          <Copy />
        </Button>
      </header>
      {post.content && <PostText content={post.content} />}
      {image && (
        // 게시물처럼 자르지 않고 원래 비율로 보여줌. API 서버의 이미지를 그대로 쓰므로 next/image 대신 img 사용
        // eslint-disable-next-line @next/next/no-img-element
        <img src={image} alt="" className="w-full bg-muted" />
      )}
    </article>
  );
}
