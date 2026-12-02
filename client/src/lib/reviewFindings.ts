import { AdGeneration } from "@/types/adEvent";

/** 채택된 심의 투표에서 위반으로 판정된 체크. number는 화면에서 매기는 각주 번호(1부터) */
export type ReviewFinding = { number: number; reason: string; phrases: string[] };

/** 같은 각주들이 걸린 글 조각. footnotes는 이 조각 뒤에서 끝나는 각주 번호 */
export type TextSegment = { text: string; numbers: number[]; footnotes: number[] };

export function getReviewFindings(generation: AdGeneration): ReviewFinding[] {
  const vote = generation.selectedVote === null ? undefined : generation.votes[generation.selectedVote];
  return (vote?.checks ?? [])
    .filter((check) => check.violated)
    .map((check, i) => ({
      number: i + 1,
      reason: check.reason ?? "",
      phrases: [...new Set(check.phrases.map(unescapePhrase).filter((phrase) => phrase.trim()))],
    }));
}

// 모델이 JSON 이스케이프를 그대로 복사한 문구(\n, \")를 실제 글자로 바꿈 (agent의 issues 대조와 같은 규칙)
function unescapePhrase(phrase: string) {
  return phrase.replaceAll("\\n", "\n").replaceAll('\\"', '"');
}

// 한 체크의 문구들이 글에서 차지하는 구간. 서로 겹치거나 맞닿으면 합쳐 각주가 한 번만 붙게 함
function findRanges(text: string, phrases: string[]) {
  const ranges: [number, number][] = [];
  for (const phrase of phrases) {
    for (let at = text.indexOf(phrase); at !== -1; at = text.indexOf(phrase, at + phrase.length)) {
      ranges.push([at, at + phrase.length]);
    }
  }
  ranges.sort((a, b) => a[0] - b[0]);
  const merged: [number, number][] = [];
  for (const [start, end] of ranges) {
    const last = merged.at(-1);
    if (last && start <= last[1]) last[1] = Math.max(last[1], end);
    else merged.push([start, end]);
  }
  return merged;
}

/** 글을 지적된 문구의 경계에서 나눔. 문구가 서로 겹치면 겹친 조각에 각주 번호가 여러 개 걸림 */
export function splitByFindings(text: string, findings: ReviewFinding[]): TextSegment[] {
  const marks = findings.flatMap(({ number, phrases }) =>
    findRanges(text, phrases).map(([start, end]) => ({ number, start, end }))
  );
  const points = [...new Set([0, text.length, ...marks.flatMap(({ start, end }) => [start, end])])].sort((a, b) => a - b);
  return points.slice(0, -1).map((start, i) => {
    const end = points[i + 1];
    return {
      text: text.slice(start, end),
      numbers: marks.filter((mark) => mark.start <= start && mark.end >= end).map((mark) => mark.number),
      footnotes: marks.filter((mark) => mark.end === end).map((mark) => mark.number),
    };
  });
}
