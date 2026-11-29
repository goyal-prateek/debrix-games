const ids = new Set([
  "ridge-run",
  "merge-2048",
  "perfect-stack",
  "pocket-snake",
  "pair-garden",
  "arrow-garden",
  "pocket-hoops",
  "orbit-dodge",
  "block-grove",
]);
export function buildOriginalUrl(id: string, origin: string): string {
  if (!ids.has(id)) throw new Error("Unknown original game");
  const url = new URL(origin);
  if (
    !["http:", "https:"].includes(url.protocol) ||
    url.username ||
    url.password
  )
    throw new Error("Invalid original game origin");
  return new URL(`/originals/${id}/`, url.origin).href;
}
