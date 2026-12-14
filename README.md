# 의료 신문 편집국

의료 정보·데이터·신의료기술을 매일 발행하는 일인 인터넷 의료 신문 웹사이트입니다.
Next.js(App Router, TypeScript)로 만들어 Vercel에 배포하고, 기사와 취재 후보 데이터는
Supabase(무료 요금제)에 저장합니다.

## 기능

- **오늘의 지면** (`/`): 발행된 기사 목록, 분야 필터(의료정보·신약/임상·의료데이터·
  신의료기술·생활의료·정책), 톱기사 강조
- **기사 상세** (`/article/[id]`): 제목·부제목·본문·이미지·태그·근거 자료
- **편집국** (`/editorial`): 제목·부제목·본문·분야·태그·근거 자료 작성/수정,
  초안 저장과 발행 (Supabase 연결 시 편집자 로그인 필요)
- **편집자 로그인** (`/login`): Supabase Auth 이메일/비밀번호 로그인·가입.
  로그인하면 편집국으로 이동하고, 헤더와 편집국에 로그인한 이메일과
  로그아웃 버튼이 표시됩니다.
- **금지 표현 검사**: 완치·기적·부작용 없음·최고·보장·100%·단번에·특효 등
  과장·단정 표현을 실시간으로 찾아 목록으로 보여주고, 한 번에 모두 제거할 수
  있으며, 금지 표현이 남아 있으면 발행이 차단됩니다.
  이 검사는 편집 보조 기준이며, 발행 전 최종 검토는 편집국장의 책임입니다.
- **취재 후보** (`/candidates`): 수집된 소재 목록
- **AI 초안/이미지** (`/api/draft`, `/api/image`): 현재는 스텁입니다.
  AI 제공자 키가 없으면 "설정되지 않음" 안내를 반환합니다. (아래 참고)

Supabase 환경 변수가 없으면 가짜 데이터를 보여주지 않고 설정 안내를 표시합니다.
편집국에서 작성 중인 내용은 브라우저에 임시 저장됩니다.

## 로컬 실행

```bash
npm install
cp .env.example .env.local   # 아래 Supabase 값을 채우세요
npm run dev                  # http://localhost:3000
```

프로덕션 빌드 확인:

```bash
npm run build
npm start
```

## Supabase 설정 (무료 요금제)

