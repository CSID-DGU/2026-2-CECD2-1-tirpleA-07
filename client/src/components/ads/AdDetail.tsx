"use client";

import { CalendarDays, CircleCheck, CircleDot, Copy, ImageIcon, RefreshCw, ShieldAlert, Tag, Zap } from "lucide-react";
import { toast } from "sonner";

import { ExpandableText } from "@/components/common/ExpandableText";
import { PropertyRow } from "@/components/common/PropertyRow";
import { StickySectionTitle } from "@/components/common/StickySectionTitle";
import { ProductImageViewer } from "@/components/products/ProductImageViewer";
import { ProductProperties } from "@/components/products/ProductProperties";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useInspector } from "@/contexts/InspectorContext";
import { useAdEvent } from "@/hooks/use-ad-event";
import { formatDateTime, getAdTitle, getLatestGeneration } from "@/lib/adPipeline";
import { getReviewFindings } from "@/lib/reviewFindings";
import { resolveApiUrl } from "@/services/api";
import { AdContent, AdEventDetail, AdGeneration, ProductInfo } from "@/types/adEvent";
import { AdEventTypeBadge, AdProductLabel, AdStatusBadge } from "./AdBadges";
import { AdPipelineTrace } from "./AdPipelineTrace";
import { AdPriceChange } from "./AdPriceChange";
import { HighlightedText, ReviewFindingList, ReviewFindingsProvider } from "./AdReviewFindings";

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-4 border-t-8 border-muted px-5 py-6">
      <StickySectionTitle>{title}</StickySectionTitle>
      {children}
    </section>
  );
}

// 게시물 카드. 이미지가 없는 광고는 글만 게시되므로 이미지 칸도 두지 않음
function PostCard({ post }: { post: NonNullable<AdEventDetail["post"]> }) {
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
    <div className="overflow-hidden rounded-xl border bg-card text-sm shadow-[0_4px_16px_0_rgb(0_0_0/0.08)]">
      <div className="flex items-center gap-2 py-2 pr-2 pl-3">
        <a
          href={post.adUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="min-w-0 flex-1 truncate underline-offset-4 hover:underline"
        >
          {post.adUrl}
        </a>
        <Button variant="ghost" size="icon-xs" aria-label="게시물 링크 복사" onClick={copyUrl}>
          <Copy />
        </Button>
      </div>
      {image && (
        // API 서버의 이미지를 그대로 쓰므로 next/image 대신 img 사용
        // eslint-disable-next-line @next/next/no-img-element
        <img src={image} alt="" className="aspect-3/2 w-full object-cover" />
      )}
      {post.content?.title && (
        <p className={`p-3 font-medium break-keep ${image ? "" : "border-t"}`}>{post.content.title}</p>
      )}
    </div>
  );
}

// shadcn Alert 기준. 모서리만 같은 패널의 다른 카드에 맞춤.
// 반려의 배경과 테두리는 Alert 문서의 amber 예제 색. 다크는 예제 색(950)이 붉어서 amber-400을 투명하게 씀
function ReviewResult({ generation }: { generation: AdGeneration }) {
  // 승인된 문구(content)가 없으면 반려
  const isApproved = !!generation.content;
  return (
    <div
      className={`flex gap-2 rounded-xl border px-2.5 py-2 text-sm ${
        isApproved ? "" : "border-amber-200 bg-amber-50 dark:border-amber-400/25 dark:bg-amber-400/10"
      }`}
    >
      {isApproved ? (
        <CircleCheck className="mt-0.5 size-4 shrink-0" />
      ) : (
        <ShieldAlert className="mt-0.5 size-4 shrink-0 text-warning" />
      )}
      <div className="flex min-w-0 flex-col gap-0.5">
        <p className={`font-medium ${isApproved ? "" : "text-warning"}`}>{isApproved ? "심의 통과됨" : "심의 반려됨"}</p>
        {!isApproved && generation.reviewReason && (
          <p className="text-muted-foreground">{generation.reviewReason}</p>
        )}
      </div>
    </div>
  );
}

