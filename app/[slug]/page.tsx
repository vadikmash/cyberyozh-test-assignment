import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cache } from "react";
import { Article } from "@/components/article";
import { Discussion } from "@/components/discussion";
import { getPost, listComments } from "@/lib/api";
import { parsePostRoute } from "@/lib/routes";

const resolvePost = cache(async (slug: string) => {
  const route = parsePostRoute(slug);
  if (!route) notFound();
  const post = await getPost(route.id);
  if (!post) notFound();
  return { post, discussion: route.discussion };
});

export async function generateMetadata({ params }: PageProps<"/[slug]">): Promise<Metadata> {
  const { post, discussion } = await resolvePost((await params).slug);
  return { title: discussion ? `Discussion · ${post.title}` : post.title };
}

export default async function PostPage({ params }: PageProps<"/[slug]">) {
  const { post, discussion } = await resolvePost((await params).slug);
  if (!discussion) return <Article post={post} />;
  return <Discussion key={post.id} post={post} comments={await listComments(post.id)} />;
}
