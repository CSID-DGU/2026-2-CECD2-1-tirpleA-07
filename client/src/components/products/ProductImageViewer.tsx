"use client";

import { useEffect, useRef, useState } from "react";
import { ImageOff, Scan, ZoomIn, ZoomOut } from "lucide-react";
import { TransformComponent, TransformWrapper } from "react-zoom-pan-pinch";

import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

const IMAGE_RADIUS = 8;

type Size = { width: number; height: number };

function ControlButton({
  label,
  onClick,
  disabled,
  children,
}: {
  label: string;
  onClick: () => void;
  disabled?: boolean;
  children: React.ReactNode;
}) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        {/* type: 편집 폼 안에서도 쓰이므로 submit(기본값)이 되지 않게 함 */}
        <Button type="button" size="icon-xs" className="size-7" aria-label={label} onClick={onClick} disabled={disabled}>
          {children}
        </Button>
      </TooltipTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  );
}

/**
 * 이미지와 확대·축소 버튼. 확대 상태에서 드래그로 이동. 부모의 relative 영역을 채움.
 * - 확대·축소: 버튼, Ctrl/⌘ + 휠, 트랙패드 핀치(브라우저가 ctrlKey 휠로 전달), 더블클릭
 * - 그냥 휠은 패널 스크롤에 양보
 *
 * 여백: 확대 영역(viewport)을 테두리에서 12px 안쪽에 두고, 확대 대상은 이미지 크기 그 자체로 잡음.
 * - 라이브러리는 viewport 기준으로 이동 범위를 제한하므로, 끝까지 끌어도 테두리와 이미지 사이 여백은 12px
 * - viewport는 overflow: visible이라 확대된 이미지는 12px 띠를 넘어 테두리 끝까지 보임(바깥 프레임이 잘라냄)
 * - centerZoomedOut: 이미지가 viewport보다 작은 축은 가운데 고정 (비율 때문에 생기는 좌우 여백)
 */
