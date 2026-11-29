import { useGameSound } from "../shared/useGameSound";
import { useEffect, useRef, useState } from "react";
import { GameShell, usePause } from "../shared/GameShell";
import { useAnimationPause } from "../shared/useAnimationPause";
import { fits, newGrove, placePiece, SHAPES, type Grove } from "./rules";
import "./grove.css";
type Anchor = { col: number; row: number };
export default function BlockGrove() {
  const [state, setState] = useState<Grove | null>(null),
    model = useRef<Grove | null>(null),
    [selected, setSelected] = useState(0),
    [anchor, setAnchor] = useState<Anchor | null>(null),
    [note, setNote] = useState(
      "Select a shape, tap an anchor, then Place piece.",
    );
  const [paused, setPaused] = usePause();
  const sound = useGameSound(paused);
  const scene = useAnimationPause(paused),
    board = useRef<HTMLDivElement>(null);
  const drag = useRef<{
      slot: number;
      x: number;
      y: number;
      active: boolean;
    } | null>(null),
    wasDrag = useRef(false);
  function reset() {
    const next = newGrove();
    model.current = next;
    setState(next);
    setSelected(0);
    setAnchor(null);
    drag.current = null;
    setNote("Select a shape, tap an anchor, then Place piece.");
  }
  useEffect(reset, []);
  useEffect(() => {
    if (paused) {
      drag.current = null;
      wasDrag.current = false;
    }
  }, [paused]);
  function choose(slot: number) {
    if (
      paused ||
      !model.current ||
      model.current.over ||
      model.current.offers[slot] === null
    )
      return;
    setSelected(slot);
    setNote("Tap an anchor to preview this shape.");
  }
  function commit(slot = selected, at = anchor) {
    const current = model.current;
    if (!current || paused || !at) return;
    const next = placePiece(current, slot, at.col, at.row);
    if (next === current) {
      sound.play("miss");
      setNote("That shape does not fit here. Try another anchor.");
      return;
    }
    sound.play(
      next.over ? "end" : next.lines > current.lines ? "clear" : "land",
    );
    model.current = next;
    setState(next);
    setAnchor(null);
    setSelected(next.offers.findIndex((id) => id !== null));
    const lines = next.lines - current.lines;
    setNote(
      next.over
        ? "No space for the remaining shapes. Try a fresh grove."
        : lines
          ? `${lines} ${lines === 1 ? "line" : "lines"} cleared. A little more room.`
          : "Placed. Choose your next shape.",
    );
  }
  function atPointer(event: React.PointerEvent): Anchor | null {
    const rect = board.current!.getBoundingClientRect(),
      x = event.clientX - rect.left,
      y = event.clientY - rect.top - 32;
    if (x < 0 || x >= rect.width || y < 0 || y >= rect.height) return null;
    return {
      col: Math.floor((x / rect.width) * 8),
      row: Math.floor((y / rect.height) * 8),
    };
  }
  const id = state?.offers[selected],
    shape = id === undefined || id === null ? null : SHAPES[id];
  const valid = !!(
    state &&
    shape &&
    anchor &&
    fits(state.board, shape, anchor.col, anchor.row)
  );
  const footprint = new Set(
    shape && anchor
      ? shape.cells
          .filter(([x, y]) => anchor.col + x < 8 && anchor.row + y < 8)
          .map(([x, y]) => (anchor.row + y) * 8 + anchor.col + x)
      : [],
  );
  const message = anchor
    ? valid
      ? "Fits here. Tap Place piece."
      : "Does not fit. Choose another anchor."
    : note;
  return (
    <GameShell
      sound={sound}
      title="Block Grove"
      number="08"
      subtitle="A little space. A satisfying clear."
      score={state?.score ?? 0}
      secondaryLabel="Lines"
      secondaryValue={state?.lines ?? 0}
      paused={paused}
      onPause={setPaused}
      onReset={reset}
      hint={message}
      tools={
        <button
          className="original-button primary"
          disabled={paused || !valid || state?.over}
          onClick={() => commit()}
        >
          Place piece
        </button>
      }
    >
      <div ref={scene} className="grove-scene">
        <div
          ref={board}
          className="grove-board"
          role="grid"
          aria-label="Block Grove placement board"
          aria-rowcount={8}
          aria-colcount={8}
          onKeyDown={(event) => {
            if (paused || !state || state.over) return;
            if (event.key === "Enter" || event.key === " ") {
              event.preventDefault();
              commit();
              return;
            }
            if (event.key === "Escape") {
              setAnchor(null);
              return;
            }
            if (!event.key.startsWith("Arrow")) return;
            event.preventDefault();
            const at = anchor ?? { col: 0, row: 0 },
              next = {
                col: Math.max(
                  0,
                  Math.min(
                    7,
                    at.col +
                      (event.key === "ArrowRight"
                        ? 1
                        : event.key === "ArrowLeft"
                          ? -1
                          : 0),
                  ),
                ),
                row: Math.max(
                  0,
                  Math.min(
                    7,
                    at.row +
                      (event.key === "ArrowDown"
                        ? 1
                        : event.key === "ArrowUp"
                          ? -1
                          : 0),
                  ),
                ),
              };
            setAnchor(next);
            board.current
              ?.querySelector<HTMLButtonElement>(
                `[data-cell="${next.row * 8 + next.col}"]`,
              )
              ?.focus();
          }}
        >
          {Array.from({ length: 8 }, (_, row) => (
            <div role="row" className="grove-row" key={row}>
              {Array.from({ length: 8 }, (_, col) => {
                const index = row * 8 + col,
                  value = state?.board[index] ?? 0;
                return (
                  <button
                    role="gridcell"
                    aria-rowindex={row + 1}
                    aria-colindex={col + 1}
                    aria-label={`Row ${row + 1}, column ${col + 1}, ${value ? "occupied" : "empty"}`}
                    aria-selected={anchor?.row === row && anchor.col === col}
                    data-cell={index}
                    data-value={value || undefined}
                    data-preview={
                      footprint.has(index)
                        ? valid
                          ? "valid"
                          : "invalid"
                        : undefined
                    }
                    data-placed={
                      state?.placed.includes(index) && value
                        ? state.turn
                        : undefined
                    }
                    tabIndex={
                      anchor
                        ? anchor.col === col && anchor.row === row
                          ? 0
                          : -1
                        : index === 0
                          ? 0
                          : -1
                    }
                    key={index}
                    disabled={paused || !state || state.over}
                    onClick={() => setAnchor({ col, row })}
                    className="grove-cell"
                  />
                );
              })}
            </div>
          ))}
          <div className="grove-clears" aria-hidden="true" key={state?.turn}>
            {state?.cleared.map(({ index, value }) => (
              <span
                key={index}
                data-value={value}
                className="grove-ghost"
                style={{
                  gridColumn: (index % 8) + 1,
                  gridRow: Math.floor(index / 8) + 1,
                }}
              />
            ))}
          </div>
        </div>
        <div className="grove-offers" aria-label="Shape offers">
          {(state?.offers ?? [null, null, null]).map((offer, slot) => {
            const piece = offer === null ? null : SHAPES[offer];
            return (
              <button
                key={slot}
                className="grove-offer"
                aria-label={`Shape ${slot + 1}: ${piece?.name ?? "used"}`}
                aria-pressed={selected === slot && !!piece}
                disabled={paused || !piece || state?.over}
                onClick={(event) => {
                  if (event.detail === 0 || !wasDrag.current) choose(slot);
                }}
                onPointerDown={(event) => {
                  if (paused || !piece || state?.over) return;
                  choose(slot);
                  wasDrag.current = false;
                  drag.current = {
                    slot,
                    x: event.clientX,
                    y: event.clientY,
                    active: false,
                  };
                  event.currentTarget.setPointerCapture(event.pointerId);
                }}
                onPointerMove={(event) => {
                  const current = drag.current;
                  if (!current || paused) return;
                  if (
                    Math.hypot(
                      event.clientX - current.x,
                      event.clientY - current.y,
                    ) > 8
                  ) {
                    current.active = true;
                    wasDrag.current = true;
                  }
                  if (current.active) setAnchor(atPointer(event));
                }}
                onPointerUp={(event) => {
                  const current = drag.current;
                  drag.current = null;
                  if (current?.active) {
                    const at = atPointer(event);
                    if (at) commit(current.slot, at);
                    else {
                      setAnchor(null);
                      setNote(
                        "Drop on the board, or tap an anchor and Place piece.",
                      );
                    }
                  }
                }}
                onPointerCancel={() => {
                  drag.current = null;
                  setAnchor(null);
                }}
                onLostPointerCapture={() => {
                  drag.current = null;
                }}
              >
                {piece ? (
                  <svg viewBox="0 0 64 48" aria-hidden="true">
                    {piece.cells.map(([x, y]) => (
                      <rect
                        key={`${x}-${y}`}
                        x={14 + x * 12}
                        y={6 + y * 12}
                        width={10}
                        height={10}
                        rx={2}
                      />
                    ))}
                  </svg>
                ) : (
                  <span aria-hidden="true">—</span>
                )}
              </button>
            );
          })}
        </div>
      </div>
      {state?.over && !paused && (
        <div className="original-overlay">
          <h2>A lovely little grove.</h2>
          <p>{state.score} points. No room for the remaining shapes.</p>
          <button className="original-button primary" onClick={reset}>
            Play again
          </button>
        </div>
      )}
      <span className="sr-only" role="status">
        {message}
      </span>
    </GameShell>
  );
}
