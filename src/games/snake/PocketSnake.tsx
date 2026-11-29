import { useGameSound } from "../shared/useGameSound";
import { useEffect, useRef, useState } from "react";
import { DirectionButtons, GameShell, usePause } from "../shared/GameShell";
import { useAnimationPause } from "../shared/useAnimationPause";
import {
  canTurn,
  startSnake,
  stepSnake,
  type Direction,
  type Cell,
} from "./rules";
export default function PocketSnake() {
  const [state, setState] = useState(startSnake);
  const [started, setStarted] = useState(false);
  const [paused, setPaused] = usePause();
  const sound = useGameSound(paused);
  const scene = useAnimationPause(paused);
  const [bite, setBite] = useState<Cell | null>(null);
  const queued = useRef<Direction | null>(null);
  const pointer = useRef<{ x: number; y: number } | null>(null);
  function turn(direction: Direction) {
    if (
      !started ||
      paused ||
      state.over ||
      state.won ||
      queued.current ||
      !canTurn(state.direction, direction)
    )
      return;
    queued.current = direction;
  }
  useEffect(() => {
    if (!started || paused || state.over || state.won) return;
    const timer = setTimeout(() => {
      const direction = queued.current || state.direction;
      queued.current = null;
      const next = stepSnake(state, direction);
      if (next.over) sound.play("end");
      else if (next.won) sound.play("success");
      else if (next.score > state.score) sound.play("collect");
      if (next.score > state.score) setBite(next.body[0]);
      setState(next);
    }, 180);
    return () => clearTimeout(timer);
  }, [state, started, paused]);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      const map: Record<string, Direction> = {
        ArrowLeft: "left",
        ArrowRight: "right",
        ArrowUp: "up",
        ArrowDown: "down",
      };
      if (map[e.key]) {
        e.preventDefault();
        turn(map[e.key]);
      }
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  });
  function reset() {
    setState(startSnake());
    setStarted(false);
    setBite(null);
    queued.current = null;
  }
  return (
    <GameShell
      sound={sound}
      title="Pocket Snake"
      number="03"
      subtitle="A little room to grow."
      score={state.score}
      secondaryValue={state.body.length}
      secondaryLabel="Length"
      paused={paused}
      onPause={setPaused}
      onReset={reset}
      hint="Swipe or use the arrows. Avoid walls and your tail."
    >
      <div
        className="snake-board"
        ref={scene}
        data-active={(started && !state.over && !state.won) || undefined}
        data-testid="snake-board"
        role="img"
        aria-label={`Snake at column ${state.body[0].x + 1}, row ${state.body[0].y + 1}. ${state.score} fruit collected.`}
        onPointerDown={(e) => {
          pointer.current = { x: e.clientX, y: e.clientY };
          e.currentTarget.setPointerCapture(e.pointerId);
        }}
        onPointerCancel={() => (pointer.current = null)}
        onPointerUp={(e) => {
          if (!pointer.current) return;
          const dx = e.clientX - pointer.current.x,
            dy = e.clientY - pointer.current.y;
          pointer.current = null;
          if (Math.max(Math.abs(dx), Math.abs(dy)) < 16) return;
          turn(
            Math.abs(dx) > Math.abs(dy)
              ? dx > 0
                ? "right"
                : "left"
              : dy > 0
                ? "down"
                : "up",
          );
        }}
      >
        {state.body.map((p, i) => (
          <span
            key={i}
            className={`snake-cell snake-segment ${i === 0 ? "snake-head" : ""}`}
            style={{
              transform: `translate(${p.x * 100}%, ${p.y * 100}%)`,
            }}
          />
        ))}
        {bite && (
          <span
            key={`bite-${state.score}`}
            className="snake-cell snake-bite"
            aria-hidden="true"
            style={{
              transform: `translate(${bite.x * 100}%, ${bite.y * 100}%)`,
            }}
          >
            <span />
          </span>
        )}
        {state.food && (
          <span
            className="snake-cell snake-food"
            key={`fruit-${state.score}`}
            style={{
              left: `${(state.food.x / 12) * 100}%`,
              top: `${(state.food.y / 12) * 100}%`,
            }}
          />
        )}
      </div>
      <DirectionButtons
        onMove={turn}
        disabled={!started || paused || state.over || state.won}
      />
      {!started && !paused && (
        <div className="original-overlay">
          <h2>Meet your little snake.</h2>
          <p>Find the fruit. Leave room to turn.</p>
          <button
            className="original-button primary"
            onClick={() => {
              sound.play("start");
              setStarted(true);
            }}
          >
            Start game
          </button>
        </div>
      )}
      {(state.over || state.won) && !paused && (
        <div className="original-overlay">
          <h2>
            {state.won ? "A garden well explored." : "A lovely little run."}
          </h2>
          <p>{state.score} fruit collected.</p>
          <button className="original-button primary" onClick={reset}>
            Play again
          </button>
        </div>
      )}
    </GameShell>
  );
}
