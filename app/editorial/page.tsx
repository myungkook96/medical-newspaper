import EditorialForm from "@/components/EditorialForm";

export default function EditorialPage() {
  return (
    <>
      <h2>편집국</h2>
      <p>
        제목·부제목·본문을 작성하고 금지 표현 검사를 통과하면 발행할 수
        있습니다.
      </p>
      <EditorialForm />
    </>
  );
}