// 게시물에 올라가는 순서(제목 → 본문 → CTA → 해시태그)대로 이미지 푸터에 표시.
// CTA는 40자 이내의 문장이라 배지 대신 굵기로 구분함.
// highlighted: 심의에서 지적된 문구를 강조함. 강조가 접혀서 가려지지 않게 본문을 모두 펼침
function ContentText({ content, highlighted }: { content: AdContent; highlighted: boolean }) {
  const render = (text: string) => (highlighted ? <HighlightedText text={text} /> : text);
  return (
    <div className="flex flex-col gap-2 p-3">
      {content.title && <h4 className="font-medium break-keep">{render(content.title)}</h4>}
      {content.body &&
        (highlighted ? (
          <p className="text-sm whitespace-pre-line">{render(content.body)}</p>
        ) : (
          <ExpandableText text={content.body} />
        ))}
      {content.cta && <p className="text-sm font-medium">{render(content.cta)}</p>}
      {!!content.hashtags?.length && (
        <ul aria-label="해시태그" className="flex flex-wrap gap-1">
          {content.hashtags.map((tag, i) => (
            <li key={i} className="max-w-full">
              <Badge variant="secondary" className="max-w-full bg-card font-normal">
                <span className="truncate">{render(tag)}</span>
              </Badge>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function GeneratedContent({ event }: { event: AdEventDetail }) {
  const generation = getLatestGeneration(event);
  // 반려면 심의 전 초안을 보여줌
  const content = generation?.content ?? generation?.draft ?? event.post?.content ?? null;

  if (!content) {
    if (event.status !== "PENDING") {
      return <p className="text-sm text-muted-foreground">생성된 컨텐츠가 없습니다.</p>;
    }
    return (
      <div role="status" className="flex flex-col gap-4">
        <span className="sr-only">컨텐츠 생성 중</span>
        <Skeleton className="h-9.5 w-full rounded-xl" />
        <Skeleton className="aspect-3/2 w-full rounded-[20px]" />
      </div>
    );
  }

  // 승인된 문구는 위반을 이미 고친 것이라 반려된 초안에만 문제를 표시함
  const findings = generation && !generation.content ? getReviewFindings(generation) : [];

  return (
    <ReviewFindingsProvider findings={findings}>
      {generation && <ReviewResult generation={generation} />}
      <ProductImageViewer
        src={resolveApiUrl(content.imageUrl)}
        alt={content.title ?? "생성된 이미지"}
        title="생성된 이미지"
        footer={<ContentText content={content} highlighted={!!findings.length} />}
      />
      {!!findings.length && <ReviewFindingList />}
    </ReviewFindingsProvider>
  );
}

// 이벤트 시점의 상품 정보. 상품 칩으로 여는 현재 상품과 다를 수 있음.
// 생성된 이미지와 헷갈리지 않게 상품 이미지는 작게 보여줌
function ProductSnapshot({ product, createdAt }: { product: ProductInfo; createdAt: string }) {
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-start gap-3">
        <div className="min-w-0 flex-1">
          {/* 상품명 아래에 두면 표의 상품 번호처럼 보여서 위에 둠 */}
          <p className="text-[13px] leading-5 text-muted-foreground tabular-nums">{formatDateTime(createdAt)}</p>
          <p className="text-sm font-medium break-keep wrap-anywhere">{product.name}</p>
        </div>
        <div className="flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-md bg-muted text-muted-foreground">
          {product.imageUrl ? (
            // 외부 URL을 그대로 쓰므로 next/image 대신 img 사용
            // eslint-disable-next-line @next/next/no-img-element
            <img src={product.imageUrl} alt="" className="size-full object-cover" />
          ) : (
            <ImageIcon className="size-4" />
          )}
        </div>
      </div>
      <ProductProperties product={product} />
    </div>
  );
}

function AdDetailSkeleton() {
  return (
    <div className="flex flex-col gap-4 px-5 pt-1">
      <div className="flex flex-col gap-2">
        <Skeleton className="h-8 w-2/3" />
        <Skeleton className="h-4 w-16" />
      </div>
      <Skeleton className="h-12 w-full rounded-xl" />
      <div className="flex flex-col gap-3">
        {Array.from({ length: 5 }, (_, i) => (
          <Skeleton key={i} className="h-8 w-full" />
        ))}
      </div>
    </div>
  );
}

export default function AdDetail({ eventId }: { eventId: number }) {
  const { open } = useInspector();
  const { event, error, isLoading, refetch } = useAdEvent(eventId);

  if (!event) {
    if (isLoading) return <AdDetailSkeleton />;
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-1 px-5 text-center">
        <p className="text-sm">광고 정보를 불러오지 못했습니다.</p>
        {error instanceof Error && <p className="text-xs text-muted-foreground">{error.message}</p>}
      </div>
    );
  }

  const productName = event.productSnapshot.productNew.name;

  return (
    <div className="min-h-0 flex-1 scroll-pt-14 overflow-y-auto">
      {/* pb-4: 마지막 섹션의 여백(24px)과 합쳐 맨 아래에 40px을 둠 */}
      <article className="pb-4">
        <div className="flex flex-col gap-4 px-5 pt-1 pb-6">
          <header className="flex flex-col gap-1">
            <h2 className="text-2xl font-medium break-keep">{getAdTitle(event)}</h2>
            <p className="text-sm text-muted-foreground">광고 #{event.eventId}</p>
          </header>

          <AdPriceChange event={event} className="rounded-xl p-3" />

          <dl>
            <PropertyRow icon={CalendarDays} label="시작 시각">
              <dd className="tabular-nums">{formatDateTime(event.createdAt)}</dd>
            </PropertyRow>
            <PropertyRow icon={RefreshCw} label="마지막 업데이트" className="border-t">
              <dd className="tabular-nums">{formatDateTime(event.updatedAt)}</dd>
            </PropertyRow>
            <PropertyRow icon={Tag} label="상품" className="border-t">
              {/* 긴 상품명이 라벨을 밀지 않게 너비 제한 */}
              <dd className="flex max-w-3/4 min-w-0">
                <Badge asChild variant="outline" className="max-w-full shrink cursor-pointer font-normal hover:bg-muted">
                  <button type="button" onClick={() => open({ type: "product", id: event.productId })}>
                    <AdProductLabel id={event.productId} name={productName} />
                  </button>
                </Badge>
              </dd>
            </PropertyRow>
            <PropertyRow icon={Zap} label="이벤트 종류" className="border-t">
              <dd>
                <AdEventTypeBadge type={event.eventType} />
              </dd>
            </PropertyRow>
            <PropertyRow icon={CircleDot} label="상태" className="border-t">
              <dd>
                <AdStatusBadge status={event.status} />
              </dd>
            </PropertyRow>
          </dl>
        </div>

        <Section title="진행 현황">
          <AdPipelineTrace event={event} onRetried={refetch} hideReviewReason />
          {event.post && <PostCard post={event.post} />}
        </Section>

        <Section title="생성된 컨텐츠">
          <GeneratedContent event={event} />
        </Section>

        <Section title="상품 스냅샷">
          <ProductSnapshot product={event.productSnapshot.productNew} createdAt={event.createdAt} />
        </Section>
      </article>
    </div>
  );
}
