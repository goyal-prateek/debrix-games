import { useEffect, useRef, useState } from 'react';
import type { Game } from '../data/games';
import { buildGameUrl } from '../lib/providers/gamedistribution';
import { buildFamobiUrl } from '../lib/providers/famobi';
import { buildOriginalUrl } from '../lib/providers/original';
import './GamePlayer.css';

export default function GamePlayer({ game }: { game: Game }) {
  const [src, setSrc] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [documentLoaded, setDocumentLoaded] = useState(false);
  const [slow, setSlow] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [fullscreenAvailable, setFullscreenAvailable] = useState(false);
  const [message, setMessage] = useState('');
  const [interactive, setInteractive] = useState(false);
  const player = useRef<HTMLElement>(null);
  const iframe = useRef<HTMLIFrameElement>(null);
  const restartDialog = useRef<HTMLDialogElement>(null);
  const expandButton = useRef<HTMLButtonElement>(null);

  useEffect(() => { setFullscreenAvailable(Boolean(document.fullscreenEnabled)); setInteractive(true); }, []);

  useEffect(() => {
    if (!src) return;
    const timer = window.setTimeout(() => setSlow(true), 15_000);
    return () => window.clearTimeout(timer);
  }, [src, attempt]);

  useEffect(() => {
    if (!expanded) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    expandButton.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !restartDialog.current?.open) setExpanded(false);
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener('keydown', onKey);
      expandButton.current?.focus();
    };
  }, [expanded]);

  function start() {
    setSrc(game.provider === 'original' ? buildOriginalUrl(game.providerGameId, window.location.origin) : game.provider === 'famobi' ? buildFamobiUrl(game.providerGameId) : buildGameUrl(game.providerGameId, window.location.href));
    setDocumentLoaded(false);
    setSlow(false);
    setMessage('');
    setAttempt(value => value + 1);
  }

  function requestRestart() {
    if (game.provider === 'original') iframe.current?.contentWindow?.postMessage('debrix:confirm-restart', window.location.origin);
    restartDialog.current?.showModal();
  }

  function cancelRestart() {
    restartDialog.current?.close();
    if (game.provider === 'original') iframe.current?.contentWindow?.postMessage('debrix:cancel-restart', window.location.origin);
  }

  function restart() {
    restartDialog.current?.close();
    if (game.provider === 'original' && iframe.current?.contentWindow) {
      iframe.current.contentWindow.postMessage('debrix:new-game', window.location.origin);
      setMessage('A fresh game is ready.');
    } else start();
  }

  async function fullscreen() {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await player.current?.requestFullscreen();
    } catch {
      setExpanded(true);
      setMessage('Fullscreen is unavailable here. Expanded view is open instead.');
    }
  }

  return (
    <section className={`player ${expanded ? 'player-expanded' : ''}`} ref={player} aria-label={`${game.title} player`}>
      <div className={`game-stage game-stage-${game.orientation} ${game.provider === "original" ? "game-stage-original" : ""}`} style={{ '--game-ratio': `${game.width} / ${game.height}`, '--game-min-height': `${game.playerMinHeight ?? 480}px` } as React.CSSProperties}>
        {src ? (
          <iframe ref={iframe} key={attempt} src={src} title={`Play ${game.title}`}
            allow="autoplay; fullscreen; gamepad" allowFullScreen referrerPolicy="strict-origin-when-cross-origin"
            onLoad={() => { setDocumentLoaded(true); iframe.current?.focus(); }} />
        ) : (
          <div className="player-poster">
            <img src={`/images/games/${game.slug}.webp`} width="512" height="384" alt="" />
            <div className="poster-content"><span className="poster-kicker">YOUR BREAK STARTS HERE</span><h2>{game.title}</h2>
              <button className="button button-primary play-button" disabled={!interactive} onClick={start}><span aria-hidden="true">▶</span> Play now</button>
              <p>Free to play · No download<br />{game.provider === 'original' ? 'Made by Debrix Games · No ads' : 'Game may include ads.'}</p>
            </div>
          </div>
        )}
      </div>
      <div className="player-toolbar">
        <div className="toolbar-actions">
          <button className="button" disabled={!src} onClick={requestRestart}><span aria-hidden="true">↻</span> Restart</button>
          <button className="button" disabled={!interactive} ref={expandButton} aria-pressed={expanded} onClick={() => setExpanded(value => !value)}><span aria-hidden="true">⛶</span> {expanded ? 'Close expanded view' : 'Expand'}</button>
          {fullscreenAvailable && <button className="button fullscreen-button" onClick={fullscreen}>Fullscreen</button>}
        </div>
        {src && <button className="stop-button" onClick={() => { setSrc(null); setExpanded(false); setMessage('Game stopped.'); }}>Stop game</button>}
      </div>
      <div className="player-status" aria-live="polite">
        {message || (src ? documentLoaded ? 'Game opened. Follow the game’s prompts to start.' : 'Opening game…' : 'Press Play when you’re ready.')}
      </div>
      {src && <details className="player-help"><summary>Nothing happening?</summary><p>{slow ? 'Still waiting? ' : ''}Check the game’s prompts first. A slow connection, content blocker, or provider issue can prevent a game from starting. Try restarting, or pick another game.</p><div><button className="button" onClick={requestRestart}>Try again</button><a className="text-link" href={src} target="_blank" rel="noopener noreferrer">Open game in a new tab</a></div></details>}
      <dialog className="restart-dialog" ref={restartDialog} onCancel={cancelRestart} aria-labelledby="restart-title"><h2 id="restart-title">Start over?</h2><p>Restarting reloads the game. Unsaved progress in this session may be lost.</p><div><button className="button" autoFocus onClick={cancelRestart}>Keep playing</button><button className="button button-primary" onClick={restart}>Restart game</button></div></dialog>
      <noscript><p>This game needs JavaScript. Enable it in your browser to play.</p></noscript>
    </section>
  );
}
