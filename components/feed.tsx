"use client";

import Image from "next/image";
import Link from "next/link";
import { useRef, useState } from "react";
import { loadMorePosts } from "@/app/actions";
import { PAGE_SIZE, type Post } from "@/lib/types";

export function Feed({ initialPosts }: { initialPosts: Post[] }) {
  const [posts, setPosts] = useState(initialPosts);
  const [hasMore, setHasMore] = useState(initialPosts.length === PAGE_SIZE);
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);
  const [message, setMessage] = useState("");
  const loadingRef = useRef(false);
  const button = useRef<HTMLButtonElement>(null);
  const focusPost = useRef<number | null>(null);

  async function loadNext() {
    if (loadingRef.current || !hasMore) return;
    loadingRef.current = true;
    setLoading(true);
    setFailed(false);
    setMessage("");

    try {
      const next = await loadMorePosts(posts.length);
      if (!next) throw new Error("Page unavailable");
      if (next.length && document.activeElement === button.current) {
        focusPost.current = next[0].id;
      }
      setPosts((current) => [...current, ...next]);
      setHasMore(next.length === PAGE_SIZE);
      setMessage(next.length ? `${next.length} more posts loaded.` : "All posts loaded.");
    } catch {
      setFailed(true);
      setMessage("The next posts couldn’t load. Please try again.");
    } finally {
      loadingRef.current = false;
      setLoading(false);
    }
  }

  return (
    <div className="shell">
      <section className="hero" aria-labelledby="reader-title">
        <div className="hero-copy">
          <h1 id="reader-title">The Reading <em>Room.</em></h1>
          <p>Browse the collection, open a post, and join the conversation in the margins.</p>
          <a className="browse-link" href="#post-index">Browse posts <span aria-hidden="true">↓</span></a>
        </div>
        <div className="hero-art">
          <Image src="/folio.webp" width={1000} height={545} sizes="(max-width: 700px) 100vw, 52vw" preload alt="A blue and ivory print of an open book with its pages fanned out." />
        </div>
      </section>

      <section className="post-index" aria-labelledby="post-index">
        <header className="index-heading">
          <h2 id="post-index" tabIndex={-1}>Post index</h2>
          <span className="eyebrow post-count">{posts.length} {posts.length === 1 ? "post" : "posts"} shown</span>
        </header>
        <div className="post-grid">
          {posts.map((post) => (
            <article className="post-card" key={post.id}>
              <div className="card-meta">
                <span className="eyebrow">Post {String(post.id).padStart(3, "0")}</span>
                <span className="card-arrow" aria-hidden="true">↗</span>
              </div>
              <h3>
                <Link
                  href={`/post-${post.id}`}
                  prefetch={false}
                  ref={(link) => {
                    if (link && focusPost.current === post.id) {
                      focusPost.current = null;
                      link.focus();
                    }
                  }}
                >{post.title}</Link>
              </h3>
              <p>{post.body}</p>
            </article>
          ))}
        </div>
        <div className="feed-controls">
          <p role="status" className={failed ? "feed-error" : "visually-hidden"}>{message}</p>
          {hasMore ? (
            <button type="button" className="button" ref={button} aria-disabled={loading} onClick={loadNext}>
              {loading ? "Loading…" : failed ? "Try again" : "Show More"}
              <span aria-hidden="true">↓</span>
            </button>
          ) : <p className="end-note">{posts.length ? "End of the collection" : "There are no posts in the collection yet."}</p>}
        </div>
      </section>
    </div>
  );
}
