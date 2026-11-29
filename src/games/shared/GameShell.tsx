import { useEffect, useRef, useState, type ReactNode } from "react";
import "./originals.css";
import { SoundToggle } from "./SoundToggle";
import type { GameSound } from "./useGameSound";
export function usePause() {
  const [paused, setPaused] = useState(false);
  useEffect(() => {
    const hide = () => {
      if (document.hidden) setPaused(true);
    };
    document.addEventListener("visibilitychange", hide);
    return () => document.removeEventListener("visibilitychange", hide);
  }, []);
  return [paused, setPaused] as const;
}
export function GameShell({
  title,
  sound,
  number,
  subtitle,
  score,
  secondaryValue,
  paused,
  onPause,
  onReset,
  children,
  tools,
  hint,
  scoreLabel = "Score",
  secondaryLabel = "Goal",
}: {
  sound: GameSound;
  title: string;
  number: string;
  subtitle: string;
  score: number;
  secondaryValue: number | string;
  scoreLabel?: string;
  secondaryLabel?: string;
  paused: boolean;
  onPause: (value: boolean) => void;
  onReset: () => void;
  children: ReactNode;
  tools?: ReactNode;
  hint: string;
}) {
  const pause = (value: boolean) => {
    sound.setPaused(value);
    onPause(value);
  };
  const [ready, setReady] = useState(false);
  const [embedded, setEmbedded] = useState(false);
  useEffect(() => {
    setEmbedded(window.parent !== window);
    setReady(true);
  }, []);
  const confirm = useRef<HTMLDialogElement>(null);
  const pausedBeforeParentDialog = useRef<boolean | null>(null);
  useEffect(() => {
    const restart = (event: MessageEvent) => {
      if (
        event.origin !== window.location.origin ||
        event.source !== window.parent
      )
        return;
      if (event.data === "debrix:new-game") {
        pausedBeforeParentDialog.current = null;
        onReset();
        pause(false);
      } else if (event.data === "debrix:confirm-restart") {
        pausedBeforeParentDialog.current = paused;
        pause(true);
      } else if (
        event.data === "debrix:cancel-restart" &&
        pausedBeforeParentDialog.current !== null
      ) {
        pause(pausedBeforeParentDialog.current);
        pausedBeforeParentDialog.current = null;
      }
    };
    window.addEventListener("message", restart);
    return () => window.removeEventListener("message", restart);
  }, [onReset, onPause, paused]);
  return (
    <main className="original-game" data-embedded={embedded || undefined}>
      <fieldset className="original-controls" disabled={!ready}>
        <legend className="sr-only">{title} controls</legend>
        <header className="original-heading">
          <p className="original-label">DEBRIX ORIGINALS / {number}</p>
          <h1>{title}</h1>
          <p>{subtitle}</p>
        </header>
        <div className="original-scores">
          <div>
            <span>{scoreLabel}</span>
            <strong data-testid="score">{score.toLocaleString()}</strong>
          </div>
          <div>
            <span>{secondaryLabel}</span>
            <strong>{secondaryValue.toLocaleString()}</strong>
          </div>
          <button
            className="original-icon-button"
            onClick={() => pause(!paused)}
            aria-label={paused ? "Resume game" : "Pause game"}
          >
            {paused ? "▶" : "Ⅱ"}
          </button>
        </div>
        <div className="original-scene">
          {children}
          {paused && (
            <div className="original-overlay">
              <h2>Take your time.</h2>
              <p>Your game is paused.</p>
              <button
                className="original-button primary"
                onClick={() => pause(false)}
              >
                Resume game
              </button>
            </div>
          )}
        </div>
        <p className="original-hint">{hint}</p>
        <div className="original-actions">
          {tools}
          <SoundToggle sound={sound} />
          <button
            className="original-button"
            onClick={() => {
              pause(true);
              confirm.current?.showModal();
            }}
          >
            New game
          </button>
        </div>
        <dialog
          ref={confirm}
          className="original-dialog"
          onCancel={() => pause(false)}
        >
          <h2>Start a fresh game?</h2>
          <p>
            Your current run will be replaced. Nothing is saved after you leave.
          </p>
          <div className="original-actions">
            <button
              className="original-button"
              autoFocus
              onClick={() => {
                confirm.current?.close();
                pause(false);
              }}
            >
              Keep playing
            </button>
            <button
              className="original-button primary"
              onClick={() => {
                confirm.current?.close();
                onReset();
                pause(false);
              }}
            >
              Start new game
            </button>
          </div>
        </dialog>
      </fieldset>
    </main>
  );
}
export function DirectionButtons({
  onMove,
  disabled = false,
}: {
  onMove: (direction: "up" | "down" | "left" | "right") => void;
  disabled?: boolean;
}) {
  return (
    <div className="direction-buttons" aria-label="Direction controls">
      {(["left", "up", "down", "right"] as const).map((d, i) => (
        <button
          key={d}
          disabled={disabled}
          className="original-button"
          aria-label={`Move ${d}`}
          data-direction={d}
          onClick={() => onMove(d)}
        >
          {["←", "↑", "↓", "→"][i]}
        </button>
      ))}
    </div>
  );
}
