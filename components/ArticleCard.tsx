import Link from "next/link";
import type { Article } from "@/lib/types";

function formatDate(iso: string | null): string {
  if (!iso) return "";
  return new Date(iso).toLocaleDateString("ko-KR", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

export default function ArticleCard({
  article,
  featured = false,
}: {
  article: Article;
  featured?: boolean;
}) {
  return (
    <article className={featured ? "card card-featured" : "card"}>
      {article.image_url ? (
        // 외부 이미지 URL을 그대로 사용합니다.
        // eslint-disable-next-line @next/next/no-img-element
        <img src={article.image_url} alt="" className="card-image" />
      ) : null}
      <p className="card-meta">
        <span className="badge">{article.category}</span>
        {article.is_top_story ? <span className="badge badge-top">톱기사</span> : null}
        <time>{formatDate(article.published_at ?? article.created_at)}</time>
      </p>
      <h2 className="card-title">
        <Link href={`/article/${article.id}`}>{article.title}</Link>
      </h2>
      {article.subtitle ? <p className="card-subtitle">{article.subtitle}</p> : null}
      <p className="card-excerpt">{article.body.slice(0, featured ? 220 : 120)}…</p>
    </article>
  );
}
