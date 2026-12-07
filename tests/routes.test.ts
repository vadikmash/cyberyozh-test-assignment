import assert from "node:assert/strict";
import { test } from "node:test";
import { parsePostRoute } from "../lib/routes.ts";

test("parses canonical article and discussion URLs", () => {
  assert.deepEqual(parsePostRoute("post-42"), { id: 42, discussion: false });
  assert.deepEqual(parsePostRoute("post-42-comments"), { id: 42, discussion: true });
});

test("rejects malformed or ambiguous post IDs and suffixes", () => {
  for (const slug of ["42", "post-", "post-0", "post-01", "post--2", "post-1.2",
    "posts-2", "post-1-comments-more", "post-1/comments", "post-9007199254740992"]) {
    assert.equal(parsePostRoute(slug), null, slug);
  }
});