function ImageStage({ src, alt }: { src: string | null; alt: string }) {
  const viewportRef = useRef<HTMLDivElement>(null);
  const [viewport, setViewport] = useState<Size | null>(null);
  const [natural, setNatural] = useState<Size | null>(null);
  const [isZoomed, setIsZoomed] = useState(false);
  const [failedSrc, setFailedSrc] = useState<string | null>(null);

  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;
    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      setViewport({ width, height });
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  if (!src || failedSrc === src) {
    return (
      <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-muted-foreground">
        <ImageOff className="size-6" />
        <p className="text-sm">{src ? "이미지를 불러오지 못했습니다" : "이미지 없음"}</p>
      </div>
    );
  }

  // viewport 안에 비율을 유지하며 딱 맞는 이미지 크기(확대 1배 기준)
  const fitted =
    viewport && natural
      ? (() => {
          const ratio = Math.min(viewport.width / natural.width, viewport.height / natural.height);
          return { width: natural.width * ratio, height: natural.height * ratio };
        })()
      : null;

  return (
    <>
      {/* 원본 크기를 알아내기 위한 숨김 이미지 */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={src}
        alt=""
        aria-hidden
        className="pointer-events-none absolute size-0 opacity-0"
        onLoad={(e) => setNatural({ width: e.currentTarget.naturalWidth, height: e.currentTarget.naturalHeight })}
        onError={() => setFailedSrc(src)}
      />

      <div ref={viewportRef} className="absolute inset-3">
        {fitted && (
          <TransformWrapper
            minScale={1}
            maxScale={8}
            centerOnInit
            centerZoomedOut
            // step은 기본값(0.015 × 휠 이동량) 사용. 크게 잡으면 마우스 휠 한 칸에 최대 배율로 튐
            wheel={{ activationKeys: (keys) => keys.includes("Control") || keys.includes("Meta") }}
            panning={{ disabled: !isZoomed }}
            onTransform={(ref, state) => {
              setIsZoomed(state.scale > 1.001);
              // 이미지 모서리 반경과 그림자가 배율만큼 커지지 않도록 배율을 CSS 변수로 전달 (리렌더 없이 DOM에 직접)
              ref.instance.contentComponent?.style.setProperty("--zoom", String(state.scale));
            }}
          >
            {({ zoomIn, zoomOut, resetTransform }) => (
              <>
                <TransformComponent
                  wrapperStyle={{ width: "100%", height: "100%", overflow: "visible" }}
                  contentStyle={{ width: fitted.width, height: fitted.height }}
                >
                  {/* 외부 URL을 그대로 쓰므로 next/image 대신 img 사용. 그림자는 프레임에 잘리지 않게 여백 12px 안에 들어오는 크기 */}
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={src}
                    alt={alt}
                    draggable={false}
                    style={{ borderRadius: `calc(${IMAGE_RADIUS}px / var(--zoom, 1))` }}
                    className={`size-full object-cover shadow-[0_calc(2px/var(--zoom,1))_calc(8px/var(--zoom,1))_0_rgb(0_0_0/0.2)] select-none dark:shadow-[0_calc(2px/var(--zoom,1))_calc(8px/var(--zoom,1))_0_rgb(0_0_0/0.5)] ${isZoomed ? "cursor-grab active:cursor-grabbing" : ""}`}
                  />
                </TransformComponent>

                {/* viewport 기준 위치라 inset-3만큼 보정해 프레임 우상단 12px에 맞춤.
                    will-change: Safari는 편집 창 안에서 transform이 걸린 이미지를
                    z-index와 상관없이 버튼 위에 그리므로, 버튼도 별도 레이어로 올림 */}
                <div className="absolute top-0 right-0 z-10 flex gap-1 will-change-transform">
                  <ControlButton label="축소" onClick={() => zoomOut()} disabled={!isZoomed}>
                    <ZoomOut className="size-4" />
                  </ControlButton>
                  <ControlButton label="확대 (Ctrl/⌘ + 휠)" onClick={() => zoomIn()}>
                    <ZoomIn className="size-4" />
                  </ControlButton>
                  <ControlButton label="원래 크기로" onClick={() => resetTransform()} disabled={!isZoomed}>
                    <Scan className="size-4" />
                  </ControlButton>
                </div>
              </>
            )}
          </TransformWrapper>
        )}
      </div>
    </>
  );
}

/**
 * 상품 이미지 영역. 왼쪽 위에 제목(마우스를 올렸을 때만), 오른쪽 위에 확대·축소 버튼이 떠 있고,
 * footer를 넘기면 이미지 아래에 선으로 나뉜 푸터가 붙음 (편집 창의 이미지 URL 입력 등).
 */
export function ProductImageViewer({
  src,
  alt,
  title = "상품 이미지",
  footer,
}: {
  src: string | null;
  alt: string;
  title?: string;
  footer?: React.ReactNode;
}) {
  return (
    <div className="w-full overflow-hidden rounded-[20px] border border-dashed bg-muted">
      <div className="group/stage relative aspect-3/2 overflow-hidden">
        {/* key: 이미지가 바뀌면 확대 상태와 크기를 초기화. 푸터의 입력칸은 그대로 유지됨 */}
        <ImageStage key={src ?? "none"} src={src} alt={alt} />
        {/* 오른쪽 버튼(28px)과 높이·모서리를 맞춤. 이미지 드래그를 막지 않게 pointer-events-none */}
        <span className="pointer-events-none absolute top-3 left-3 z-10 flex h-7 items-center rounded-md bg-card/70 px-2 text-[13px] font-medium opacity-0 backdrop-blur-sm transition-opacity group-hover/stage:opacity-100">
          {title}
        </span>
      </div>
      {footer && <div className="border-t border-dashed">{footer}</div>}
    </div>
  );
}
