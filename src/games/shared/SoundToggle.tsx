import type { GameSound } from "./useGameSound";
import "./sound.css";
export function SoundToggle({
  sound,
  onToggle,
}: {
  sound: GameSound;
  onToggle?: (muted: boolean) => void;
}) {
  return (
    <button
      type="button"
      className="game-sound-toggle"
      aria-label={sound.muted ? "Unmute sound" : "Mute sound"}
      aria-pressed={sound.muted}
      title={sound.muted ? "Sound off" : "Sound on"}
      onClick={() => {
        const muted = sound.toggle();
        onToggle?.(muted);
      }}
    >
      <svg
        width="22"
        height="22"
        viewBox="0 0 24 24"
        aria-hidden="true"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M11 5L6 9H3V15H6L11 19Z" />
        {sound.muted ? (
          <path d="M16 9L22 15M22 9L16 15" />
        ) : (
          <>
            <path d="M15 8C18 10 18 14 15 16" />
            <path d="M18 5C23 9 23 15 18 19" />
          </>
        )}
      </svg>
    </button>
  );
}
