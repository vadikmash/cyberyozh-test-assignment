"use server";

import { draftSchema, listPosts, postComment } from "@/lib/api";
import { type CommentDraft, PAGE_SIZE } from "@/lib/types";

export async function loadMorePosts(offset: number) {
  if (!Number.isSafeInteger(offset) || offset < 0 || offset % PAGE_SIZE !== 0) return null;
  try {
    return await listPosts(offset);
  } catch {
    return null;
  }
}

export async function createComment(postId: number, draft: CommentDraft) {
  if (!Number.isSafeInteger(postId) || postId < 1) return null;
  const parsed = draftSchema.safeParse(draft);
  if (!parsed.success) return null;
  try {
    return await postComment(postId, parsed.data);
  } catch {
    return null;
  }
}
