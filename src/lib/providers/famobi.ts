/** Public, non-affiliate Famobi link. Do not invent partner IDs or consent flags. */
export function buildFamobiUrl(gameId: string): string {
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(gameId)) throw new Error('Invalid Famobi game ID');
  return `https://play.famobi.com/${gameId}`;
}
