import { useGameSound } from "../shared/useGameSound";
import { useEffect, useRef, useState } from "react";
import { DirectionButtons, GameShell, usePause } from "../shared/GameShell";
import { advanceDodge, clampPlayer, createDodge, type Point } from "./rules";
import "./dodge.css";
export default function OrbitDodge() {
  const model = useRef(createDodge()),
    canvas = useRef<HTMLCanvasElement>(null),
    target = useRef<Point | null>(null),
    keys = useRef(new Set<string>()),
    dragging = useRef(false);
  const [phase, setPhase] = useState<"ready" | "running" | "over">("ready"),
    [seconds, setSeconds] = useState(0);
  const [paused, setPaused] = usePause();
  const sound = useGameSound(paused);
  function clearInput() {
    target.current = null;
    keys.current.clear();
    dragging.current = false;
  }
  function reset(start = false) {
    if (start) sound.play("start");
    model.current = createDodge();
    clearInput();
    setSeconds(0);
    setPhase(start ? "running" : "ready");
    draw();
  }
  function draw() {
    const el = canvas.current,
      ctx = el?.getContext("2d");
    if (!el || !ctx) return;
    const s = model.current;
    ctx.setTransform(el.width / 320, 0, 0, el.height / 320, 0, 0);
    ctx.clearRect(0, 0, 320, 320);
    ctx.fillStyle = "#a8b5a0";
    ctx.fillRect(0, 0, 320, 320);
    ctx.beginPath();
    ctx.arc(160, 160, 144, 0, Math.PI * 2);
    ctx.fillStyle = "#d9e0d0";
    ctx.fill();
    ctx.strokeStyle = "#8b9f80";
    ctx.lineWidth = 1;
    for (const radius of [48, 96, 144]) {
      ctx.beginPath();
      ctx.arc(160, 160, radius, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.save();
    ctx.beginPath();
    ctx.arc(160, 160, 145, 0, Math.PI * 2);
    ctx.clip();
    for (const h of s.hazards) {
      ctx.fillStyle = "#bd351a";
      if (h.warning > 0) {
        const angle = Math.atan2(h.y - 160, h.x - 160),
          x = 160 + Math.cos(angle) * 136,
          y = 160 + Math.sin(angle) * 136;
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(angle);
        ctx.beginPath();
        ctx.moveTo(-8, 0);
        ctx.lineTo(6, -7);
        ctx.lineTo(6, 7);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      } else {
        ctx.beginPath();
        ctx.arc(h.x, h.y, 8, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.beginPath();
    ctx.arc(s.player.x, s.player.y, 10, 0, Math.PI * 2);
    ctx.fillStyle = "#fffaf2";
    ctx.fill();
    ctx.strokeStyle = "#364b37";
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
    el.setAttribute(
      "aria-label",
      `Dodge arena. Orb at ${Math.round(s.player.x)}, ${Math.round(s.player.y)}. ${Math.floor(s.time)} seconds survived.`,
    );
  }
  useEffect(() => {
    const el = canvas.current!;
    const resize = () => {
      const size = Math.round(
        el.getBoundingClientRect().width * Math.min(2, devicePixelRatio || 1),
      );
      el.width = size;
      el.height = size;
      draw();
    };
    const observer = new ResizeObserver(resize);
    observer.observe(el);
    resize();
    return () => observer.disconnect();
  }, []);
  useEffect(() => {
    if (paused || phase !== "running") {
      clearInput();
      return;
    }
    let frame = 0,
      previous = performance.now(),
      lastSecond = Math.floor(model.current.time);
    const tick = (now: number) => {
      const elapsed = Math.min(0.05, (now - previous) / 1000);
      previous = now;
      let destination = target.current;
      if (!destination && keys.current.size) {
        const x =
            Number(keys.current.has("ArrowRight")) -
            Number(keys.current.has("ArrowLeft")),
          y =
            Number(keys.current.has("ArrowDown")) -
            Number(keys.current.has("ArrowUp")),
          length = Math.hypot(x, y) || 1;
        destination = {
          x: model.current.player.x + (x / length) * 240 * elapsed,
          y: model.current.player.y + (y / length) * 240 * elapsed,
        };
      }
      const previousWave = model.current.wave;
      model.current = advanceDodge(model.current, elapsed, destination);
      draw();
      if (
        !dragging.current &&
        target.current &&
        Math.hypot(
          model.current.player.x - target.current.x,
          model.current.player.y - target.current.y,
        ) < 1
      )
        target.current = null;
      const second = Math.floor(model.current.time);
      if (second !== lastSecond) {
        lastSecond = second;
        setSeconds(second);
      }
      if (model.current.wave !== previousWave && model.current.wave % 3 === 1)
        sound.play("warning");
      if (model.current.over) {
        sound.play("end");
        clearInput();
        setPhase("over");
      } else frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [paused, phase]);
  useEffect(() => {
    const down = (event: KeyboardEvent) => {
      if (!event.key.startsWith("Arrow") || paused || phase !== "running")
        return;
      event.preventDefault();
      keys.current.add(event.key);
    };
    const up = (event: KeyboardEvent) => keys.current.delete(event.key);
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", clearInput);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", clearInput);
    };
  }, [paused, phase]);
  function point(event: React.PointerEvent<HTMLCanvasElement>) {
    const rect = event.currentTarget.getBoundingClientRect();
    return clampPlayer({
      x: ((event.clientX - rect.left) / rect.width) * 320,
      y:
        ((event.clientY - rect.top - (event.pointerType === "touch" ? 24 : 0)) /
          rect.height) *
        320,
    });
  }
  return (
    <GameShell
      sound={sound}
      title="Orbit Dodge"
      number="07"
      subtitle="A little room to keep moving."
      scoreLabel="Seconds"
      score={seconds}
      secondaryLabel="Wave"
      secondaryValue={phase === "ready" ? "Ready" : model.current.wave}
      paused={paused}
      onPause={setPaused}
      onReset={reset}
      hint={
        phase === "ready"
          ? "Watch the edge warnings. Drag anywhere to move."
          : phase === "over"
            ? "One more orbit? Start a fresh run."
            : "Keep moving. The triangles warn you where hazards enter."
      }
    >
      <div>
        <canvas
          ref={canvas}
          className="dodge-arena"
          role="img"
          aria-label="Dodge arena. Orb at 160, 160. 0 seconds survived."
          onPointerDown={(event) => {
            if (paused || phase !== "running") return;
            dragging.current = true;
            target.current = point(event);
            event.currentTarget.setPointerCapture(event.pointerId);
          }}
          onPointerMove={(event) => {
            if (dragging.current && !paused) target.current = point(event);
          }}
          onPointerUp={clearInput}
          onPointerCancel={clearInput}
          onLostPointerCapture={clearInput}
        />
        <DirectionButtons
          disabled={paused || phase !== "running"}
          onMove={(direction) => {
            const p = model.current.player;
            target.current = clampPlayer({
              x:
                p.x +
                (direction === "left" ? -48 : direction === "right" ? 48 : 0),
              y:
                p.y +
                (direction === "up" ? -48 : direction === "down" ? 48 : 0),
            });
          }}
        />
      </div>
      {phase !== "running" && !paused && (
        <div className="original-overlay">
          <h2>
            {phase === "ready" ? "Find your space." : "A good little orbit."}
          </h2>
          <p>
            {phase === "ready"
              ? "Dodge the terracotta dots. Edge triangles give you a warning."
              : `${seconds} seconds survived. Your next run starts fresh.`}
          </p>
          <button
            className="original-button primary"
            onClick={() => reset(true)}
          >
            {phase === "ready" ? "Start dodging" : "Play again"}
          </button>
        </div>
      )}
      <span className="sr-only" role="status">
        {phase === "over" ? `Run ended. ${seconds} seconds survived.` : ""}
      </span>
    </GameShell>
  );
}
