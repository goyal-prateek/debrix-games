import { useEffect, useRef, useState } from "react";
import { createGameAudio } from "./audio";
export function useGameSound(paused: boolean) {
  const engine = useRef<ReturnType<typeof createGameAudio> | null>(null);
  engine.current ??= createGameAudio();
  const audio = engine.current;
  const [muted, setMuted] = useState(false);
  useEffect(() => {
    audio.setPaused(paused);
  }, [audio, paused]);
  useEffect(() => {
    const unlock = (event: Event) => {
      if (event.isTrusted && !document.hidden) audio.unlock();
    };
    const hide = () => {
      if (document.hidden) audio.setPaused(true);
    };
    const leave = () => audio.release();
    for (const name of ["pointerdown", "touchstart", "keydown", "click"])
      window.addEventListener(name, unlock, { capture: true, passive: true });
    document.addEventListener("visibilitychange", hide);
    window.addEventListener("pagehide", leave);
    return () => {
      for (const name of ["pointerdown", "touchstart", "keydown", "click"])
        window.removeEventListener(name, unlock, true);
      document.removeEventListener("visibilitychange", hide);
      window.removeEventListener("pagehide", leave);
      audio.release();
    };
  }, [audio]);
  return {
    muted,
    play: audio.play,
    unlock: audio.unlock,
    setPaused: audio.setPaused,
    isMuted: audio.isMuted,
    getContext: audio.getContext,
    toggle() {
      const next = !audio.isMuted();
      audio.setMuted(next);
      setMuted(next);
      return next;
    },
  };
}
export type GameSound = ReturnType<typeof useGameSound>;
