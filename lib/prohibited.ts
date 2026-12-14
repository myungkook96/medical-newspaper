/**
 * 의료 기사에서 과장·단정으로 오해될 수 있는 금지 표현 사전.
 *
 * 이 검사는 편집 보조 기준입니다. 법령·심의 기준의 최종 판단은 아니며,
 * 발행 전 최종 검토는 편집국장의 책임입니다.
 */
export interface ProhibitedTerm {
  term: string;
  reason: string;
}

export const PROHIBITED_TERMS: ProhibitedTerm[] = [
  { term: "완치", reason: "치료 결과를 단정하는 표현" },
  { term: "기적", reason: "과장된 효능 표현" },
  { term: "기적의", reason: "과장된 효능 표현" },
  { term: "부작용 없음", reason: "안전성을 단정하는 표현" },
  { term: "부작용이 없", reason: "안전성을 단정하는 표현" },
  { term: "최고의", reason: "최상급 과장 표현" },
  { term: "최고", reason: "최상급 과장 표현" },
  { term: "보장", reason: "효과를 보장하는 단정 표현" },
  { term: "100%", reason: "절대적 수치 단정" },
  { term: "단번에", reason: "즉각적 효과를 단정하는 표현" },
  { term: "특효", reason: "과장된 효능 표현" },
  { term: "만병통치", reason: "과장된 효능 표현" },
  { term: "무조건", reason: "절대적 단정 표현" },
  { term: "반드시 낫", reason: "치료 결과를 단정하는 표현" },
  { term: "절대 안전", reason: "안전성을 단정하는 표현" },
  { term: "완벽한 치료", reason: "치료 결과를 단정하는 표현" },
  { term: "즉시 효과", reason: "즉각적 효과를 단정하는 표현" },
  { term: "유일한 치료", reason: "배타적 단정 표현" },
  { term: "국내 최초", reason: "검증이 필요한 최상급 표현" },
  { term: "세계 최초", reason: "검증이 필요한 최상급 표현" },
];

export interface Violation {
  term: string;
  reason: string;
  count: number;
  fields: string[];
}

const FIELD_LABELS: Record<string, string> = {
  title: "제목",
  subtitle: "부제목",
  body: "본문",
};

function countOccurrences(text: string, term: string): number {
  if (!text) return 0;
  let count = 0;
  let index = text.indexOf(term);
  while (index !== -1) {
    count += 1;
    index = text.indexOf(term, index + term.length);
  }
  return count;
}

/** 제목·부제목·본문에서 금지 표현을 찾아 목록으로 반환합니다. */
export function checkProhibited(fields: {
  title: string;
  subtitle: string;
  body: string;
}): Violation[] {
  const violations: Violation[] = [];
  // 긴 표현부터 검사해 "기적의"가 "기적"으로 중복 집계되는 것을 줄입니다.
  const sorted = [...PROHIBITED_TERMS].sort(
    (a, b) => b.term.length - a.term.length,
  );
  const masked: Record<string, string> = { ...fields };

  for (const { term, reason } of sorted) {
    let total = 0;
    const hitFields: string[] = [];
    for (const key of Object.keys(FIELD_LABELS)) {
      const n = countOccurrences(masked[key] ?? "", term);
      if (n > 0) {
        total += n;
        hitFields.push(FIELD_LABELS[key]);
        masked[key] = (masked[key] ?? "").split(term).join(" ".repeat(term.length));
      }
    }
    if (total > 0) {
      violations.push({ term, reason, count: total, fields: hitFields });
    }
  }
  return violations;
}

/** 금지 표현을 모두 제거한 텍스트를 반환합니다. (긴 표현부터 제거) */
export function removeProhibited(text: string): string {
  let result = text;
  const sorted = [...PROHIBITED_TERMS].sort(
    (a, b) => b.term.length - a.term.length,
  );
  for (const { term } of sorted) {
    result = result.split(term).join("");
  }
  // 제거 후 생긴 이중 공백과 조사 앞 공백을 정리합니다.
  return result
    .replace(/[ \t]{2,}/g, " ")
    .replace(/ ([,.!?%])/g, "$1")
    .replace(/^ +| +$/gm, "");
}
