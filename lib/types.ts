export interface Post {
  id: number;
  userId: number;
  title: string;
  body: string;
}

export interface CommentDraft {
  name: string;
  email: string;
  body: string;
}

export interface Comment extends CommentDraft {
  id: number;
  postId: number;
}

export const PAGE_SIZE = 12;
export const COMMENT_LIMITS = { name: 120, email: 254, body: 5000 } as const;
