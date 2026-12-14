import Link from "next/link";
import ArticleCard from "@/components/ArticleCard";
import SetupNotice from "@/components/SetupNotice";
import { fetchPublishedArticles } from "@/lib/data";
import { isSupabaseConfigured } from "@/lib/supabase";
import { CATEGORIES, type Category } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function FrontPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string }>;
}) {
  const { category: rawCategory } = await searchParams;
  const category = CATEGORIES.includes(rawCategory as Category)
    ? (rawCategory as Category)
    : undefined;
  const articles = await fetchPublishedArticles(category);
  const [topStory, ...rest] = articles;

  return (
    <>
      <nav className="category-tabs" aria-label="분야별 보기">
        <Link href="/" className={!category ? "active" : undefined}>
          전체
        </Link>
        {CATEGORIES.map((c) => (
          <Link
            key={c}
            href={`/?category=${encodeURIComponent(c)}`}
            className={category === c ? "active" : undefined}
          >
            {c}
          </Link>
        ))}
      </nav>

      {!isSupabaseConfigured ? (
        <SetupNotice />
      ) : articles.length === 0 ? (
        <div className="empty">
          <p>
            아직 발행된 기사가 없습니다. <Link href="/editorial">편집국</Link>에서
            첫 기사를 작성해 발행해 보세요.
          </p>
        </div>
      ) : (
        <section className="grid" aria-label="오늘의 지면">
          {topStory ? <ArticleCard article={topStory} featured /> : null}
          {rest.map((article) => (
            <ArticleCard key={article.id} article={article} />
          ))}
        </section>
      )}
    </>
  );
}
