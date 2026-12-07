import { createServer, type ServerResponse } from "node:http";
import { once } from "node:events";
import { test as base, expect } from "@playwright/test";

const posts = Array.from({ length: 26 }, (_, index) => ({
  id: index + 1,
  userId: 1,
  title: `Letter number ${index + 1}`,
  body: `The full text of letter ${index + 1}.`,
}));

type ApiFixture = {
  pageOffsets: number[];
  submissions: { postId: number; contentType?: string; payload: unknown }[];
  failNextPageAt?: number;
  failNextComment?: boolean;
  commentGate?: Promise<void>;
};

function json(response: ServerResponse, status: number, data: unknown) {
  response.writeHead(status, { "Content-Type": "application/json" });
  response.end(JSON.stringify(data));
}

export const test = base.extend<{ api: ApiFixture }>({
  api: [async ({}, runTest) => {
    const api: ApiFixture = { pageOffsets: [], submissions: [] };
    const server = createServer(async (request, response) => {
      const url = new URL(request.url ?? "/", "http://127.0.0.1");
      if (request.method === "GET" && url.pathname === "/posts") {
        const offset = url.searchParams.get("_start");
        if (offset === null || !/^\d+$/.test(offset) || url.searchParams.get("_limit") !== "12") {
          return json(response, 400, { message: "Expected _start and a _limit of 12" });
        }
        const start = Number(offset);
        api.pageOffsets.push(start);
        if (api.failNextPageAt === start) {
          delete api.failNextPageAt;
          return json(response, 503, {});
        }
        return json(response, 200, posts.slice(start, start + 12));
      }

      const match = /^\/posts\/(\d+)(\/comments)?$/.exec(url.pathname);
      const post = posts.find(({ id }) => id === Number(match?.[1]));
      if (!post || !match) return json(response, 404, {});
      if (request.method === "GET") {
        const comment = {
          id: post.id,
          postId: post.id,
          name: `Letter ${post.id} reader`,
          email: "reader@example.org",
          body: `Published response to letter ${post.id}.`,
        };
        return json(response, 200, match[2] ? [comment] : post);
      }
      if (match[2] && request.method === "POST") {
        let body = "";
        for await (const chunk of request) body += chunk;
        let payload;
        try {
          payload = JSON.parse(body);
        } catch {
          return json(response, 400, { message: "Expected JSON" });
        }
        api.submissions.push({ postId: post.id, contentType: request.headers["content-type"], payload });
        await api.commentGate;
        if (api.failNextComment) {
          delete api.failNextComment;
          return json(response, 503, {});
        }
        // JSONPlaceholder acknowledges writes with a reused ID and never persists them.
        return json(response, 201, { ...payload, postId: String(post.id), id: 501 });
      }
      return json(response, 405, {});
    });
    server.listen(4188, "127.0.0.1");
    await once(server, "listening");
    try {
      await runTest(api);
    } finally {
      const closed = once(server, "close");
      server.close();
      server.closeAllConnections();
      await closed;
    }
  }, { auto: true }],
});

export { expect };
