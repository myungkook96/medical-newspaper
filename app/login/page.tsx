"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { isSupabaseConfigured, supabase } from "@/lib/supabase";

type Mode = "sign-in" | "sign-up";

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>("sign-in");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [signedInEmail, setSignedInEmail] = useState<string | null>(null);
  const [checking, setChecking] = useState(isSupabaseConfigured);

  useEffect(() => {
    if (!supabase) return;
    let active = true;
    void supabase.auth.getSession().then(({ data }) => {
      if (!active) return;
      setSignedInEmail(data.session?.user.email ?? null);
      setChecking(false);
    });
    const { data: listener } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        setSignedInEmail(session?.user.email ?? null);
        setChecking(false);
      },
    );
    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!supabase) return;
    if (!email.trim() || !password) {
      setMessage("이메일과 비밀번호를 입력하세요.");
      return;
    }
    setBusy(true);
    setMessage("");
    try {
      if (mode === "sign-in") {
        const { error } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (error) {
          setMessage(
            `로그인 실패: ${error.message} 이메일과 비밀번호를 확인하세요.`,
          );
          return;
        }
        setMessage("로그인했습니다. 편집국으로 이동합니다.");
        router.push("/editorial");
        router.refresh();
      } else {
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
        });
        if (error) {
          setMessage(`가입 실패: ${error.message}`);
          return;
        }
        if (data.session) {
          setMessage("가입하고 로그인했습니다. 편집국으로 이동합니다.");
          router.push("/editorial");
          router.refresh();
        } else {
          setMessage(
            "가입 신청이 접수됐습니다. Supabase 설정에 따라 이메일 확인이 필요할 수 있으니, 받은편지함에서 확인 메일을 열어 인증한 뒤 로그인하세요.",
          );
          setMode("sign-in");
        }
      }
    } finally {
      setBusy(false);
    }
  }

  async function signOut() {
    if (!supabase) return;
    await supabase.auth.signOut();
    setSignedInEmail(null);
    setMessage("로그아웃했습니다.");
    router.refresh();
  }

  if (!isSupabaseConfigured) {
    return (
      <>
        <h2>편집자 로그인</h2>
        <div className="notice" role="status">
          <strong>Supabase가 아직 연결되지 않았습니다.</strong>
          <p>
            환경 변수 <code>NEXT_PUBLIC_SUPABASE_URL</code>과{" "}
            <code>NEXT_PUBLIC_SUPABASE_ANON_KEY</code>를 등록하면 편집자
            로그인을 사용할 수 있습니다. 자세한 순서는 README.md를 참고하세요.
          </p>
        </div>
      </>
    );
  }

  if (checking) {
    return (
      <>
        <h2>편집자 로그인</h2>
        <p>로그인 상태를 확인하고 있습니다…</p>
      </>
    );
  }

  if (signedInEmail) {
    return (
      <>
        <h2>편집자 로그인</h2>
        <div className="notice" role="status">
          <strong>{signedInEmail}</strong> 계정으로 로그인되어 있습니다.
          <div className="buttons">
            <Link href="/editorial">
              <button type="button" className="primary">
                편집국으로 가기
              </button>
            </Link>
            <button type="button" onClick={() => void signOut()}>
              로그아웃
            </button>
          </div>
        </div>
        {message ? (
          <p className="message" role="status">
            {message}
          </p>
        ) : null}
      </>
    );
  }

  return (
    <>
      <h2>편집자 로그인</h2>
      <p>
        기사 저장·발행은 로그인한 편집자만 할 수 있습니다. 편집자 계정으로
        로그인하세요.
      </p>
      <form className="login-box" onSubmit={(e) => void submit(e)}>
        <div className="field">
          <label htmlFor="email">이메일</label>
          <input
            id="email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="editor@example.com"
            required
          />
        </div>
        <div className="field">
          <label htmlFor="password">비밀번호</label>
          <input
            id="password"
            type="password"
            autoComplete={mode === "sign-in" ? "current-password" : "new-password"}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="비밀번호"
            required
          />
        </div>
        <div className="buttons">
          <button type="submit" className="primary" disabled={busy}>
            {busy
              ? "처리 중…"
              : mode === "sign-in"
                ? "로그인"
                : "편집자 계정 만들기"}
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => {
              setMode(mode === "sign-in" ? "sign-up" : "sign-in");
              setMessage("");
            }}
          >
            {mode === "sign-in" ? "계정이 없으면 가입하기" : "이미 계정이 있으면 로그인"}
          </button>
        </div>
        {message ? (
          <p className="message" role="status">
            {message}
          </p>
        ) : null}
        <p className="fine-print">
          가입 시 Supabase 설정에 따라 이메일 확인이 필요할 수 있습니다.
          확인 메일이 오면 인증을 마친 뒤 로그인하세요.
        </p>
      </form>
    </>
  );
}
