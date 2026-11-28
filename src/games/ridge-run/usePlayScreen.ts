import { useEffect, useRef, useState } from 'react';

export function usePlayScreen(pause: () => void) {
  const container = useRef<HTMLElement>(null);
  const pauseRef = useRef(pause);
  pauseRef.current = pause;
  const [expanded, setExpanded] = useState(false);
  const nativeFullscreen = useRef(false);
  const pending = useRef(false);

  useEffect(() => {
    const orientation = matchMedia('(orientation: portrait)');
    const rotate = () => pauseRef.current();
    const fullscreen = () => {
      if (document.fullscreenElement === container.current) nativeFullscreen.current = true;
      else if (nativeFullscreen.current) {
        nativeFullscreen.current = false;
        pauseRef.current(); setExpanded(false);
      }
    };
    orientation.addEventListener('change', rotate);
    document.addEventListener('fullscreenchange', fullscreen);
    return () => {
      orientation.removeEventListener('change', rotate);
      document.removeEventListener('fullscreenchange', fullscreen);
    };
  }, []);

  useEffect(() => {
    if (!expanded) return;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const escape = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !document.fullscreenElement && !container.current?.querySelector('dialog[open]')) {
        pauseRef.current(); setExpanded(false);
      }
    };
    window.addEventListener('keydown', escape);
    return () => {
      document.body.style.overflow = overflow;
      window.removeEventListener('keydown', escape);
    };
  }, [expanded]);

  async function toggle() {
    if (pending.current) return;
    pending.current = true;
    try {
      pauseRef.current();
      if (expanded) {
        if (document.fullscreenElement === container.current) {
          try { await document.exitFullscreen(); } catch { return; }
        }
        setExpanded(false);
      } else {
        setExpanded(true);
        // Keep the same expanded layout when the browser cannot enter native fullscreen.
        try { await container.current?.requestFullscreen?.(); } catch { /* Browser-window play stays available. */ }
      }
    } finally { pending.current = false; }
  }
  return { container, expanded, toggle };
}
