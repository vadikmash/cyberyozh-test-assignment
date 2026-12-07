import type { Comment } from "@/lib/types";

export type SessionComment = Comment & { localKey: string };

const memoryFallback = new Map<number, string>();
const commentsChanged = new EventTarget();

function storageKey(postId: number) {
  return `margin:post:${postId}:comments`;
}

export function readCommentSnapshot(postId: number) {
  const fallback = memoryFallback.get(postId);
  if (fallback !== undefined) return fallback;

  try {
    return sessionStorage.getItem(storageKey(postId));
  } catch {
    return null;
  }
}

export function parseSessionComments(
  snapshot: string | null,
  postId: number,
): SessionComment[] {
  if (!snapshot) return [];

  try {
    const data: unknown = JSON.parse(snapshot);
    if (!Array.isArray(data)) return [];

    return data.filter(
      (item): item is SessionComment =>
        item !== null &&
        typeof item === "object" &&
        item.postId === postId &&
        Number.isSafeInteger(item.id) &&
        typeof item.localKey === "string" &&
        typeof item.name === "string" &&
        typeof item.email === "string" &&
        typeof item.body === "string",
    );
  } catch {
    return [];
  }
}

export function subscribeToComments(onChange: () => void) {
  commentsChanged.addEventListener("change", onChange);
  window.addEventListener("storage", onChange);
  return () => {
    commentsChanged.removeEventListener("change", onChange);
    window.removeEventListener("storage", onChange);
  };
}

export function saveSessionComment(comment: Comment): boolean {
  const { postId } = comment;
  const previous = parseSessionComments(readCommentSnapshot(postId), postId);
  // JSONPlaceholder can confirm multiple submissions with the same remote ID.
  const localKey = crypto.getRandomValues(new Uint32Array(4)).join("-");
  const snapshot = JSON.stringify([{ ...comment, localKey }, ...previous]);
  let persisted = true;
  try {
    sessionStorage.setItem(storageKey(postId), snapshot);
    memoryFallback.delete(postId);
  } catch {
    memoryFallback.set(postId, snapshot);
    persisted = false;
  }
  commentsChanged.dispatchEvent(new Event("change"));
  return persisted;
}
