import { useEffect, useRef, useState, useImperativeHandle, type Ref, type RefObject } from 'react';
import { createScoreCard, createScoreShare } from './share';

type Run = { score: number; distance: number };
type Snapshot = Run & ReturnType<typeof createScoreShare>;
export type ScoreShareHandle = { open: () => void };
export function ScoreShare({ disabled, pause, getRun, scene, captureScene, ref, hideTrigger = false }: {
  ref?: Ref<ScoreShareHandle>; hideTrigger?: boolean;
  disabled: boolean; pause: () => void; getRun: () => Run; scene: RefObject<HTMLCanvasElement | null>;
  captureScene: () => HTMLCanvasElement | null;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [snapshot, setSnapshot] = useState<Snapshot | null>(null);
  const [image, setImage] = useState<File | null>(null);
  const [status, setStatus] = useState('');
  const sharing = useRef(false);
  const [busy, setBusy] = useState(false);
  const [preview, setPreview] = useState('');
  useEffect(() => {
    if (!image) { setPreview(''); return; }
    const reader = new FileReader();
    reader.onload = () => setPreview(typeof reader.result === 'string' ? reader.result : '');
    reader.readAsDataURL(image);
    return () => reader.abort();
  }, [image]);
  const message = snapshot ? `${snapshot.text}\n${snapshot.url}` : '';
  async function share(run: Snapshot, file: File | null) {
    if (sharing.current) return;
    sharing.current = true;
    setBusy(true); setStatus('');
    try {
      await navigator.share({ title: run.title, text: run.text, url: run.url,
        ...(file && navigator.canShare?.({ files: [file] }) ? { files: [file] } : {}) });
      dialog.current?.close(); setSnapshot(null); setImage(null);
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') {
        if (!dialog.current?.open) { setSnapshot(null); setImage(null); }
      } else {
        setStatus('Sharing unavailable. Try again, copy the link, or save the image.');
        if (!dialog.current?.open) dialog.current?.showModal();
      }
    } finally { sharing.current = false; setBusy(false); }
  }
  function open() {
    if (disabled || sharing.current) return;
    pause(); const run = getRun();
    const url = document.querySelector<HTMLLinkElement>('link[rel="canonical"]')?.href || location.href;
    const next = { ...run, ...createScoreShare(run.score, run.distance, url) };
    let file: File | null = null;
    try { if (scene.current) file = createScoreCard(run.score, run.distance, next.url, scene.current, captureScene() ?? scene.current); }
    catch { /* Text sharing still works if the canvas cannot be exported. */ }
    setSnapshot(next); setImage(file); setStatus(file ? '' : 'Image unavailable. You can still share the score and link.');
    if (typeof navigator.share === 'function') void share(next, file);
    else dialog.current?.showModal();
  }
  useImperativeHandle(ref, () => ({ open }));
  return <>
    {!hideTrigger && <button disabled={disabled} onClick={open}>Share score</button>}
    <dialog className="ridge-share-dialog" ref={dialog} aria-labelledby="ridge-share-title" onClose={() => { setSnapshot(null); setImage(null); setStatus(''); }}>
      <h2 id="ridge-share-title">Share your run</h2>
      {preview && <img className="ridge-share-preview" src={preview} alt="Your Ridge Run score card" width="1080" height="1350" />}
      <label htmlFor="ridge-share-message">Score and game link</label>
      <textarea id="ridge-share-message" readOnly rows={4} value={message} onFocus={event => event.currentTarget.select()} />
      <div className="ridge-share-actions">
        {snapshot && typeof navigator.share === 'function' && <button className="ridge-primary" disabled={busy} onClick={() => void share(snapshot, image)}>Share…</button>}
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
      </div>
      <p className="ridge-share-help">Choose an app from your phone’s share menu. Some apps accept only the image; the game link is printed on the card too. You can also save the image for a Story and paste the link into a message or link sticker.</p>
      <p className="ridge-share-status" role="status">{status}</p>
      <button onClick={() => dialog.current?.close()}>Close</button>
    </dialog>
  </>;
}
