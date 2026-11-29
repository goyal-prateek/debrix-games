import { useGameSound } from "../shared/useGameSound";
import { useEffect, useState } from "react";
import { useAnimationPause } from "../shared/useAnimationPause";
import { GameShell, usePause } from "../shared/GameShell";
import {
  closeTurn,
  flipCard,
  newPairs,
  type PairsState,
  type SymbolName,
} from "./rules";
function Botanical({ name }: { name: SymbolName }) {
  return (
    <svg
      viewBox="0 0 64 64"
      aria-hidden="true"
      className="botanical"
      fill="none"
      stroke="currentColor"
      strokeWidth="3"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {name === "Daisy" ? (
        <>
          {[0, 60, 120, 180, 240, 300].map((angle) => (
            <ellipse
              key={angle}
              cx="32"
              cy="18"
              rx="7"
              ry="11"
              fill="#edb975"
              transform={`rotate(${angle} 32 32)`}
            />
          ))}
          <circle cx="32" cy="32" r="8" fill="#bd351a" />
        </>
      ) : name === "Leaf" ? (
        <>
          <path d="M15 48C8 17 33 9 51 12C52 40 35 55 15 48Z" fill="#b1c39c" />
          <path d="M15 48L44 20M28 35L27 23M34 29L45 31" />
        </>
      ) : name === "Sun" ? (
        <>
          <circle cx="32" cy="32" r="12" fill="#e5b65e" />
          {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => (
            <path key={a} d="M32 6V12" transform={`rotate(${a} 32 32)`} />
          ))}
        </>
      ) : name === "Raindrop" ? (
        <>
          <path
            d="M32 8C27 20 16 29 16 39A16 16 0 0 0 48 39C48 29 37 20 32 8Z"
            fill="#abc4c6"
          />
          <path d="M24 38C22 44 27 48 31 48" />
        </>
      ) : name === "Cherries" ? (
        <>
          <path d="M20 37L36 9L44 38M36 9C42 9 49 14 49 19C41 19 37 15 36 9" />
          <circle cx="19" cy="44" r="11" fill="#d46a51" />
          <circle cx="45" cy="44" r="10" fill="#b84836" />
        </>
      ) : (
        <>
          <path
            d="M32 55V30M32 35C11 35 10 17 13 12C29 13 34 23 32 35ZM32 29C33 14 45 10 54 12C53 26 43 31 32 29Z"
            fill="#b1c39c"
          />
          <path d="M20 55H44" />
        </>
      )}
    </svg>
  );
}
export default function PairGarden() {
  const [state, setState] = useState<PairsState | null>(null);
  const [paused, setPaused] = usePause();
  const sound = useGameSound(paused);
  const scene = useAnimationPause(paused);
  const [deal, setDeal] = useState(0);
  const complete = state?.matched.length === 12;
  function reset() {
    setState(newPairs());
    setDeal((previous) => previous + 1);
  }
  useEffect(() => {
    setState(newPairs());
  }, []);
  useEffect(() => {
    if (!state || state.open.length !== 2 || paused) return;
    const timer = setTimeout(
      () => setState((previous) => (previous ? closeTurn(previous) : previous)),
      800,
    );
    return () => clearTimeout(timer);
  }, [state?.open, paused]);
  if (!state)
    return <p className="original-save-note">Planting your garden…</p>;
  return (
    <GameShell
      sound={sound}
      title="Pair Garden"
      number="04"
      subtitle="A little attention goes a long way."
      scoreLabel="Pairs found"
      score={state.matched.length / 2}
      secondaryValue={state.moves}
      secondaryLabel="Turns"
      paused={paused}
      onPause={setPaused}
      onReset={reset}
      hint={`${state.moves} ${state.moves === 1 ? "turn" : "turns"} · Find six matching pairs. Take your time.`}
    >
      <div className="pairs-board" data-testid="pairs-board" ref={scene}>
        {state.deck.map((name, i) => {
          const matched = state.matched.includes(i),
            open = state.open.includes(i) || matched;
          return (
            <button
              key={`${deal}-${i}`}
              className={`garden-card ${open ? "card-open" : ""} ${matched ? "card-matched" : ""}`}
              aria-label={
                open
                  ? `${matched ? "Matched " : ""}${name}, card ${i + 1}`
                  : `Reveal card ${i + 1}`
              }
              aria-pressed={open}
              disabled={
                paused ||
                matched ||
                state.open.includes(i) ||
                state.open.length === 2
              }
              onClick={() => {
                const next = flipCard(state, i);
                if (next === state) return;
                sound.play(
                  next.matched.length === 12
                    ? "success"
                    : next.matched.length > state.matched.length
                      ? "collect"
                      : next.open.length === 2
                        ? "miss"
                        : "tap",
                );
                setState(next);
              }}
            >
              <span className="garden-card-turner" aria-hidden="true">
                <span className="garden-card-back">
                  <svg viewBox="0 0 64 64" aria-hidden="true">
                    <path
                      d="M32 47V29M32 34C16 34 16 20 18 16C30 16 34 24 32 34ZM32 29C34 18 42 15 49 17C48 27 40 31 32 29Z"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                    />
                  </svg>
                </span>
                <span className="garden-card-front">
                  <Botanical name={name} />
                </span>
              </span>
            </button>
          );
        })}
      </div>
      {complete && !paused && (
        <div className="original-overlay">
          <h2>A garden in good company.</h2>
          <p>All six pairs in {state.moves} turns.</p>
          <button className="original-button primary" onClick={reset}>
            Play again
          </button>
        </div>
      )}
      <span className="sr-only" role="status">
        {complete
          ? "All pairs found."
          : `${state.matched.length / 2} of 6 pairs found. ${state.moves} turns.`}
      </span>
    </GameShell>
  );
}
