import { Feed } from "@/components/feed";
import { listPosts } from "@/lib/api";

export const dynamic = "force-dynamic";

export default async function IndexPage() {
  const posts = await listPosts();
  return <Feed initialPosts={posts} />;
}
