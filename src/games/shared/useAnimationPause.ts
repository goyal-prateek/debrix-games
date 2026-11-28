import { useEffect, useRef } from "react";

// Freeze CSS transitions as well as keyframes, without replaying finished effects.
export function useAnimationPause(paused: boolean) {
  const scene = useRef<HTMLDivElement>(null);
  const frozen = useRef<Animation[]>([]);
  useEffect(() => {
    if (paused) {
      frozen.current =
        scene.current
          ?.getAnimations({ subtree: true })
          .filter((animation) => animation.playState === "running") ?? [];
      frozen.current.forEach((animation) => {
        const time = animation.currentTime;
        animation.pause();
        if (time !== null) animation.currentTime = time;
      });
    } else {
      frozen.current.forEach((animation) => {
        if (animation.playState === "paused") animation.play();
      });
      frozen.current = [];
    }
  }, [paused]);
  return scene;
}
