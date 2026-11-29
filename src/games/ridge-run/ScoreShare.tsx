import { useEffect, useRef, useState, useImperativeHandle, type Ref, type RefObject } from 'react';
import { createScoreCard, createScoreShare } from './share';

type Run = { score: number; distance: number };
type Snapshot = Run & ReturnType<typeof createScoreShare>;
export type ScoreShareHandle = { open: () => void };
export function ScoreShare({ disabled, pause, getRun, scene, ref, hideTrigger = false }: {
  ref?: Ref<ScoreShareHandle>; hideTrigger?: boolean;
  disabled: boolean; pause: () => void; getRun: () => Run; scene: RefObject<HTMLCanvasElement | null>;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [snapshot, setSnapshot] = useState<Snapshot | null>(null);
  const [image, setImage] = useState<File | null>(null);
  const [status, setStatus] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (!snapshot || !scene.current) return;
    let cancelled = false;
    void createScoreCard(snapshot.score, snapshot.distance, snapshot.url, scene.current)
      .then(file => { if (!cancelled) setImage(file); })
      .catch(() => { if (!cancelled) setStatus('Image unavailable. You can still share the score and link.'); });
    return () => { cancelled = true; };
  }, [snapshot, scene]);
  const message = snapshot ? `${snapshot.text}\n${snapshot.url}` : '';
  async function share(withImage = false) {
    if (!snapshot || busy) return;
    setBusy(true); setStatus('');
    try {
      await navigator.share({ title: snapshot.title, text: snapshot.text, url: snapshot.url,
        ...(withImage && image ? { files: [image] } : {}) });
      setStatus('Share menu opened.');
    } catch (error) {
      if (!(error instanceof Error && error.name === 'AbortError')) setStatus('Sharing unavailable. Try WhatsApp, copy, or save the image.');
    } finally { setBusy(false); }
  }
  function open() {
    if (disabled) return;
    pause(); const run = getRun();
    const url = document.querySelector<HTMLLinkElement>('link[rel="canonical"]')?.href || location.href;
    setSnapshot({ ...run, ...createScoreShare(run.score, run.distance, url) });
    setImage(null); setStatus(''); dialog.current?.showModal();
  }
  useImperativeHandle(ref, () => ({ open }));
  return <>
    {!hideTrigger && <button disabled={disabled} onClick={open}>Share score</button>}
    <dialog className="ridge-share-dialog" ref={dialog} aria-labelledby="ridge-share-title" onClose={() => { setSnapshot(null); setImage(null); setStatus(''); }}>
      <h2 id="ridge-share-title">Share your run</h2>
      <label htmlFor="ridge-share-message">Score and game link</label>
      <textarea id="ridge-share-message" readOnly rows={4} value={message} onFocus={event => event.currentTarget.select()} />
      <div className="ridge-share-actions">
        {snapshot && typeof navigator.share === 'function' && <button disabled={busy} onClick={() => void share()}>Share…</button>}
        <a href={`https://wa.me/?text=${encodeURIComponent(message)}`} target="_blank" rel="noopener noreferrer">WhatsApp</a>
        <button onClick={() => {
          void (async () => {
            try { await navigator.clipboard.writeText(message); setStatus('Score and link copied.'); }
            catch { setStatus('Copy unavailable. Select and copy the text above.'); }
          })();
        }}>Copy score &amp; link</button>
        <button disabled={!image} onClick={() => {
          if (!image) return;
          const url = URL.createObjectURL(image); const link = document.createElement('a');
          link.href = url; link.download = image.name; link.click();
          setTimeout(() => URL.revokeObjectURL(url), 30_000);
          setStatus('Image download started. Add it to your Instagram Story.');
        }}>Save image</button>
        {image && typeof navigator.share === 'function' && navigator.canShare?.({ files: [image] }) &&
          <button disabled={busy} onClick={() => void share(true)}>Share image…</button>}
      </div>
      <p className="ridge-share-help">For Instagram, share the image if it appears in your share menu, or save it and add it to a Story. Copy the link to add a Story link sticker or paste into a message.</p>
      <p className="ridge-share-status" role="status">{status}</p>
      <button onClick={() => dialog.current?.close()}>Close</button>
    </dialog>
  </>;
}
