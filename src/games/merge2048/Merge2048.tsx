import { useGameSound } from "../shared/useGameSound";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { useTouchSwipe, swipeDirection } from "./useTouchSwipe";
import "./touch.css";
import { GameShell, DirectionButtons, usePause } from "../shared/GameShell";
import {
  canMove,
  moveBoard,
  newGame,
  spawnTile,
  type Direction,
  type Run,
} from "./rules";
const SLIDE_MS = 120;
type ViewRun = Run & { merged?: number[]; turn?: number };
type Slide = {
  moves: ReturnType<typeof moveBoard>["moves"];
  next: ViewRun;
  audible: boolean;
};
export default function Merge2048() {
  const [state, setState] = useState<ViewRun | null>(null);
  const [slide, setSlide] = useState<Slide | null>(null);
  const current = useRef<ViewRun | null>(null);
  const active = useRef<Slide | null>(null);
  const queued = useRef<{ direction: Direction; audible: boolean } | null>(
    null,
  );
  const [paused, setPaused] = usePause();
  const sound = useGameSound(paused);
  const [announcement, setAnnouncement] = useState("");
  const board = useRef<HTMLDivElement>(null);
  const pointer = useRef<{ x: number; y: number } | null>(null);
  useEffect(() => {
    updateRun(newGame());
  }, []);
  const won = Boolean(
    state && !state.continued && state.board.some((n) => n >= 2048),
  );
  const over = Boolean(state && !canMove(state.board));
  function updateRun(next: ViewRun) {
    current.current = next;
    setState(next);
  }
  function cancelSlide() {
    active.current = null;
    queued.current = null;
    setSlide(null);
  }
  function finishSlide(transaction: Slide) {
    if (active.current !== transaction) return;
    active.current = null;
    setSlide(null);
    if (transaction.audible)
      sound.play(
        !canMove(transaction.next.board)
          ? "end"
          : !transaction.next.continued &&
              transaction.next.board.some((n) => n >= 2048)
            ? "success"
            : transaction.next.merged?.length
              ? "merge"
              : "move",
      );
    updateRun(transaction.next);
    const direction = queued.current;
    queued.current = null;
    if (direction) move(direction.direction, direction.audible);
  }
  function move(direction: Direction, audible = !sound.isMuted()) {
    const previous = current.current;
    if (
      paused ||
      !previous ||
      (!previous.continued && previous.board.some((n) => n >= 2048)) ||
      !canMove(previous.board)
    )
      return;
    if (active.current) {
      // Keep the latest swipe without building up a lagging queue of moves.
      queued.current = { direction, audible };
      return;
    }
    const result = moveBoard(previous.board, direction);
    if (!result.changed) return;
    const next: ViewRun = {
      board: spawnTile(result.board),
      merged: result.merged,
      turn: (previous.turn ?? 0) + 1,
      score: previous.score + result.gained,
      previous: { board: previous.board, score: previous.score },
      continued: previous.continued,
    };
    setAnnouncement(
      result.gained
        ? `Merged for ${result.gained} points.`
        : `Moved ${direction}.`,
    );
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      if (audible)
        sound.play(
          !canMove(next.board)
            ? "end"
            : !next.continued && next.board.some((n) => n >= 2048)
              ? "success"
              : result.gained
                ? "merge"
                : "move",
        );
      updateRun(next);
      return;
    }
    const transaction = { moves: result.moves, next, audible };
    active.current = transaction;
    setSlide(transaction);
  }
  useEffect(() => {
    if (!slide) return;
    const finish = () => finishSlide(slide);
    if (paused) {
      queued.current = null;
      finish();
      return;
    }
    const timer = window.setTimeout(finish, SLIDE_MS + 100);
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const reduce = () => {
      if (media.matches) finish();
    };
    media.addEventListener("change", reduce);
    return () => {
      window.clearTimeout(timer);
      media.removeEventListener("change", reduce);
    };
  }, [slide, paused]);
  function undo() {
    const run = active.current?.next ?? current.current;
    cancelSlide();
    if (run?.previous) {
      sound.play("tap");
      updateRun({ ...run.previous, continued: run.continued });
    }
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
  const nativeTouchSeen = useTouchSwipe(
    board,
    state !== null,
    paused || won || over,
    move,
  );
  if (!state)
    return <p className="original-save-note">Preparing your board…</p>;
  const reset = () => {
    cancelSlide();
    updateRun(newGame());
    setAnnouncement("New game started.");
  };
  return (
    <GameShell
      sound={sound}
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
          disabled={(!state.previous && !slide) || paused}
          onClick={undo}
        >
          Undo move
        </button>
      }
    >
      <div
        className="merge-board"
        ref={board}
        role="group"
        aria-label="2048 board"
        data-testid="merge-board"
        data-sliding={Boolean(slide)}
        style={{ "--slide-duration": `${SLIDE_MS}ms` } as CSSProperties}
        onPointerDown={(e) => {
          if (
            e.button !== 0 ||
            (e.pointerType === "touch" && nativeTouchSeen.current)
          )
            return;
          pointer.current = { x: e.clientX, y: e.clientY };
          if (e.pointerType !== "touch") {
            try {
              e.currentTarget.setPointerCapture(e.pointerId);
            } catch {
              /* Mouse release on the board still works without capture. */
            }
          }
        }}
        onPointerCancel={() => {
          pointer.current = null;
        }}
        onPointerUp={(e) => {
          if (e.pointerType === "touch" && nativeTouchSeen.current) {
            pointer.current = null;
            return;
          }
          if (!pointer.current) return;
          const dx = e.clientX - pointer.current.x,
            dy = e.clientY - pointer.current.y;
          pointer.current = null;
          const direction = swipeDirection(dx, dy);
          if (direction) move(direction);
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
        {slide && (
          <div
            className="merge-motion"
            key={slide.next.turn}
            aria-hidden="true"
            onAnimationEnd={(event) => {
              if (event.animationName === "tile-slide") finishSlide(slide);
            }}
          >
            {slide.moves.map(({ from, to, value }) => (
              <div
                className="merge-tile merge-moving"
                key={from}
                data-value={value}
                data-large={value >= 128}
                data-digits={String(value).length}
                style={
                  {
                    gridColumn: (from % 4) + 1,
                    gridRow: Math.floor(from / 4) + 1,
                    "--dx": (to % 4) - (from % 4),
                    "--dy": Math.floor(to / 4) - Math.floor(from / 4),
                  } as CSSProperties
                }
              >
                <span>{value}</span>
              </div>
            ))}
          </div>
        )}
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
              onClick={() => updateRun({ ...state, continued: true })}
            >
              Keep playing
            </button>
          ) : (
            <button className="original-button primary" onClick={reset}>
              Play again
            </button>
          )}
          {state.previous && (
            <button className="original-button" onClick={undo}>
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
