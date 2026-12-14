export default function SetupNotice() {
  return (
    <div className="notice" role="status">
      <strong>데이터베이스가 아직 연결되지 않았습니다.</strong>
      <p>
        Supabase 프로젝트를 만들고 <code>supabase/schema.sql</code>을 실행한 뒤,
        환경 변수 <code>NEXT_PUBLIC_SUPABASE_URL</code>과{" "}
        <code>NEXT_PUBLIC_SUPABASE_ANON_KEY</code>를 등록하면 기사와 취재 후보가
        여기에 표시됩니다. 자세한 순서는 README.md를 참고하세요.
      </p>
    </div>
  );
}
