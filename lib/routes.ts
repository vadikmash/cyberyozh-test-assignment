export function parsePostRoute(slug: string) {
  const match = /^post-([1-9]\d*)(-comments)?$/.exec(slug);
  if (!match) return null;

  const id = Number(match[1]);
  return Number.isSafeInteger(id) ? { id, discussion: Boolean(match[2]) } : null;
}
