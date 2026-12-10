interface RowImageGlowProps {
  src: string;
}

// 표 행 첫 칸의 썸네일 뒤에 같은 사진을 블러로 넓게 깔아, 사진 색이 썸네일에서 오른쪽으로 번지다 사라지게 함.
// 첫 칸(relative)에 넣어 씀. 첫 칸이 쌓임 맥락을 만들지 않아(isolate 없음) -z-10이 표 영역의 맨 아래 층으로 내려가,
// 옆 칸 글자까지 모든 내용 아래에 깔림.
// - 가로: 폭 320px, 가운데가 썸네일 가운데(칸 왼쪽 여백 20 + 썸네일 36의 절반 18 = 38px)에 오도록 left -122px.
//   bg-cover·bg-center라 사진의 가운데도 썸네일과 같은 지점. 왼쪽으로 넘친 부분은 표 영역 밖이라 잘림
// - 세로: 사진은 블러 반경(72px)만큼 위아래로 크게 잡아 가장자리가 투명하게 빠지지 않게 하고,
//   행 높이와 같은 바깥 상자의 overflow-hidden으로 잘라 위아래 행으로 번지지 않게 함.
//   clip-path는 그리기만 자르고 상자 크기는 남겨, 마지막 행 아래로 스크롤 영역이 늘어나므로 쓰지 않음
// - 썸네일 가운데까지는 그대로, 그 뒤로 오른쪽 끝까지 점점 투명해짐
export function RowImageGlow({ src }: RowImageGlowProps) {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-y-0 left-[-122px] -z-10 w-80 overflow-hidden">
      <div
        className="absolute inset-x-0 -inset-y-18 bg-cover bg-center opacity-15 blur-[72px] saturate-140 [mask-image:linear-gradient(to_right,black_50%,transparent)]"
        style={{ backgroundImage: `url(${JSON.stringify(src)})` }}
      />
    </div>
  );
}
