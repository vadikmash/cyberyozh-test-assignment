"use client";

import Link from "next/link";
import { useId, useMemo, useRef, useState, useSyncExternalStore } from "react";
import type { FormEvent } from "react";
import { createComment } from "@/app/actions";
import {
  parseSessionComments,
  readCommentSnapshot,
  saveSessionComment,
  subscribeToComments,
} from "@/lib/session-comments";
import { COMMENT_LIMITS, type Comment, type Post } from "@/lib/types";
import styles from "./discussion.module.css";

const emptySnapshot = () => null;
const failureMessage = "Couldn’t post your comment. Please try again.";

function CommentForm({ postId }: { postId: number }) {
  const id = useId();
  const submitting = useRef(false);
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting.current) return;

    const form = event.currentTarget;
    const data = new FormData(form);
    const draft = {
      name: String(data.get("name") ?? "").trim(),
      email: String(data.get("email") ?? "").trim(),
      body: String(data.get("body") ?? "").trim(),
    };

    for (const field of ["name", "body"] as const) {
      if (draft[field]) continue;
      const control = form.elements.namedItem(field) as
        HTMLInputElement | HTMLTextAreaElement;
      control.setCustomValidity(
        field === "name" ? "Enter your name." : "Write a comment.",
      );
      control.reportValidity();
      return;
    }

    submitting.current = true;
    setPending(true);
    setMessage("");
    try {
      const confirmed = await createComment(postId, draft);
      if (!confirmed) {
        setMessage(failureMessage);
        return;
      }
      const persisted = saveSessionComment(confirmed);
      form.reset();
      setMessage(
        persisted
          ? "Comment posted."
          : "Comment posted. Your browser couldn’t save it for refresh.",
      );
    } catch {
      setMessage(failureMessage);
    } finally {
      submitting.current = false;
      setPending(false);
    }
  }

  return (
    <form
      className={styles.form}
      method="post"
      onSubmit={submit}
      aria-labelledby={`${id}-heading`}
    >
      <h2 id={`${id}-heading`}>Leave a comment</h2>
      <p className={styles.note}>
        Your comments stay in this tab until you close it. All fields are
        required.
      </p>
      <div className={styles.identity}>
        <label htmlFor={`${id}-name`}>
          Name
          <input
            id={`${id}-name`}
            name="name"
            type="text"
            autoComplete="name"
            required
            maxLength={COMMENT_LIMITS.name}
            readOnly={pending}
            onInput={(event) => event.currentTarget.setCustomValidity("")}
          />
        </label>
        <label htmlFor={`${id}-email`}>
          Email
          <input
            id={`${id}-email`}
            name="email"
            type="email"
            autoComplete="email"
            required
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            maxLength={COMMENT_LIMITS.email}
            readOnly={pending}
          />
        </label>
      </div>
      <label htmlFor={`${id}-body`}>
        Comment
        <textarea
          id={`${id}-body`}
          name="body"
          rows={4}
          required
          maxLength={COMMENT_LIMITS.body}
          readOnly={pending}
          onInput={(event) => event.currentTarget.setCustomValidity("")}
        />
      </label>
      <div className={styles.formFooter}>
        <button className="button" type="submit" disabled={pending}>
          {pending ? "Posting…" : "Post comment"}
        </button>
        <p
          role="status"
          className={
            message === failureMessage ? styles.error : styles.feedback
          }
        >
          {message}
        </p>
      </div>
    </form>
  );
}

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
        <CommentForm key={post.id} postId={post.id} />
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
