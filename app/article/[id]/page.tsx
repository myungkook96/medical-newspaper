import Link from "next/link";
import { notFound } from "next/navigation";
import SetupNotice from "@/components/SetupNotice";
import { fetchArticle } from "@/lib/data";
import { isSupabaseConfigured } from "@/lib/supabase";

export const dynamic = "force-dynamic";

export default async function ArticlePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  if (!isSupabaseConfigured) return <SetupNotice />;
  const { id } = await params;
  const article = await fetchArticle(id);
  if (!article) notFound();

  const date = new Date(article.published_at ?? article.created_at).toLocaleDateString(
    "ko-KR",
    { year: "numeric", month: "long", day: "numeric" },
  );

  return (
    <article className="article-body">
      <p className="card-meta">
        <span className="badge">{article.category}</span>
        {article.is_top_story ? <span className="badge badge-top">톱기사</span> : null}
        <time>{date}</time>
      </p>
      <h1>{article.title}</h1>
      {article.subtitle ? <p className="article-subtitle">{article.subtitle}</p> : null}
      {article.image_url ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={article.image_url} alt="" className="article-image" />
      ) : null}
      <div className="article-text">{article.body}</div>
      {article.tags.length > 0 ? (
        <p className="article-tags">
          {article.tags.map((tag) => `#${tag}`).join(" ")}
        </p>
      ) : null}
      {article.sources.length > 0 ? (
        <div className="article-sources">
          <strong>근거 자료</strong>
          <ul>
            {article.sources.map((source, i) => (
              <li key={i}>
                {source.url ? (
                  <a href={source.url} target="_blank" rel="noreferrer">
                    {source.title}
                  </a>
                ) : (
                  source.title
                )}
              </li>
            ))}
          </ul>
        </div>
      ) : null}
      <p>
        <Link href="/">← 오늘의 지면으로</Link>
      </p>
    </article>
  );
}
