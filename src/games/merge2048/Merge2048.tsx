import { useEffect, useRef, useState } from "react";
import { GameShell, DirectionButtons, usePause } from "../shared/GameShell";
import {
  canMove,
  moveBoard,
  newGame,
  spawnTile,
  type Direction,
  type Run,
} from "./rules";
export default function Merge2048() {
  const [state, setState] = useState<
    (Run & { merged?: number[]; turn?: number }) | null
  >(null);
  const [paused, setPaused] = usePause();
  const [announcement, setAnnouncement] = useState("");
  const pointer = useRef<{ x: number; y: number } | null>(null);
  useEffect(() => {
    setState(newGame());
  }, []);
  const won = Boolean(
    state && !state.continued && state.board.some((n) => n >= 2048),
  );
  const over = Boolean(state && !canMove(state.board));
  function move(direction: Direction) {
    if (paused || won || over) return;
    setState((previous) => {
      if (!previous) return previous;
      const result = moveBoard(previous.board, direction);
      if (!result.changed) return previous;
      setAnnouncement(
        result.gained
          ? `Merged for ${result.gained} points.`
          : `Moved ${direction}.`,
      );
      return {
        board: spawnTile(result.board),
        merged: result.merged,
        turn: (previous.turn ?? 0) + 1,
        score: previous.score + result.gained,
        previous: { board: previous.board, score: previous.score },
        continued: previous.continued,
      };
    });
  }
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      const directions: Record<string, Direction> = {
        ArrowLeft: "left",
        ArrowRight: "right",
        ArrowUp: "up",
        ArrowDown: "down",
      };
      if (directions[e.key]) {
        e.preventDefault();
        move(directions[e.key]);
      }
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  });
  if (!state)
    return <p className="original-save-note">Preparing your board…</p>;
  const reset = () => {
    setState(newGame());
    setAnnouncement("New game started.");
  };
  return (
    <GameShell
      title="Merge 2048"
      number="01"
      subtitle="Small moves. Satisfying numbers."
      score={state.score}
      secondaryValue={2048}
      paused={paused}
      onPause={setPaused}
      onReset={reset}
      hint="Swipe, tap an arrow, or use your arrow keys."
      tools={
        <button
          className="original-button primary"
          disabled={!state.previous || paused}
          onClick={() => {
            if (state.previous)
              setState({ ...state.previous, continued: state.continued });
          }}
        >
          Undo move
        </button>
      }
    >
      <div
        className="merge-board"
        role="group"
        aria-label="2048 board"
        data-testid="merge-board"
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
          if (Math.max(Math.abs(dx), Math.abs(dy)) < 20) return;
          move(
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
        {state.board.map((value, i) => (
          <div
            role="img"
            className="merge-tile"
            key={`${i}-${value}-${state.merged?.includes(i) ? state.turn : "still"}`}
            data-value={value}
            data-large={value >= 128}
            data-digits={String(value).length}
            data-merged={state.merged?.includes(i) || undefined}
            aria-label={`Row ${Math.floor(i / 4) + 1}, column ${(i % 4) + 1}: ${value || "empty"}`}
          >
            <span>{value || ""}</span>
          </div>
        ))}
      </div>
      <DirectionButtons onMove={move} disabled={paused || won || over} />
      {!paused && (won || over) && (
        <div className="original-overlay">
          <h2>{won ? "A lovely little milestone." : "Every move counts."}</h2>
          <p>
            {won
              ? "You made 2048. Keep going?"
              : `No moves left. Final score: ${state.score}.`}
          </p>
          {won ? (
            <button
              className="original-button primary"
              onClick={() => setState({ ...state, continued: true })}
            >
              Keep playing
            </button>
          ) : (
            <button className="original-button primary" onClick={reset}>
              Play again
            </button>
          )}
          {state.previous && (
            <button
              className="original-button"
              onClick={() =>
                setState({ ...state.previous!, continued: state.continued })
              }
            >
              Undo last move
            </button>
          )}
        </div>
      )}
      <span className="sr-only" role="status">
        {announcement}
      </span>
      <p className="original-save-note">
        This run ends when you leave or refresh.
      </p>
    </GameShell>
  );
}
