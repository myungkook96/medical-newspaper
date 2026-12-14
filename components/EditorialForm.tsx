"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { checkProhibited, removeProhibited } from "@/lib/prohibited";
import { isSupabaseConfigured, supabase } from "@/lib/supabase";
import { CATEGORIES, type Article, type Category, type SourceRef } from "@/lib/types";

const LOCAL_KEY = "medical-newspaper-draft";

interface FormState {
  id: string | null;
  title: string;
  subtitle: string;
  body: string;
  category: Category;
  tags: string;
  sourcesText: string;
  imageUrl: string;
  isTopStory: boolean;
  status: "draft" | "published";
}

const EMPTY: FormState = {
  id: null,
  title: "",
  subtitle: "",
  body: "",
  category: "의료정보",
  tags: "",
  sourcesText: "",
  imageUrl: "",
  isTopStory: false,
  status: "draft",
};

function parseSources(text: string): SourceRef[] {
  return text
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const [title, url] = line.split("|").map((part) => part.trim());
      return url ? { title, url } : { title };
    });
}

function sourcesToText(sources: SourceRef[]): string {
  return sources
    .map((s) => (s.url ? `${s.title} | ${s.url}` : s.title))
    .join("\n");
}

export default function EditorialForm() {
  const [form, setForm] = useState<FormState>(EMPTY);
  const [message, setMessage] = useState<string>("");
  const [saving, setSaving] = useState(false);
  const [savedArticles, setSavedArticles] = useState<Article[]>([]);
  const [authEmail, setAuthEmail] = useState<string | null>(null);
  const [authChecking, setAuthChecking] = useState(isSupabaseConfigured);

  const violations = useMemo(
    () =>
      checkProhibited({
        title: form.title,
        subtitle: form.subtitle,
        body: form.body,
      }),
    [form.title, form.subtitle, form.body],
  );
  const violationTotal = violations.reduce((sum, v) => sum + v.count, 0);

  // 브라우저에 임시 저장해 새로고침해도 작성 중 내용이 남습니다.
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(LOCAL_KEY);
      if (raw) setForm({ ...EMPTY, ...(JSON.parse(raw) as Partial<FormState>) });
    } catch {
      // 무시
    }
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(LOCAL_KEY, JSON.stringify(form));
    } catch {
      // 무시
    }
  }, [form]);

  async function refreshSaved() {
    if (!supabase) return;
    const { data } = await supabase
      .from("articles")
      .select("*")
      .order("updated_at", { ascending: false })
      .limit(20);
    setSavedArticles((data ?? []) as Article[]);
  }

  // 로그인 상태 확인 (Supabase 연결 시에만). RLS 정책상 기사 쓰기는
  // 로그인한 편집자(authenticated)만 허용됩니다.
  useEffect(() => {
    if (!supabase) return;
    let active = true;
    void supabase.auth.getSession().then(({ data }) => {
      if (!active) return;
      setAuthEmail(data.session?.user.email ?? null);
      setAuthChecking(false);
    });
    const { data: listener } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        setAuthEmail(session?.user.email ?? null);
        setAuthChecking(false);
      },
    );
    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (authEmail) void refreshSaved();
    else setSavedArticles([]);
    // refreshSaved는 매 렌더 새로 만들어지므로 authEmail 변화에만 반응합니다.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authEmail]);

  function update<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  function removeAllViolations() {
    setForm((prev) => ({
      ...prev,
      title: removeProhibited(prev.title),
      subtitle: removeProhibited(prev.subtitle),
      body: removeProhibited(prev.body),
    }));
    setMessage("금지 표현을 모두 제거했습니다. 문장이 자연스러운지 확인하세요.");
  }

  async function save(nextStatus: "draft" | "published") {
    if (!form.title.trim() || !form.body.trim()) {
      setMessage("제목과 본문을 입력하세요.");
      return;
    }
    if (nextStatus === "published" && violationTotal > 0) {
      setMessage(
        `금지 표현 ${violationTotal}건이 남아 있어 발행할 수 없습니다. 먼저 제거하세요.`,
      );
      return;
    }
    if (!supabase) {
      setMessage(
        "Supabase가 아직 연결되지 않아 서버에 저장할 수 없습니다. 작성 내용은 이 브라우저에 임시 저장되고 있습니다.",
      );
      return;
    }
    if (!authEmail) {
      setMessage("로그인이 만료됐습니다. 다시 로그인한 뒤 저장하세요.");
      return;
    }
    setSaving(true);
    const payload = {
      title: form.title.trim(),
      subtitle: form.subtitle.trim() || null,
      body: form.body.trim(),
      category: form.category,
      tags: form.tags
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean),
      sources: parseSources(form.sourcesText),
      image_url: form.imageUrl.trim() || null,
      is_top_story: form.isTopStory,
      status: nextStatus,
      published_at:
        nextStatus === "published" ? new Date().toISOString() : null,
    };
    const result = form.id
      ? await supabase
          .from("articles")
          .update(payload)
          .eq("id", form.id)
          .select("*")
          .single()
      : await supabase.from("articles").insert(payload).select("*").single();
    setSaving(false);
    if (result.error) {
      setMessage(`저장 실패: ${result.error.message}`);
      return;
    }
    const saved = result.data as Article;
    update("id", saved.id);
    update("status", saved.status);
    setMessage(
      nextStatus === "published"
        ? "발행했습니다. 오늘의 지면에서 확인할 수 있습니다."
        : "초안을 저장했습니다.",
    );
    void refreshSaved();
  }

  async function callAi(kind: "draft" | "image") {
    setMessage("요청 중…");
    try {
      const res = await fetch(`/api/${kind}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: form.title, category: form.category }),
      });
      const data = (await res.json()) as { message?: string };
      setMessage(data.message ?? "응답을 확인할 수 없습니다.");
    } catch {
      setMessage("요청에 실패했습니다. 네트워크를 확인하세요.");
    }
  }

  function loadArticle(article: Article) {
    setForm({
      id: article.id,
      title: article.title,
      subtitle: article.subtitle ?? "",
      body: article.body,
      category: article.category,
      tags: article.tags.join(", "),
      sourcesText: sourcesToText(article.sources ?? []),
      imageUrl: article.image_url ?? "",
      isTopStory: article.is_top_story,
      status: article.status,
    });
    setMessage(`"${article.title}" 기사를 불러왔습니다.`);
  }

  async function signOut() {
    if (!supabase) return;
    await supabase.auth.signOut();
    setAuthEmail(null);
    setMessage("로그아웃했습니다.");
  }

  // Supabase 연결 상태에서는 로그인한 편집자만 편집국을 사용할 수 있습니다.
  if (isSupabaseConfigured && authChecking) {
    return <p>로그인 상태를 확인하고 있습니다…</p>;
  }
  if (isSupabaseConfigured && !authEmail) {
    return (
      <div className="notice" role="status">
        <strong>편집자 로그인이 필요합니다.</strong>
        <p>
          기사 저장·발행은 로그인한 편집자만 할 수 있습니다. 편집자 계정으로
          로그인한 뒤 다시 와 주세요.
        </p>
        <div className="buttons">
          <Link href="/login">
            <button type="button" className="primary">
              편집자 로그인하기
            </button>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="editorial">
      <section aria-label="기사 작성">
        {authEmail ? (
          <div className="auth-bar">
            <span>
              <strong>{authEmail}</strong> 편집자로 로그인 중
            </span>
            <button type="button" onClick={() => void signOut()}>
              로그아웃
            </button>
          </div>
        ) : null}
        {!isSupabaseConfigured ? (
          <div className="notice" role="status">
            <strong>Supabase 미연결 상태입니다.</strong>
            <p>
              기사 작성과 금지 표현 검사는 지금도 사용할 수 있고, 작성 내용은 이
              브라우저에 임시 저장됩니다. 서버 저장·발행은 Supabase 연결 후
              가능합니다.
            </p>
          </div>
        ) : null}

        <div className="field">
          <label htmlFor="title">제목</label>
          <input
            id="title"
            type="text"
            value={form.title}
            onChange={(e) => update("title", e.target.value)}
            placeholder="기사 제목"
          />
        </div>
        <div className="field">
          <label htmlFor="subtitle">부제목</label>
          <input
            id="subtitle"
            type="text"
            value={form.subtitle}
            onChange={(e) => update("subtitle", e.target.value)}
            placeholder="부제목 (선택)"
          />
        </div>
        <div className="field-row">
          <div className="field">
            <label htmlFor="category">분야</label>
            <select
              id="category"
              value={form.category}
              onChange={(e) => update("category", e.target.value as Category)}
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor="tags">태그 (쉼표 구분)</label>
            <input
              id="tags"
              type="text"
              value={form.tags}
              onChange={(e) => update("tags", e.target.value)}
              placeholder="독감, 예방접종"
            />
          </div>
        </div>
        <div className="field">
          <label htmlFor="body">본문</label>
          <textarea
            id="body"
            value={form.body}
            onChange={(e) => update("body", e.target.value)}
            placeholder="기사 본문을 작성하세요. 근거 자료를 함께 적어 두면 신뢰도가 높아집니다."
          />
        </div>
        <div className="field">
          <label htmlFor="sources">근거 자료 (한 줄에 하나, 제목 | URL)</label>
          <textarea
            id="sources"
            style={{ minHeight: 90 }}
            value={form.sourcesText}
            onChange={(e) => update("sourcesText", e.target.value)}
            placeholder={"질병관리청 보도자료 | https://example.org"}
          />
        </div>
        <div className="field">
          <label htmlFor="imageUrl">이미지 URL (선택)</label>
          <input
            id="imageUrl"
            type="url"
            value={form.imageUrl}
            onChange={(e) => update("imageUrl", e.target.value)}
            placeholder="https://…"
          />
        </div>
        <label className="checkbox-row">
          <input
            type="checkbox"
            checked={form.isTopStory}
            onChange={(e) => update("isTopStory", e.target.checked)}
          />
          톱기사로 고정
        </label>

        <div className="buttons">
          <button type="button" onClick={() => void save("draft")} disabled={saving}>
            초안 저장
          </button>
          <button
            type="button"
            className="primary"
            onClick={() => void save("published")}
            disabled={saving || violationTotal > 0}
            title={
              violationTotal > 0
                ? "금지 표현을 먼저 제거해야 발행할 수 있습니다"
                : undefined
            }
          >
            발행하기
          </button>
          <button
            type="button"
            onClick={() => {
              setForm(EMPTY);
              setMessage("새 기사 작성을 시작합니다.");
            }}
          >
            새 기사
          </button>
        </div>
        <div className="buttons">
          <button type="button" onClick={() => void callAi("draft")}>
            AI 초안 생성
          </button>
          <button type="button" onClick={() => void callAi("image")}>
            AI 이미지 생성
          </button>
        </div>
        {message ? (
          <p className="message" role="status">
            {message}
          </p>
        ) : null}

        {savedArticles.length > 0 ? (
          <>
            <h3>저장된 기사</h3>
            <ul>
              {savedArticles.map((article) => (
                <li key={article.id}>
                  <button type="button" onClick={() => loadArticle(article)}>
                    불러오기
                  </button>{" "}
                  [{article.status === "published" ? "발행" : "초안"}] {article.title}
                </li>
              ))}
            </ul>
          </>
        ) : null}
      </section>

      <aside className="panel" aria-label="금지 표현 검사">
        <h2>금지 표현 검사</h2>
        {violationTotal === 0 ? (
          <p className="status-ok">금지 표현이 없습니다. 발행할 수 있습니다.</p>
        ) : (
          <>
            <p className="status-ng">
              금지 표현 {violationTotal}건이 있어 발행이 차단됩니다.
            </p>
            <ul className="violation-list">
              {violations.map((v) => (
                <li key={v.term}>
                  <span className="violation-term">{v.term}</span> × {v.count} (
                  {v.fields.join(", ")}) — {v.reason}
                </li>
              ))}
            </ul>
            <button type="button" className="primary" onClick={removeAllViolations}>
              금지 표현 모두 제거
            </button>
          </>
        )}
        <p className="fine-print">
          이 검사는 과장·단정 표현을 걸러내는 편집 보조 기준입니다. 법령·심의
          기준의 최종 판단은 아니며, 발행 전 최종 검토는 편집국장의 책임입니다.
        </p>
      </aside>
    </div>
  );
}
