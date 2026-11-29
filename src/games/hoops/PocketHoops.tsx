import { useGameSound } from "../shared/useGameSound";
import { useEffect, useRef, useState } from "react";
import { GameShell, usePause } from "../shared/GameShell";
import { useAnimationPause } from "../shared/useAnimationPause";
import {
  BALL,
  launch,
  advanceShot,
  shotForAim,
  aimFromDrag,
  preview,
  type Velocity,
  type Shot,
} from "./rules";
import "./hoops.css";
const positions = [235, 205, 245, 215, 250];
type Phase = "ready" | "flying" | "basket" | "miss" | "over";
export default function PocketHoops() {
  const [score, setScore] = useState(0),
    [misses, setMisses] = useState(0),
    [hoop, setHoop] = useState(235),
    [angle, setAngle] = useState(75),
    [aim, setAim] = useState<Velocity>(() => shotForAim(75)),
    [phase, setPhase] = useState<Phase>("ready");
  const [paused, setPaused] = usePause();
  const sound = useGameSound(paused);
  const scene = useAnimationPause(paused);
  const court = useRef<SVGSVGElement>(null),
    ball = useRef<SVGGElement>(null),
    flight = useRef<Shot | null>(null),
    dragging = useRef(false);
  const [note, setNote] = useState(
    "Drag up from the ball, or use Aim and Shoot.",
  );
  function draw(shot: { x: number; y: number; time?: number }) {
    ball.current?.setAttribute(
      "transform",
      `translate(${shot.x} ${shot.y}) rotate(${(shot.time ?? 0) * 240})`,
    );
  }
  function shoot(velocity = aim) {
    if (paused || phase !== "ready" || flight.current?.status === "flying")
      return;
    sound.play("launch");
    flight.current = launch(velocity);
    draw(flight.current);
    setPhase("flying");
    setNote("Watch your arc.");
  }
  useEffect(() => {
    if (paused) {
      dragging.current = false;
      return;
    }
    if (phase !== "flying") return;
    let frame = 0,
      previous = performance.now();
    function tick(now: number) {
      if (!flight.current) return;
      const next = advanceShot(flight.current, (now - previous) / 1000, hoop);
      previous = now;
      flight.current = next;
      draw(next);
      if (next.status === "basket") {
        sound.play("collect");
        setScore((value) => value + 1);
        setPhase("basket");
        setNote("Lovely swish! Next shot moves the hoop.");
      } else if (next.status === "miss") {
        const count = misses + 1;
        sound.play(count >= 3 ? "end" : "miss");
        setMisses(count);
        setPhase(count >= 3 ? "over" : "miss");
        setNote(
          count >= 3
            ? "Three misses. A fresh run is waiting."
            : "A little off. Try a different arc.",
        );
      } else frame = requestAnimationFrame(tick);
    }
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [phase, paused, hoop, misses]);
  function ready() {
    flight.current = null;
    dragging.current = false;
    draw(BALL);
    setPhase("ready");
    setAngle(75);
    setAim(shotForAim(75));
    setNote("Drag up from the ball, or use Aim and Shoot.");
  }
  function reset() {
    setScore(0);
    setMisses(0);
    setHoop(235);
    ready();
  }
  function adjust(delta: number) {
    if (paused || phase !== "ready") return;
    const next = Math.max(40, Math.min(85, angle + delta));
    setAngle(next);
    setAim(shotForAim(next));
    setNote(`Aim: ${next} degrees. Shoot when you are ready.`);
  }
  useEffect(() => {
    const key = (event: KeyboardEvent) => {
      if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
        event.preventDefault();
        adjust(event.key === "ArrowLeft" ? 3 : -3);
      }
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  });
  const point = (event: React.PointerEvent) => {
    const rect = court.current!.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * 320,
      y: ((event.clientY - rect.top) / rect.height) * 320,
    };
  };
  return (
    <GameShell
      sound={sound}
      title="Pocket Hoops"
      number="06"
      subtitle="A little arc. A lovely swish."
      scoreLabel="Baskets"
      score={score}
      secondaryLabel="Misses"
      secondaryValue={`${misses} / 3`}
      paused={paused}
      onPause={setPaused}
      onReset={reset}
      hint={note}
    >
      <div ref={scene}>
        <svg
          ref={court}
          className="hoops-court"
          viewBox="0 0 320 320"
          role="img"
          aria-label={`Basketball court. ${phase === "ready" ? "Ready to aim" : phase === "flying" ? "Shot in flight" : phase === "basket" ? "Basket scored" : "Shot finished"}.`}
          onPointerDown={(event) => {
            if (paused || phase !== "ready") return;
            const p = point(event);
            if (Math.hypot(p.x - BALL.x, p.y - BALL.y) > 32) return;
            dragging.current = true;
            event.currentTarget.setPointerCapture(event.pointerId);
          }}
          onPointerMove={(event) => {
            if (!dragging.current || paused) return;
            const next = aimFromDrag(point(event));
            if (next) setAim(next);
          }}
          onPointerUp={(event) => {
            if (!dragging.current) return;
            dragging.current = false;
            const next = aimFromDrag(point(event));
            if (next) shoot(next);
          }}
          onPointerCancel={() => (dragging.current = false)}
          onLostPointerCapture={() => (dragging.current = false)}
        >
          <rect width="320" height="320" rx="12" fill="#202c31" />
          <path d="M20 300H300M20 240H300" stroke="#3c484c" />
          {phase === "ready" && (
            <polyline
              className="hoops-preview"
              points={preview(aim, hoop)
                .map((p) => `${p.x},${p.y}`)
                .join(" ")}
              fill="none"
              stroke="#b9c9ae"
              strokeWidth="2"
              strokeDasharray="2 8"
              strokeLinecap="round"
            />
          )}
          <path d={`M${hoop + 33} 35V125`} stroke="#fffaf2" strokeWidth="6" />
          <g
            key={score}
            className={
              phase === "basket" ? "hoops-net hoops-scored" : "hoops-net"
            }
          >
            <path
              d={`M${hoop - 21} 110L${hoop - 12} 136H${hoop + 12}L${hoop + 21} 110M${hoop - 12} 110L${hoop - 4} 136M${hoop + 12} 110L${hoop + 4} 136`}
              stroke="#fffaf2"
              strokeWidth="2"
              fill="none"
            />
          </g>
          <path
            d={`M${hoop - 25} 110H${hoop + 25}`}
            stroke="#ebac72"
            strokeWidth="5"
            strokeLinecap="round"
          />
          <g
            ref={ball}
            transform={`translate(${BALL.x} ${BALL.y})`}
            className="hoops-ball"
            data-scored={phase === "basket" || undefined}
          >
            <circle r="10" fill="#d66743" stroke="#ebac72" strokeWidth="1.5" />
            <path
              d="M-10 0H10M0 -10V10M-7 -7Q4 0 -7 7"
              fill="none"
              stroke="#713c2d"
              strokeWidth="1"
            />
          </g>
          {phase === "basket" && (
            <text
              className="hoops-plus"
              x="160"
              y="185"
              textAnchor="middle"
              fill="#fffaf2"
              fontSize="30"
              fontWeight="700"
            >
              +1
            </text>
          )}
        </svg>
        <div className="hoops-controls">
          <button
            className="original-button"
            disabled={paused || phase !== "ready"}
            onClick={() => adjust(3)}
          >
            Aim left
          </button>
          <button
            className="original-button primary"
            disabled={paused || phase === "flying" || phase === "over"}
            onClick={() => {
              if (phase === "ready") shoot();
              else {
                setHoop(positions[score % positions.length]);
                ready();
              }
            }}
          >
            {phase === "basket"
              ? "Next shot"
              : phase === "miss"
                ? "Try again"
                : "Shoot"}
          </button>
          <button
            className="original-button"
            disabled={paused || phase !== "ready"}
            onClick={() => adjust(-3)}
          >
            Aim right
          </button>
        </div>
      </div>
      {phase === "over" && !paused && (
        <div className="original-overlay">
          <h2>A little more arc next time.</h2>
          <p>{score} baskets. Three misses.</p>
          <button className="original-button primary" onClick={reset}>
            Play again
          </button>
        </div>
      )}
      <span className="sr-only" role="status">
        {note}
      </span>
    </GameShell>
  );
}
