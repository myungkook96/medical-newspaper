import { NextResponse } from "next/server";

/**
 * AI 기사 초안 생성 API (스텁).
 *
 * AI 제공자 키(AI_API_KEY)가 설정되지 않은 동안에는 생성하지 않고
 * 설정 안내를 반환합니다. 제공자를 정하면 이 라우트에서 해당 API를
 * 호출해 제목·부제목·본문 초안을 반환하도록 구현하세요.
 * 키는 서버 환경 변수로만 보관하고 클라이언트에 노출하지 마세요.
 */
export async function POST(request: Request) {
  const apiKey = process.env.AI_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      {
        configured: false,
        message:
          "AI 초안 생성이 아직 설정되지 않았습니다. 사용할 AI 제공자를 정하고 서버 환경 변수 AI_API_KEY를 등록한 뒤 이 API를 연결하세요. (README 참고)",
      },
      { status: 501 },
    );
  }

  const body = (await request.json().catch(() => ({}))) as {
    title?: string;
    category?: string;
  };

  // TODO: 선택한 AI 제공자 API 호출 구현.
  return NextResponse.json(
    {
      configured: true,
      message: `AI 키는 설정되어 있지만 제공자 연동 코드가 아직 구현되지 않았습니다. (요청 분야: ${body.category ?? "미지정"})`,
    },
    { status: 501 },
  );
}
