/**
 * 인스펙터의 섹션 제목. 섹션이 보이는 동안 스크롤 영역 맨 위에 남음.
 * 좌우 여백이 px-5인 section 안에 바로 두고, 스크롤 영역에는 scroll-pt-14를 줌
 * (스크롤로 이동한 내용이 제목에 가리지 않게)
 */
export function StickySectionTitle({ children }: { children: React.ReactNode }) {
  return (
    // 안쪽 여백만큼 바깥 여백을 빼서, 고정되지 않았을 때의 간격은 그대로 둠.
    // 위아래 16px은 섹션 위 여백(pt-4)·제목 아래 간격(gap-4)과 같아, 고정된 칸 높이(56px)가 scroll-pt-14와 맞음.
    // z-20: 이미지 확대 버튼(z-10)보다 위
    <h3 className="sticky top-0 z-20 -mx-5 -my-4 bg-background px-5 py-4 font-medium">{children}</h3>
  );
}
