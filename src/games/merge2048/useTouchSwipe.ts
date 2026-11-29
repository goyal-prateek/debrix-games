import { useEffect, useLayoutEffect, useRef, type RefObject } from "react";
import type { Direction } from "./rules";

export function swipeDirection(dx: number, dy: number): Direction | null {
  if (Math.max(Math.abs(dx), Math.abs(dy)) < 20) return null;
  return Math.abs(dx) > Math.abs(dy)
    ? dx > 0
      ? "right"
      : "left"
    : dy > 0
      ? "down"
      : "up";
}

// Board-local non-passive listeners also support browsers that cancel pointer events.
export function useTouchSwipe(
  board: RefObject<HTMLDivElement | null>,
  ready: boolean,
  disabled: boolean,
  onSwipe: (direction: Direction) => void,
) {
  const latest = useRef(onSwipe);
  const nativeTouchSeen = useRef(false);
  useLayoutEffect(() => {
    latest.current = onSwipe;
  });
  useEffect(() => {
    const element = board.current;
    if (!element || !ready || disabled) return;
    let start: {
      id: number;
      x: number;
      y: number;
      lastX: number;
      lastY: number;
    } | null = null;
    const cancel = () => {
      start = null;
    };
    const begin = (event: TouchEvent) => {
      nativeTouchSeen.current = true;
      if (event.touches.length !== 1) {
        cancel();
        return;
      }
      const touch = event.touches[0];
      start = {
        id: touch.identifier,
        x: touch.clientX,
        y: touch.clientY,
        lastX: touch.clientX,
        lastY: touch.clientY,
      };
      if (event.cancelable) event.preventDefault();
    };
    const track = (event: TouchEvent) => {
      if (!start) return;
      if (event.touches.length !== 1) {
        cancel();
        return;
      }
      const touch = Array.from(event.touches).find(
        (touch) => touch.identifier === start!.id,
      );
      if (!touch) {
        cancel();
        return;
      }
      start.lastX = touch.clientX;
      start.lastY = touch.clientY;
      if (event.cancelable) event.preventDefault();
    };
    const end = (event: TouchEvent) => {
      const gesture = start;
      cancel();
      if (!gesture || event.touches.length !== 0) return;
      const touch = Array.from(event.changedTouches).find(
        (touch) => touch.identifier === gesture.id,
      );
      const direction = swipeDirection(
        (touch?.clientX ?? gesture.lastX) - gesture.x,
        (touch?.clientY ?? gesture.lastY) - gesture.y,
      );
      if (event.cancelable) event.preventDefault();
      if (direction) latest.current(direction);
    };
    element.addEventListener("touchstart", begin, { passive: false });
    element.addEventListener("touchmove", track, { passive: false });
    element.addEventListener("touchend", end, { passive: false });
    element.addEventListener("touchcancel", cancel);
    return () => {
      element.removeEventListener("touchstart", begin);
      element.removeEventListener("touchmove", track);
      element.removeEventListener("touchend", end);
      element.removeEventListener("touchcancel", cancel);
    };
  }, [board, ready, disabled]);
  return nativeTouchSeen;
}
