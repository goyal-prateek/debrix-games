/** Official public link. Famobi support must unlock iframe use for the publisher. */
export function buildFamobiUrl(gameId: string): string {
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(gameId)) throw new Error('Invalid Famobi game ID');
  return `https://play.famobi.com/${gameId}`;
}
