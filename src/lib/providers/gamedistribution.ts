export function buildGameUrl(gameId: string, referrer: string): string {
  if (!/^[a-f0-9]{32}$/.test(gameId)) throw new Error('Invalid GameDistribution game ID');
  const page = new URL(referrer);
  if (!['https:', 'http:'].includes(page.protocol) || page.username || page.password) {
    throw new Error('Invalid game page URL');
  }
  const url = new URL(`https://html5.gamedistribution.com/${gameId}/`);
  url.searchParams.set('gd_sdk_referrer_url', page.href);
  return url.href;
}
