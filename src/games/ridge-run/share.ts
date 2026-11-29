export function createScoreShare(score: number, distance: number, pageUrl: string) {
  const url = new URL(pageUrl);
  url.search = ''; url.hash = '';
  return { title: 'Ridge Run · Debrix Games',
    text: `I scored ${score.toLocaleString('en-US')} points over ${distance.toLocaleString('en-US')} m in Ridge Run! Can you beat my run?`,
    url: url.href };
}

export function createScoreCard(score: number, distance: number, url: string, scene: HTMLCanvasElement, frame = scene): File {
  const card = document.createElement('canvas'); card.width = 1080; card.height = 1350;
  const ctx = card.getContext('2d');
  if (!ctx || !frame.width || !frame.height) throw new Error('Canvas unavailable');
  const style = getComputedStyle(scene);
  const color = (token: string) => style.getPropertyValue(token).trim();
  const ink = color('--ridge-ink'), paper = color('--ridge-cloud');
  ctx.fillStyle = paper; ctx.fillRect(0, 0, card.width, card.height);
  ctx.fillStyle = ink; ctx.textAlign = 'left';
  ctx.font = '700 26px "DM Sans", sans-serif'; ctx.fillText('DEBRIX GAMES', 64, 88);
  ctx.textAlign = 'right'; ctx.font = '500 22px "DM Sans", sans-serif'; ctx.fillText('COUNTRYSIDE / ENDLESS', 1016, 88);
  ctx.strokeStyle = color('--ridge-ridge'); ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(64, 120); ctx.lineTo(1016, 120); ctx.stroke();
  ctx.textAlign = 'left'; ctx.font = '800 160px "Barlow Condensed", sans-serif'; ctx.fillText('RIDGE RUN', 64, 280);
  ctx.font = '400 28px "DM Sans", sans-serif'; ctx.fillText('A little buggy. One more hill.', 68, 328);
  ctx.fillStyle = color('--ridge-car');
  const points = score.toLocaleString('en-US');
  ctx.font = '800 184px "Barlow Condensed", sans-serif';
  const fontSize = Math.min(184, 184 * 952 / ctx.measureText(points).width);
  ctx.font = `800 ${fontSize}px "Barlow Condensed", sans-serif`; ctx.fillText(points, 64, 516);
  ctx.fillStyle = ink; ctx.font = '700 24px "DM Sans", sans-serif'; ctx.fillText('POINTS THIS RUN', 68, 564);
  ctx.textAlign = 'right'; ctx.font = '500 28px "DM Sans", sans-serif';
  ctx.fillText(`${distance.toLocaleString('en-US')} m travelled`, 1016, 564, 520);

  // Frame the scene around the game's camera anchor (30% across, 70% down).
  ctx.save(); ctx.beginPath(); ctx.roundRect(48, 616, 984, 432, 24); ctx.clip();
  const scale = Math.max(984 / frame.width, 432 / frame.height);
  const width = 984 / scale, height = 432 / scale;
  ctx.drawImage(frame, (frame.width - width) * 0.3, (frame.height - height) * 0.7, width, height, 48, 616, 984, 432);
  ctx.restore();
  ctx.textAlign = 'center'; ctx.fillStyle = ink;
  ctx.font = '800 64px "Barlow Condensed", sans-serif'; ctx.fillText('YOUR TURN. BEAT MY RUN.', 540, 1152);
  ctx.font = '500 26px "DM Sans", sans-serif';
  ctx.fillText(new URL(url).host + new URL(url).pathname.replace(/\/$/, ''), 540, 1212, 952);
  ctx.font = '400 22px "DM Sans", sans-serif'; ctx.fillText('Free to play. Just bring your balance.', 540, 1278);

  // Encode synchronously so navigator.share still runs inside the original tap's activation.
  const bytes = Uint8Array.from(atob(card.toDataURL('image/png').split(',')[1]), char => char.charCodeAt(0));
  return new File([bytes], 'ridge-run-score.png', { type: 'image/png' });
}
