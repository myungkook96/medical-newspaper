import { supabase } from "./supabase";
import type { Article, Candidate, Category } from "./types";

/** 발행된 기사 목록. Supabase 미설정 시 빈 배열을 반환합니다. */
export async function fetchPublishedArticles(
  category?: Category,
): Promise<Article[]> {
  if (!supabase) return [];
  let query = supabase
    .from("articles")
    .select("*")
    .eq("status", "published")
    .order("is_top_story", { ascending: false })
    .order("published_at", { ascending: false, nullsFirst: false })
    .limit(60);
  if (category) query = query.eq("category", category);
  const { data, error } = await query;
  if (error) {
    console.error("기사 목록 조회 실패:", error.message);
    return [];
  }
  return (data ?? []) as Article[];
}

export async function fetchArticle(id: string): Promise<Article | null> {
  if (!supabase) return null;
  const { data, error } = await supabase
    .from("articles")
    .select("*")
    .eq("id", id)
    .eq("status", "published")
    .maybeSingle();
  if (error) {
    console.error("기사 조회 실패:", error.message);
    return null;
  }
  return (data as Article | null) ?? null;
}

export async function fetchCandidates(): Promise<Candidate[]> {
  if (!supabase) return [];
  const { data, error } = await supabase
    .from("candidates")
    .select("*")
    .order("collected_at", { ascending: false })
    .limit(100);
  if (error) {
    console.error("취재 후보 조회 실패:", error.message);
    return [];
  }
  return (data ?? []) as Candidate[];
}
