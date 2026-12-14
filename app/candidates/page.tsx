import Link from "next/link";
import SetupNotice from "@/components/SetupNotice";
import { fetchCandidates } from "@/lib/data";
import { isSupabaseConfigured } from "@/lib/supabase";
import type { CandidateStatus } from "@/lib/types";

export const dynamic = "force-dynamic";

const STATUS_LABELS: Record<CandidateStatus, string> = {
  new: "새 후보",
  reviewing: "검토 중",
  used: "기사화 완료",
  discarded: "제외",
};

export default async function CandidatesPage() {
  const candidates = await fetchCandidates();

  return (
    <>
      <h2>취재 후보</h2>
      <p>
        수집된 의료 뉴스 소재 목록입니다. 소재를 골라{" "}
        <Link href="/editorial">편집국</Link>에서 기사로 작성하세요.
      </p>
      {!isSupabaseConfigured ? (
        <SetupNotice />
      ) : candidates.length === 0 ? (
        <div className="empty">
          <p>
            아직 수집된 취재 후보가 없습니다. 후보는 Supabase의{" "}
            <code>candidates</code> 테이블에 쌓이며, 수집 자동화(크론 등)는 별도로
            연결할 수 있습니다.
          </p>
        </div>
      ) : (
        <div className="table-wrap">
          <table className="candidates">
            <thead>
              <tr>
                <th>제목</th>
                <th>분야</th>
                <th>출처</th>
                <th>상태</th>
                <th>수집일</th>
              </tr>
            </thead>
            <tbody>
              {candidates.map((candidate) => (
                <tr key={candidate.id}>
                  <td>
                    {candidate.source_url ? (
                      <a href={candidate.source_url} target="_blank" rel="noreferrer">
                        {candidate.title}
                      </a>
                    ) : (
                      candidate.title
                    )}
                    {candidate.summary ? <div>{candidate.summary}</div> : null}
                  </td>
                  <td>{candidate.category}</td>
                  <td>{candidate.source_name ?? "-"}</td>
                  <td>{STATUS_LABELS[candidate.status]}</td>
                  <td>
                    {new Date(candidate.collected_at).toLocaleDateString("ko-KR")}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
