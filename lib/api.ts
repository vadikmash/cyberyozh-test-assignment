import "server-only";
import { z } from "zod";
import { COMMENT_LIMITS, PAGE_SIZE, type Comment, type CommentDraft, type Post } from "./types";

const id = z.number().int().positive();
const postSchema = z.object({ id, userId: id, title: z.string(), body: z.string() });
const commentSchema = z.object({
  id,
  // JSONPlaceholder echoes the nested resource ID as a string on writes.
  postId: z.union([id, z.string().regex(/^[1-9]\d*$/).transform(Number).pipe(id)]),
  name: z.string(),
  email: z.string(),
  body: z.string(),
});

export const draftSchema = z.object({
  name: z.string().trim().min(1).max(COMMENT_LIMITS.name),
  email: z.string().trim().max(COMMENT_LIMITS.email).pipe(z.email({ pattern: z.regexes.html5Email })),
  body: z.string().trim().min(1).max(COMMENT_LIMITS.body),
});

async function request(path: string, init?: RequestInit) {
  const base = process.env.JSONPLACEHOLDER_BASE_URL ?? "https://jsonplaceholder.typicode.com";
  return fetch(new URL(path, base), {
    cache: "no-store",
    signal: AbortSignal.timeout(10_000),
    ...init,
  });
}

async function json(response: Response): Promise<unknown> {
  if (!response.ok) throw new Error(`JSONPlaceholder returned HTTP ${response.status}`);
  return response.json();
}

export async function listPosts(offset = 0): Promise<Post[]> {
  const response = await request(`/posts?_start=${offset}&_limit=${PAGE_SIZE}`);
  return postSchema.array().parse(await json(response));
}

export async function getPost(postId: number): Promise<Post | null> {
  const response = await request(`/posts/${postId}`);
  if (response.status === 404) return null;
  return postSchema.parse(await json(response));
}

export async function listComments(postId: number): Promise<Comment[]> {
  const response = await request(`/posts/${postId}/comments`);
  return commentSchema.array().parse(await json(response));
}

export async function postComment(postId: number, draft: CommentDraft): Promise<Comment> {
  const response = await request(`/posts/${postId}/comments`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ...draft, postId }),
  });
  return commentSchema.parse(await json(response));
}
