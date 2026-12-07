"use client";

import { useId, useRef, useState, type FormEvent } from "react";
import { createComment } from "@/app/actions";
import { saveSessionComment } from "@/lib/session-comments";
import { COMMENT_LIMITS, type CommentDraft } from "@/lib/types";
import { useHydrated } from "./use-hydrated";
import styles from "./discussion.module.css";

const requiredMessages = {
  name: "Enter your name.",
  email: "Enter your email address.",
  body: "Write a comment.",
};

type CommentControl = HTMLInputElement | HTMLTextAreaElement;

function CommentField({ name, label, pending }: {
  name: keyof CommentDraft;
  label: string;
  pending: boolean;
}) {
  const id = useId();
  const [error, setError] = useState("");

  function validate(control: CommentControl, showError: boolean) {
    const whitespaceOnly = control.value.length > 0 && !control.value.trim();
    control.setCustomValidity(whitespaceOnly ? requiredMessages[name] : "");
    if (showError) {
      let message = control.validationMessage;
      if (control.validity.valueMissing) message = requiredMessages[name];
      if (control.validity.typeMismatch) message = "Enter an email address such as name@example.com.";
      setError(message);
    }
  }

  const props = {
    id,
    name,
    required: true,
    readOnly: pending,
    maxLength: COMMENT_LIMITS[name],
    "aria-invalid": Boolean(error),
    "aria-describedby": error ? `${id}-error` : undefined,
    onInvalid: (event: FormEvent<CommentControl>) => validate(event.currentTarget, true),
    onInput: (event: FormEvent<CommentControl>) => validate(event.currentTarget, Boolean(error)),
    onBlur: (event: FormEvent<CommentControl>) => validate(event.currentTarget, Boolean(error || event.currentTarget.value)),
  };

  return (
    <div className={styles.field}>
      <label htmlFor={id}>{label}</label>
      {name === "body" ? (
        <textarea {...props} rows={4} />
      ) : name === "email" ? (
        <input {...props} type="email" autoComplete="email" autoCapitalize="none" autoCorrect="off" spellCheck={false} />
      ) : (
        <input {...props} type="text" autoComplete="name" />
      )}
      {error && <p id={`${id}-error`} className={styles.error}>{error}</p>}
    </div>
  );
}

const failureMessage = "Couldn’t post your comment. Please try again.";

export function CommentForm({ postId }: { postId: number }) {
  const id = useId();
  const hydrated = useHydrated();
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
      control.setCustomValidity(requiredMessages[field]);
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
        <CommentField name="name" label="Name" pending={pending} />
        <CommentField name="email" label="Email" pending={pending} />
      </div>
      <CommentField name="body" label="Comment" pending={pending} />
      <div className={styles.formFooter}>
        <button className="button" type="submit" disabled={!hydrated} aria-disabled={!hydrated || pending}>
          {pending ? "Posting…" : "Post comment"}
        </button>
        <p
          role="status"
          className={
            message === failureMessage ? styles.error : styles.feedback
          }
        >
          {hydrated ? message : "Posting requires JavaScript. If the button stays disabled, enable JavaScript or reload the page."}
        </p>
      </div>
    </form>
  );
}
