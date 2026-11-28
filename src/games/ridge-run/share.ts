export function createScoreShare(score: number, distance: number, pageUrl: string) {
  const url = new URL(pageUrl);
  url.search = ''; url.hash = '';
  return { title: 'Ridge Run · Debrix Games',
    text: `I scored ${score.toLocaleString('en-US')} points over ${distance.toLocaleString('en-US')} m in Ridge Run! Can you beat my run?`,
    url: url.href };
}

export async function createScoreCard(score: number, distance: number, url: string, scene: HTMLCanvasElement): Promise<File> {
  const card = document.createElement('canvas'); card.width = 1080; card.height = 1920;
  const ctx = card.getContext('2d');
  if (!ctx) throw new Error('Canvas unavailable');
  const style = getComputedStyle(scene);
  const color = (token: string) => style.getPropertyValue(token).trim();
  ctx.fillStyle = color('--color-background'); ctx.fillRect(0, 0, card.width, card.height);
  ctx.textAlign = 'center'; ctx.fillStyle = color('--color-foreground');
  ctx.font = '700 28px "DM Sans", sans-serif'; ctx.fillText('DEBRIX GAMES', 540, 240);
  ctx.font = '800 112px "Barlow Condensed", sans-serif'; ctx.fillText('RIDGE RUN', 540, 390);
  ctx.fillStyle = color('--color-primary'); ctx.font = '800 180px "Barlow Condensed", sans-serif';
  ctx.fillText(score.toLocaleString('en-US'), 540, 625, 936);
  ctx.fillStyle = color('--color-foreground'); ctx.font = '700 32px "DM Sans", sans-serif';
  ctx.fillText('POINTS THIS RUN', 540, 690);
  ctx.font = '400 36px "DM Sans", sans-serif'; ctx.fillText(`${distance.toLocaleString('en-US')} m travelled`, 540, 765);
  const height = Math.min(500, 936 * scene.height / scene.width);
  const sourceHeight = scene.width * height / 936;
  ctx.drawImage(scene, 0, (scene.height - sourceHeight) * 0.7, scene.width, sourceHeight, 72, 1050 - height / 2, 936, height);
  ctx.font = '700 48px "Barlow Condensed", sans-serif'; ctx.fillText('CAN YOU BEAT MY RUN?', 540, 1420);
  ctx.font = '400 30px "DM Sans", sans-serif'; ctx.fillText(url, 540, 1510, 936);
  ctx.font = '400 26px "DM Sans", sans-serif'; ctx.fillText('One little buggy. One more hill.', 540, 1640);
  const blob = await new Promise<Blob>((resolve, reject) => card.toBlob(value => value ? resolve(value) : reject(new Error('Image unavailable')), 'image/png'));
  return new File([blob], 'ridge-run-score.png', { type: 'image/png' });
}
