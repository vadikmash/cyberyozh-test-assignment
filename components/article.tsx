import Link from "next/link";
import type { Post } from "@/lib/types";

export function Article({ post }: { post: Post }) {
  return (
    <div className="shell">
      <article className="article-page">
        <Link href="/#post-index" className="back-link"><span aria-hidden="true">←</span> Post index</Link>
        <header className="article-heading">
          <span className="eyebrow article-number">Post {String(post.id).padStart(3, "0")}</span>
          <h1>{post.title}</h1>
        </header>
        <p className="article-body">{post.body}</p>
        <div className="article-actions">
          <Link className="button" href={`/post-${post.id}-comments`}>
            Read comments <span aria-hidden="true">→</span>
          </Link>
        </div>
      </article>
    </div>
  );
}
