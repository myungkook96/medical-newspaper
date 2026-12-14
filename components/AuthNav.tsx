"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { isSupabaseConfigured, supabase } from "@/lib/supabase";

/**
 * 헤더 오른쪽 로그인 상태 표시.
 * Supabase 미연결 시에는 아무것도 표시하지 않습니다.
 */
export default function AuthNav() {
  const router = useRouter();
  const [email, setEmail] = useState<string | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!supabase) return;
    let active = true;
    void supabase.auth.getSession().then(({ data }) => {
      if (!active) return;
      setEmail(data.session?.user.email ?? null);
      setReady(true);
    });
    const { data: listener } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        setEmail(session?.user.email ?? null);
        setReady(true);
      },
    );
    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  if (!isSupabaseConfigured || !ready) return null;

  if (!email) {
    return <Link href="/login">편집자 로그인</Link>;
  }

  return (
    <span className="auth-nav">
      <span className="auth-email" title={email}>
        {email}
      </span>
      <button
        type="button"
        className="auth-logout"
        onClick={() => {
          void supabase?.auth.signOut().then(() => {
            setEmail(null);
            router.refresh();
          });
        }}
      >
        로그아웃
      </button>
    </span>
  );
}
