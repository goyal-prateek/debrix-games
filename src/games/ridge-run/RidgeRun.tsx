import { useGameSound } from "../shared/useGameSound";
import { SoundToggle } from "../shared/SoundToggle";
import { useEffect, useRef, useState } from 'react';
import { createSimulation, stepSimulation, roadHeightAt, STEP, type DriveInput, type Simulation } from './physics';
import { awardLabel, AIRTIME_RATE, FLIP_POINTS, STUNT_POPUP_SECONDS } from './scoring';
import { createAmbientMusic } from './music';
import { drawScene, readPalette } from './render';
import { usePlayScreen } from './usePlayScreen';
import { ScoreShare, type ScoreShareHandle } from './ScoreShare';
import './ridge-run.tokens.css';
import './ridge-run.css';

type Mode = 'ready' | 'driving' | 'paused' | 'crashed' | 'fuelout' | 'error';
type Pedal = keyof DriveInput;

function readHud(sim: Simulation | null) {
  return { distance: sim?.distance ?? 0, speed: Math.round(Math.abs(sim?.chassis.getLinearVelocity().x ?? 0) * 3.6),
    grounded: sim?.grounded ?? true, fuel: Math.ceil(sim?.fuel ?? 100), pickupCount: sim?.pickupCount ?? 0,
    pickupFlash: (sim?.pickupFlash ?? 0) > 0, score: sim?.score ?? 0, award: sim?.stunts.award ?? null };
}

