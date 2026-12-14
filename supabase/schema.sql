-- 의료 신문 편집국 Supabase 스키마
-- Supabase 대시보드 > SQL Editor 에서 이 파일 전체를 실행하세요.

create extension if not exists "pgcrypto";

-- 기사 테이블 ------------------------------------------------------------
create table if not exists public.articles (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  subtitle text,
  body text not null default '',
  category text not null default '의료정보'
    check (category in ('의료정보', '신약/임상', '의료데이터', '신의료기술', '생활의료', '정책')),
  tags text[] not null default '{}',
  -- 근거 자료: [{"title": "...", "url": "https://..."}, ...]
  sources jsonb not null default '[]'::jsonb,
  image_url text,
  is_top_story boolean not null default false,
  status text not null default 'draft'
    check (status in ('draft', 'published')),
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists articles_status_published_idx
  on public.articles (status, published_at desc);
create index if not exists articles_category_idx
  on public.articles (category, status);

-- 취재 후보 테이블 --------------------------------------------------------
create table if not exists public.candidates (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  summary text,
  category text not null default '의료정보'
    check (category in ('의료정보', '신약/임상', '의료데이터', '신의료기술', '생활의료', '정책')),
  source_name text,
  source_url text,
  status text not null default 'new'
    check (status in ('new', 'reviewing', 'used', 'discarded')),
  collected_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create index if not exists candidates_collected_idx
  on public.candidates (collected_at desc);
create index if not exists candidates_status_idx
  on public.candidates (status, collected_at desc);

-- updated_at 자동 갱신 ----------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists articles_set_updated_at on public.articles;
create trigger articles_set_updated_at
  before update on public.articles
  for each row execute function public.set_updated_at();

-- 행 수준 보안(RLS) -------------------------------------------------------
alter table public.articles enable row level security;
alter table public.candidates enable row level security;

-- 누구나 발행된 기사만 읽을 수 있습니다.
drop policy if exists "published articles are public" on public.articles;
create policy "published articles are public"
  on public.articles
  for select
  to anon, authenticated
  using (status = 'published');

-- 편집 쓰기 정책 ----------------------------------------------------------
-- 주의: 아래 정책은 로그인한 사용자(authenticated)에게만 기사 작성/수정/삭제와
-- 후보 관리를 허용합니다. 편집국 화면에서 저장·발행하려면 Supabase Auth로
-- 편집자 계정을 만들고 로그인 기능을 연결해야 합니다.
--
-- 일인 운영으로 빠르게 시작하려면, 로그인 연결 전까지 아래 "임시" 정책을
-- 주석 해제해 익명 쓰기를 허용할 수도 있습니다. 단, 이 경우 사이트 주소를
-- 아는 누구나 기사를 쓸 수 있으므로 운영 단계에서는 반드시 끄고
-- authenticated 정책만 남기세요.

drop policy if exists "editors can read all articles" on public.articles;
create policy "editors can read all articles"
  on public.articles
  for select
  to authenticated
  using (true);

drop policy if exists "editors can insert articles" on public.articles;
create policy "editors can insert articles"
  on public.articles
  for insert
  to authenticated
  with check (true);

drop policy if exists "editors can update articles" on public.articles;
create policy "editors can update articles"
  on public.articles
  for update
  to authenticated
  using (true)
  with check (true);

drop policy if exists "editors can delete articles" on public.articles;
create policy "editors can delete articles"
  on public.articles
  for delete
  to authenticated
  using (true);

drop policy if exists "editors can manage candidates" on public.candidates;
create policy "editors can manage candidates"
  on public.candidates
  for all
  to authenticated
  using (true)
  with check (true);

-- [임시] 익명 편집 허용 정책 (필요할 때만 주석 해제, 운영 시 제거)
-- create policy "temp anon read articles" on public.articles
--   for select to anon using (true);
-- create policy "temp anon write articles" on public.articles
--   for insert to anon with check (true);
-- create policy "temp anon update articles" on public.articles
--   for update to anon using (true) with check (true);
-- create policy "temp anon read candidates" on public.candidates
--   for select to anon using (true);
