"use client";

import Link from "next/link";
import { useMemo, useSyncExternalStore } from "react";
import { CommentForm } from "./comment-form";
import {
  parseSessionComments,
  readCommentSnapshot,
  subscribeToComments,
} from "@/lib/session-comments";
import type { Comment, Post } from "@/lib/types";
import styles from "./discussion.module.css";

const emptySnapshot = () => null;

export function Discussion({
  post,
  comments,
}: {
  post: Post;
  comments: Comment[];
}) {
  const snapshot = useSyncExternalStore(
    subscribeToComments,
    () => readCommentSnapshot(post.id),
    emptySnapshot,
  );
  const saved = useMemo(
    () => parseSessionComments(snapshot, post.id),
    [snapshot, post.id],
  );
  const entries = [
    ...saved.map((comment) => ({
      comment,
      key: `session-${comment.localKey}`,
    })),
    ...comments.map((comment) => ({ comment, key: `api-${comment.id}` })),
  ];

  return (
    <div className={`shell ${styles.page}`}>
      <div className={styles.column}>
        <Link className="back-link" href={`/post-${post.id}`}>
          <span aria-hidden="true">←</span> Back to article
        </Link>
        <header className={styles.heading}>
          <div className="eyebrow">
            Article {String(post.id).padStart(3, "0")}
          </div>
          <h1>Discussion</h1>
          <p>{post.title}</p>
        </header>
        <CommentForm postId={post.id} />
        <section className={styles.responses} aria-label="Reader comments">
          <h2>
            Comments <span>({entries.length})</span>
          </h2>
          {entries.length === 0 && (
            <p className={styles.note}>Be the first to leave a comment.</p>
          )}
          <ol className={styles.comments}>
            {entries.map(({ comment, key }) => (
              <li key={key}>
                <h3>{comment.name}</h3>
                <p className={styles.email}>{comment.email}</p>
                <p className={styles.body}>{comment.body}</p>
              </li>
            ))}
          </ol>
        </section>
      </div>
    </div>
  );
}