1. [supabase.com](https://supabase.com)에서 계정을 만들고 새 프로젝트를 생성합니다.
   (무료 요금제로 충분합니다. 단, 무료 프로젝트는 일정 기간 사용하지 않으면
   일시 중지될 수 있으니 대시보드에서 다시 활성화하세요.)
2. 프로젝트 대시보드 **SQL Editor**에서 `supabase/schema.sql` 전체를 실행합니다.
   `articles`(기사), `candidates`(취재 후보) 테이블과 인덱스, RLS 정책이 만들어집니다.
3. **Project Settings > API**에서 Project URL과 anon public 키를 복사합니다.
4. 로컬 `.env.local`과 Vercel 환경 변수에 등록합니다.

```bash
NEXT_PUBLIC_SUPABASE_URL=        # Project URL
NEXT_PUBLIC_SUPABASE_ANON_KEY=   # anon public 키
```

> anon 키는 브라우저에 공개되는 키이며, 데이터 보호는 RLS 정책이 담당합니다.
> `service_role` 키는 절대 클라이언트나 저장소에 넣지 마세요.

### 편집자 계정 만들기와 로그인

기본 RLS 정책은 **발행된 기사만 누구나 읽기**를 허용하고, 기사 작성/수정과
후보 관리는 로그인한 사용자(`authenticated`)만 허용합니다. 편집국에서 서버
저장·발행을 하려면 편집자 계정으로 로그인해야 합니다. 계정은 두 가지
방법으로 만들 수 있습니다.

**방법 1: Supabase 대시보드에서 직접 추가 (권장)**

1. Supabase 프로젝트 대시보드 **Authentication > Users**로 이동합니다.
2. **Add user > Create new user**를 눌러 편집자 이메일과 비밀번호를 입력합니다.
3. **Auto Confirm User**를 켜면 이메일 확인 없이 바로 로그인할 수 있습니다.
4. 사이트의 `/login` 페이지에서 그 이메일과 비밀번호로 로그인합니다.

**방법 2: 사이트 로그인 페이지에서 가입**

1. 사이트의 `/login` 페이지에서 "계정이 없으면 가입하기"를 누르고
   이메일과 비밀번호를 입력해 가입합니다.
2. Supabase 설정(**Authentication > Providers > Email**의 Confirm email)에
   따라 이메일 확인이 필요할 수 있습니다. 확인 메일이 오면 인증을 마친 뒤
   로그인하세요. 확인 메일이 오지 않으면 스팸함을 확인하거나, 방법 1로
   대시보드에서 계정을 만들고 Auto Confirm을 켜세요.

> **주의:** RLS 정책은 "로그인한 사용자" 전체에게 쓰기를 허용합니다.
> 가입이 열려 있으면 누구나 계정을 만들어 기사를 쓸 수 있으므로, 편집자
> 계정을 만든 뒤에는 Supabase 대시보드 **Authentication** 설정에서 신규
> 가입(Allow new users to sign up)을 끄는 것을 권장합니다.

익명 편집 허용 정책(`schema.sql` 하단 주석)은 더 이상 필요하지 않습니다.
주석을 해제하면 주소를 아는 누구나 기사를 쓸 수 있으니 켜지 마세요.

## GitHub에 올리기

```bash
git init
git add .
git commit -m "의료 신문 편집국 초기 버전"
git branch -M main
git remote add origin https://github.com/<사용자명>/<저장소명>.git
git push -u origin main
```

`.env.local` 등 환경 변수 파일은 `.gitignore`로 제외되어 커밋되지 않습니다.
저장소를 먼저 GitHub에서 만들어 두거나, GitHub CLI(`gh repo create`)를 사용하세요.

## Vercel 배포

1. [vercel.com](https://vercel.com)에 GitHub 계정으로 로그인합니다.
2. **Add New > Project**에서 위 GitHub 저장소를 Import합니다.
   프레임워크는 Next.js로 자동 감지됩니다.
3. **Environment Variables**에 `NEXT_PUBLIC_SUPABASE_URL`,
   `NEXT_PUBLIC_SUPABASE_ANON_KEY`를 등록합니다.
4. **Deploy**를 누르면 배포가 끝나고 `*.vercel.app` 주소가 발급됩니다.
   이후 `main` 브랜치에 push할 때마다 자동으로 다시 배포됩니다.

무료(Hobby) 요금제로 개인 신문 운영에는 충분합니다. 사용량이 늘면
Vercel/Supabase 대시보드에서 한도를 확인하세요.

## AI 초안·이미지 생성 연결 (선택)

`/api/draft`와 `/api/image`는 스텁입니다. 사용할 AI 제공자를 정한 뒤:

1. 제공자 API 키를 서버 환경 변수 `AI_API_KEY`로 등록합니다.
   (로컬 `.env.local`, Vercel 환경 변수. `NEXT_PUBLIC_` 접두사를 붙이지 마세요.)
2. 각 라우트 파일의 TODO 위치에서 제공자 API를 호출해
   초안(제목·부제목·본문) 또는 이미지 URL을 반환하도록 구현합니다.

키가 설정되지 않은 동안에는 두 API 모두 생성하지 않고 설정 안내를 반환하므로,
연결 전에도 사이트의 나머지 기능은 정상 동작합니다.

## 구조

```
app/            페이지와 API 라우트 (지면, 기사, 편집국, 취재 후보, 로그인)
components/     기사 카드, 편집 폼, 설정 안내, 헤더 로그인 상태
lib/            Supabase 클라이언트, 데이터 조회, 금지 표현 사전/검사, 타입
supabase/       schema.sql (테이블·인덱스·RLS)
```