export default function RidgeRun() {
  const music = useRef<ReturnType<typeof createAmbientMusic> | null>(null);
  const musicEnabledRef = useRef(true);
  const [musicEnabled, setMusicEnabled] = useState(true);
  const [audioUnavailable, setAudioUnavailable] = useState(false);
  const canvas = useRef<HTMLCanvasElement>(null);
  const captureScene = useRef<() => HTMLCanvasElement | null>(() => null);
  const pedalsElement = useRef<HTMLDivElement>(null);
  const share = useRef<ScoreShareHandle>(null);
  const simulation = useRef<Simulation | null>(null);
  const modeRef = useRef<Mode>('ready');
  const driveStartup = useRef<'paint' | 'clock' | null>(null);
  const held = useRef(new Map<string, Pedal>());
  const dialog = useRef<HTMLDialogElement>(null);
  const overlayButton = useRef<HTMLButtonElement>(null);
  const [mode, setMode] = useState<Mode>('ready');
  const sound = useGameSound(mode === 'paused' || mode === 'ready' || mode === 'error');
  const [loaded, setLoaded] = useState(false);
  const [pedals, setPedals] = useState<DriveInput>({ gas: false, brake: false });
  const [hud, setHud] = useState(() => readHud(null));
  const input = (): DriveInput => ({ gas: [...held.current.values()].includes('gas'), brake: [...held.current.values()].includes('brake') });
  function clearInputs() { held.current.clear(); setPedals(input()); }
  function syncMusic(playing: boolean) {
    if (!playing || !musicEnabledRef.current || sound.isMuted()) { music.current?.pause(sound.isMuted()); return; }
    try {
      const context = sound.getContext();
      if (!context) throw new Error("Audio unavailable");
      music.current ??= createAmbientMusic(context);
      void music.current.play().catch(() => {
        musicEnabledRef.current = false; setMusicEnabled(false); setAudioUnavailable(true); music.current?.pause();
      });
    } catch {
      musicEnabledRef.current = false; setMusicEnabled(false); setAudioUnavailable(true);
    }
  }
  function changeMode(next: Mode) {
    sound.setPaused(next === 'paused' || next === 'ready' || next === 'error');
    if (next === 'driving' && modeRef.current !== 'paused') sound.play('start');
    if (next === 'crashed' || next === 'fuelout') sound.play('end');
    if (next === 'driving') driveStartup.current = 'paint';
    syncMusic(next === 'driving');
    modeRef.current = next; setMode(next); clearInputs();
    const sim = simulation.current;
    if (sim) setHud(readHud(sim));
  }
  function pause() { if (modeRef.current === 'driving') changeMode('paused'); }
  const playScreen = usePlayScreen(pause);
  function reset() {
    simulation.current = createSimulation();
    changeMode('ready');
  }
  function pedal(source: string, value?: Pedal) {
    if (value && modeRef.current === 'driving') held.current.set(source, value);
    else held.current.delete(source);
    setPedals(input());
  }

  useEffect(() => {
    if (mode !== 'driving') overlayButton.current?.focus({ preventScroll: true });
  }, [mode, loaded]);

  useEffect(() => {
    if (mode === 'driving' && !playScreen.expanded) window.scrollTo(0, 0);
  }, [mode, playScreen.expanded]);

  useEffect(() => {
    const element = pedalsElement.current!;
    function startTouch(event: TouchEvent) {
      if (modeRef.current !== 'driving') return;
      let handled = false;
      for (const touch of Array.from(event.changedTouches)) {
        const button = (touch.target as Element).closest<HTMLButtonElement>('button[data-pedal]');
        if (!button || !element.contains(button)) continue;
        pedal(`touch:${touch.identifier}`, button.dataset.pedal as Pedal); handled = true;
      }
      if (handled && event.cancelable) event.preventDefault();
    }
    function endTouch(event: TouchEvent) {
      let handled = false;
      for (const touch of Array.from(event.changedTouches)) {
        const source = `touch:${touch.identifier}`;
        if (held.current.has(source)) { pedal(source); handled = true; }
      }
      if (handled && event.cancelable) event.preventDefault();
    }
    const moveTouch = (event: TouchEvent) => { if (event.cancelable) event.preventDefault(); };
    element.addEventListener('touchstart', startTouch, { passive: false });
    element.addEventListener('touchmove', moveTouch, { passive: false });
    window.addEventListener('touchend', endTouch, { passive: false });
    window.addEventListener('touchcancel', endTouch, { passive: false });
    return () => {
      element.removeEventListener('touchstart', startTouch); element.removeEventListener('touchmove', moveTouch);
      window.removeEventListener('touchend', endTouch); window.removeEventListener('touchcancel', endTouch);
    };
  }, []);

  useEffect(() => {
    simulation.current = createSimulation();
    setLoaded(true);
    const palette = readPalette(canvas.current!);
    const motionPreference = matchMedia('(prefers-reduced-motion: reduce)');
    let frame = 0; let last = 0; let accumulator = 0; let lastHud = 0;
    let currentSim = simulation.current;
    const camera = { x: 3, y: 1, span: 10, widthSpan: innerWidth < 600 ? 19 : 25 };
    captureScene.current = () => {
      const frame = document.createElement('canvas');
      drawScene(frame, simulation.current!, camera, 1, palette, motionPreference.matches, { width: 984, height: 432 });
      return frame;
    };
    function animate(now: number) {
      const sim = simulation.current!;
      if (currentSim !== sim) { currentSim = sim; camera.x = 3; camera.y = 1; camera.span = 10; camera.widthSpan = innerWidth < 600 ? 19 : 25; accumulator = 0; }
      const elapsed = last ? (now - last) / 1000 : 0;
      last = now;
      const starting = modeRef.current === 'driving' && driveStartup.current !== null;
      if (modeRef.current === 'driving') {
        // Present the initial canvas before arming the clock; its compositor work can finish after JS returns.
        if (starting) {
          driveStartup.current = driveStartup.current === 'paint' ? 'clock' : null;
          accumulator = 0;
        } else if (elapsed > 0.25) { pause(); accumulator = 0; }
        else {
          accumulator += Math.min(elapsed, STEP * 5);
          while (accumulator >= STEP && modeRef.current === 'driving') {
            const pickups = sim.pickupCount, award = sim.stunts.award?.id;
            stepSimulation(sim, input()); accumulator -= STEP;
            if (sim.pickupCount > pickups) sound.play('collect');
            else if (sim.stunts.award && sim.stunts.award.id !== award) sound.play('success');
            if (sim.status !== 'driving') changeMode(sim.status);
          }
          const p = { x: sim.chassis.getPosition().x + sim.origin, y: sim.chassis.getPosition().y };
          const blend = 1 - Math.exp(-elapsed * 5);
          camera.x += (p.x + Math.max(0, sim.chassis.getLinearVelocity().x) * 0.15 - camera.x) * blend;
          const road = roadHeightAt(sim, p.x);
          camera.y += (Math.min(p.y, road + 2.3) - camera.y) * blend;
          const span = 10 + Math.min(8, Math.max(0, p.y - road - 2) * 1.3);
          camera.span += (span - camera.span) * blend;
          const bridgeAhead = [...sim.chunks.values()].some(chunk => chunk.bridge && chunk.bridge.start < p.x + 22 && chunk.bridge.end > p.x - 5);
          const widthSpan = (canvas.current!.clientWidth < 600 ? 19 : 25) + (bridgeAhead ? 10 : 0);
          camera.widthSpan += (widthSpan - camera.widthSpan) * blend;
        }
      } else accumulator = 0;
      if (canvas.current) drawScene(canvas.current, sim, camera, modeRef.current === 'driving' ? accumulator / STEP : 1, palette, motionPreference.matches);
      if (now - lastHud > 100) {
        setHud(readHud(sim));
        lastHud = now;
      }
      // Startup work is excluded from the next simulation interval.
      if (starting) last = performance.now();
      frame = requestAnimationFrame(animate);
    }
    function keydown(event: KeyboardEvent) {
      if (event.metaKey || event.ctrlKey || event.altKey || document.querySelector('.ridge-prototype dialog[open]')) return;
      const target = event.target as HTMLElement;
      const value = ['ArrowRight', 'KeyD'].includes(event.code) ? 'gas'
        : ['ArrowLeft', 'KeyA'].includes(event.code) ? 'brake'
        : ['Space', 'Enter'].includes(event.code) ? target.dataset.pedal as Pedal | undefined : undefined;
      if (value && modeRef.current === 'driving') { event.preventDefault(); pedal(event.code, value); }
      if (['KeyP', 'Escape'].includes(event.code) && !event.repeat) {
        if (modeRef.current === 'driving') { event.preventDefault(); pause(); }
      }
    }
    const keyup = (event: KeyboardEvent) => pedal(event.code);
    const hide = () => { if (document.hidden) { pause(); music.current?.pause(true); } };
    const blur = () => { clearInputs(); pause(); };
    const leave = () => { blur(); music.current?.dispose(); music.current = null; };
    const restored = (event: PageTransitionEvent) => { if (event.persisted) reset(); };
    window.addEventListener('keydown', keydown); window.addEventListener('keyup', keyup);
    window.addEventListener('blur', blur); window.addEventListener('pagehide', leave);
    window.addEventListener('pageshow', restored); document.addEventListener('visibilitychange', hide);
    frame = requestAnimationFrame(animate);
    return () => {
      cancelAnimationFrame(frame); held.current.clear(); simulation.current = null; music.current?.dispose(); music.current = null;
      window.removeEventListener('keydown', keydown); window.removeEventListener('keyup', keyup);
      window.removeEventListener('blur', blur); window.removeEventListener('pagehide', leave);
      window.removeEventListener('pageshow', restored); document.removeEventListener('visibilitychange', hide);
    };
  }, []);

  const heading = { ready: 'Take it for a drive.', paused: 'Brakes on. Take a breath.', crashed: 'A rough landing.',
    fuelout: 'Out of fuel. A good little run.', error: 'The simulation stopped.', driving: '' }[mode];
  return <main ref={playScreen.container} id="main" className="ridge-prototype" data-expanded={playScreen.expanded} data-mode={mode}>
    <header className="ridge-heading"><a href="/">DEBRIX GAMES</a><span>COUNTRYSIDE / ENDLESS</span>
      <h1>Ridge Run</h1><p>A little buggy. A big sky. One more hill.</p></header>
    {mode === 'ready' && <section className="ridge-launch" aria-label="Get ready to drive">
      <div className="ridge-launch-panel"><h2>Get ready for the hills.</h2>
        {!playScreen.expanded ? <>
          <p>Expand the game and rotate your phone sideways for a wider view.</p>
          <button disabled={!loaded} onClick={() => void playScreen.toggle()}>Expand game</button>
        </> : <p className="ridge-launch-rotate">Rotate your phone sideways for a wider view.</p>}
        <p>Hold Gas to drive. Hold Brake to slow down. In the air, use them to balance your landing.</p>
        <button ref={overlayButton} disabled={!loaded} className="ridge-primary" onClick={() => changeMode('driving')}>Start driving</button>
      </div>
    </section>}
    {(mode !== 'ready' || playScreen.expanded) && <div className="ridge-screen-tools">
      {mode !== 'ready' && <><p className="ridge-expand-hint">Expand the game and rotate your phone sideways for a wider view.</p>
      <p className="ridge-rotate-hint">Rotate your phone sideways for a wider view.</p></>}
      <button disabled={!loaded} onClick={() => void playScreen.toggle()}>{playScreen.expanded ? 'Exit expanded view' : 'Expand game'}</button>
    </div>}
    <section className="ridge-player" aria-label="Ridge Run endless drive" data-mode={mode} hidden={mode === 'ready'}>
      <div className="ridge-hud">
        <div><span>Distance</span><strong data-testid="ridge-distance">{hud.distance < 10000 ? `${hud.distance} m` : `${(hud.distance / 1000).toFixed(1)} km`}</strong></div>
        <div className="ridge-score" data-boost={!!hud.award}><span title="Current run: distance plus landed stunt bonuses">Score</span><strong data-testid="ridge-score">{hud.score.toLocaleString()}</strong></div>
        <div className="ridge-speed"><span>Speed</span><strong>{hud.speed} km/h</strong></div>
        <div className="ridge-fuel" data-low-fuel={hud.fuel <= 25}><span>Fuel</span><strong data-testid="ridge-fuel">{hud.fuel}%</strong>
          <span className="ridge-fuel-bar" aria-hidden="true"><span style={{ width: `${hud.fuel}%` }} /></span></div>
        <span className="ridge-contact">{hud.grounded ? 'Tires on ground' : 'Airborne'}</span>
        <button disabled={mode !== 'driving' && mode !== 'paused'} onClick={() => mode === 'paused' ? changeMode('driving') : pause()}>{mode === 'paused' ? 'Resume' : 'Pause'}</button>
      </div>
      <div className="ridge-stage">
        <canvas ref={canvas} aria-label="Pip, a helmeted driver in a terracotta buggy, crossing a sandy road with sage mountains and pine trees behind" role="img" />
        {hud.award && <div key={hud.award.id} className="ridge-stunt-popup" data-testid="landing-popup" role="status" aria-atomic="true"
          style={{ animationDuration: `${STUNT_POPUP_SECONDS}s` }}>
          <span className="ridge-stunt-title">Landed!</span><strong>+{hud.award.points.toLocaleString()}</strong><span>{awardLabel(hud.award)}</span>
        </div>}
        {mode !== 'driving' && mode !== 'ready' && <div className="ridge-overlay"><div className="ridge-overlay-panel"><div role="status"><h2>{heading}</h2>
          <p>{mode === 'paused' ? 'Your current run is paused. Resume when you’re ready.'
            : mode === 'error' ? 'Start a fresh run to try again.' : `${hud.score.toLocaleString()} points · ${hud.distance} m this run. Try a different pace on the next attempt.`}</p></div>
          <div className="ridge-result-actions"><button ref={overlayButton} disabled={!loaded} className="ridge-primary" onClick={() => {
            if (mode === 'paused') changeMode('driving');
            else { reset(); changeMode('driving'); }
          }}>{mode === 'paused' ? 'Resume driving' : 'Try again'}</button>
          <button disabled={!loaded} onClick={() => share.current?.open()}>Share score</button></div>
        </div></div>}
      </div>
      <div ref={pedalsElement} className="ridge-pedals">{(['brake', 'gas'] as const).map(value => <button key={value}
        data-pedal={value} aria-pressed={pedals[value]} disabled={mode !== 'driving'}
        onClick={event => { if (event.detail === 0) {
          const source = `assist:${value}`;
          pedal(source, held.current.has(source) ? undefined : value);
        } }}
        onContextMenu={event => event.preventDefault()}
        onPointerDown={event => {
          if ((event.pointerType === 'touch' && 'ontouchstart' in window) || event.button !== 0) return;
          event.preventDefault(); event.currentTarget.setPointerCapture(event.pointerId); pedal(`pointer:${event.pointerId}`, value); }}
        onPointerUp={event => pedal(`pointer:${event.pointerId}`)}
        onPointerCancel={event => pedal(`pointer:${event.pointerId}`)}
        onLostPointerCapture={event => pedal(`pointer:${event.pointerId}`)}
        onBlur={() => { for (const [source, active] of held.current) if (active === value && !source.startsWith('pointer:') && !source.startsWith('touch:')) held.current.delete(source); setPedals(input()); }}>
        <strong>{value === 'gas' ? 'Gas' : 'Brake'}</strong><span>{value === 'gas' ? '→ / D · nose up in air' : '← / A · nose down in air'}</span>
      </button>)}</div>
    </section>
    <div className="ridge-run-feedback" role="status">{hud.fuel === 0 && mode === 'driving' ? 'Tank empty — coast to fuel if you can.'
      : hud.pickupFlash ? '+24 fuel. Keep rolling.' : hud.fuel <= 25 && mode === 'driving' ? 'Fuel is running low. Look for the fuel cans.' : ''}</div>
    <div className="ridge-footer"><p>Live run only. Refresh or leave to start fresh.</p><div className="ridge-run-tools"><button disabled={!loaded} aria-label={musicEnabled ? 'Mute music' : 'Enable music'} aria-pressed={musicEnabled}
      onClick={() => { musicEnabledRef.current = !musicEnabledRef.current; setMusicEnabled(musicEnabledRef.current); setAudioUnavailable(false); syncMusic(modeRef.current === 'driving'); }}>
      Music {musicEnabled ? 'on' : 'off'}</button><SoundToggle sound={sound} onToggle={() => syncMusic(modeRef.current === 'driving')} /><button disabled={mode === 'ready'} onClick={() => {
      if (mode === 'driving' || mode === 'paused') { pause(); dialog.current?.showModal(); }
      else reset();
    }}>Restart run</button><ScoreShare ref={share} hideTrigger={mode !== 'driving' && mode !== 'ready'} disabled={!loaded || mode === 'ready'} pause={pause} scene={canvas} captureScene={() => captureScene.current()}
      getRun={() => ({ score: simulation.current?.score ?? 0, distance: simulation.current?.distance ?? 0 })} /></div></div>
    {audioUnavailable && <p role="status">Music is unavailable right now. You can keep driving.</p>}
    <section className="ridge-instructions"><h2>How to play</h2><ul>
      <li>Hold Gas or → / D to accelerate. Release to coast.</li><li>Hold Brake or ← / A to slow down. Both pedals together brake.</li>
      <li>In the air, Gas lifts the nose; Brake lowers it. Both together give neutral balance input.</li>
      <li>Each metre earns 1 point. Land on both wheels to bank {AIRTIME_RATE} points per second airborne and {FLIP_POINTS} per full flip.</li>
      <li>Drive through fuel cans to refill. An empty tank cuts the engine; you can still coast and brake.</li>
      <li>Release Gas before a crest. Use the pedals in the air to rotate and land on your wheels.</li><li>Slow down for hanging bridges. An upside-down landing or a fall into the ravine ends the run.</li><li>Press P or Escape to pause. Select Resume to continue.</li>
    </ul><p>Ramps, rolling hills and suspended bridges reward pacing and airborne balance. Soft music starts with your drive. Music controls the background track; the speaker button mutes all sound.</p></section>
    <dialog ref={dialog} onCancel={() => changeMode('paused')}><h2>Start a fresh run?</h2><p>Your current distance will be cleared.</p>
      <div className="ridge-dialog-actions"><button autoFocus onClick={() => { dialog.current?.close(); changeMode('paused'); }}>Keep paused</button>
        <button className="ridge-primary" onClick={() => { dialog.current?.close(); reset(); }}>Start fresh</button></div></dialog>
  </main>;
}
