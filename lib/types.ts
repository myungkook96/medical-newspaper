export const CATEGORIES = [
  "의료정보",
  "신약/임상",
  "의료데이터",
  "신의료기술",
  "생활의료",
  "정책",
] as const;

export type Category = (typeof CATEGORIES)[number];

export type ArticleStatus = "draft" | "published";

export interface SourceRef {
  title: string;
  url?: string;
}

export interface Article {
  id: string;
  title: string;
  subtitle: string | null;
  body: string;
  category: Category;
  tags: string[];
  sources: SourceRef[];
  image_url: string | null;
  is_top_story: boolean;
  status: ArticleStatus;
  published_at: string | null;
  created_at: string;
  updated_at: string;
}

export type CandidateStatus = "new" | "reviewing" | "used" | "discarded";

export interface Candidate {
  id: string;
  title: string;
  summary: string | null;
  category: Category;
  source_name: string | null;
  source_url: string | null;
  status: CandidateStatus;
  collected_at: string;
  created_at: string;
}
