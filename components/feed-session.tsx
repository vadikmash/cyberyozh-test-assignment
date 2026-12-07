"use client";

import { createContext, use, useState, type ReactNode } from "react";
import type { Post } from "@/lib/types";

interface FeedPage {
  posts: Post[];
  hasMore: boolean;
}

const FeedContext = createContext<{
  page: FeedPage | null;
  savePage: (page: FeedPage) => void;
} | null>(null);

// The shared layout stays mounted when the reader opens an article and goes back.
export function FeedProvider({ children }: { children: ReactNode }) {
  const [page, savePage] = useState<FeedPage | null>(null);
  return <FeedContext value={{ page, savePage }}>{children}</FeedContext>;
}

export function useFeedSession() {
  const session = use(FeedContext);
  if (!session) throw new Error("Feed must be rendered inside FeedProvider");
  return session;
}
