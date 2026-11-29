import { useGameSound } from "../shared/useGameSound";
import { useEffect, useState, type CSSProperties } from "react";
import { GameShell, usePause } from "../shared/GameShell";
import { useAnimationPause } from "../shared/useAnimationPause";
import { garden, clearArrow, canExit, hint, vectors } from "./rules";
import "./arrows.css";
const GARDENS = 20;
export default function ArrowGarden() {
  const [level, setLevel] = useState(0),
    [state, setState] = useState(() => garden(0));
  const [exiting, setExiting] = useState<number[]>([]),
    [suggested, setSuggested] = useState<number | null>(null);
  const [blocked, setBlocked] = useState({ id: -1, attempt: 0 });
  const [message, setMessage] = useState(
    "Tap a tip with a clear path to the edge.",
  );
  const [paused, setPaused] = usePause();
  const sound = useGameSound(paused);
  const scene = useAnimationPause(paused);
  useEffect(() => {
    const media = matchMedia("(prefers-reduced-motion: reduce)");
    const change = () => {
      if (media.matches) setExiting([]);
    };
    media.addEventListener("change", change);
    return () => media.removeEventListener("change", change);
  }, []);
  const complete =
    state.cleared.length === state.arrows.length && exiting.length === 0;
  function load(next: number) {
    setLevel(next);
    setState(garden(next));
    setExiting([]);
    setSuggested(null);
    setBlocked({ id: -1, attempt: 0 });
    setMessage("Tap a tip with a clear path to the edge.");
  }
  function clear(id: number) {
    if (paused || state.cleared.includes(id)) return;
    if (!canExit(state, id)) {
      sound.play("miss");
      setBlocked((previous) => ({ id, attempt: previous.attempt + 1 }));
      setMessage("That path is blocked. Try another tip.");
      return;
    }
    sound.play(
      state.cleared.length + 1 === state.arrows.length ? "success" : "clear",
    );
    setState((previous) => clearArrow(previous, id));
    setSuggested(null);
    setBlocked({ id: -1, attempt: 0 });
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches)
      setExiting((previous) => [...previous, id]);
    setMessage(`Arrow ${id + 1} is clear. Find the next path.`);
  }
  return (
    <GameShell
      sound={sound}
      title="Arrow Garden"
      number="05"
      subtitle="A little room to leave."
      scoreLabel="Arrows cleared"
      score={state.cleared.length}
      secondaryLabel="Garden"
      secondaryValue={`${level + 1} / ${GARDENS}`}
      paused={paused}
      onPause={setPaused}
      onReset={() => load(0)}
      hint={message}
      tools={
        <button
          className="original-button primary"
          disabled={paused || complete}
          onClick={() => {
            const id = hint(state);
            setSuggested(id);
            setMessage(
              id === null
                ? "The garden is clear."
                : `Arrow ${id + 1} has a clear path. Tap its highlighted tip.`,
            );
          }}
        >
          Show a hint
        </button>
      }
    >
      <div
        className="arrow-board"
        ref={scene}
        data-testid="arrow-board"
        role="group"
        aria-label={`Garden ${level + 1}, ${state.arrows.length - state.cleared.length} arrows remaining`}
        style={{ "--garden-size": state.size } as CSSProperties}
      >
        {state.arrows.map((arrow) => {
          const leaving = exiting.includes(arrow.id);
          if (state.cleared.includes(arrow.id) && !leaving) return null;
          const head = arrow.cells[arrow.cells.length - 1],
            delta = vectors[arrow.direction];
          return (
            <div
              key={`${level}-${arrow.id}`}
              className={`arrow-piece ${leaving ? "arrow-exiting" : ""}`}
              style={
                { "--exit-x": delta.x, "--exit-y": delta.y } as CSSProperties
              }
              onAnimationEnd={(event) => {
                if (event.animationName === "arrow-exit")
                  setExiting((previous) =>
                    previous.filter((id) => id !== arrow.id),
                  );
              }}
            >
              <svg
                viewBox={`0 0 ${state.size} ${state.size}`}
                aria-hidden="true"
              >
                <polyline
                  points={arrow.cells
                    .map((cell) => `${cell.x + 0.5},${cell.y + 0.5}`)
                    .join(" ")}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth=".12"
                  strokeLinecap="round"
                />
              </svg>
              <button
                className={`arrow-tip ${suggested === arrow.id ? "arrow-hint" : ""} ${blocked.id === arrow.id ? "arrow-blocked" : ""}`}
                disabled={paused || leaving}
                aria-label={`Clear arrow ${arrow.id + 1} facing ${arrow.direction}`}
                data-arrow-id={arrow.id}
                style={{
                  left: `${(head.x / state.size) * 100}%`,
                  top: `${(head.y / state.size) * 100}%`,
                }}
                onClick={() => clear(arrow.id)}
              >
                <span
                  key={blocked.id === arrow.id ? blocked.attempt : "idle"}
                  style={{
                    rotate: `${{ right: 0, down: 90, left: 180, up: 270 }[arrow.direction]}deg`,
                  }}
                >
                  <svg viewBox="0 0 32 32" aria-hidden="true">
                    <path
                      d="M9 6L21 16L9 26"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </span>
              </button>
            </div>
          );
        })}
        {complete && !paused && (
          <div className="original-overlay">
            <h2>
              {level === GARDENS - 1
                ? "Every garden, a little clearer."
                : "A little more breathing room."}
            </h2>
            <p>
              {level === GARDENS - 1
                ? "You cleared all twenty gardens."
                : "All arrows found their way out."}
            </p>
            <button
              className="original-button primary"
              onClick={() => load(level === GARDENS - 1 ? 0 : level + 1)}
            >
              {level === GARDENS - 1 ? "Play again" : "Next garden"}
            </button>
          </div>
        )}
      </div>
      <span className="sr-only" role="status">
        {message}
      </span>
    </GameShell>
  );
}
