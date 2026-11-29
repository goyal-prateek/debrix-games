import { useGameSound } from "../shared/useGameSound";
import { useEffect, useRef, useState } from "react";
import { GameShell, usePause } from "../shared/GameShell";
import { useAnimationPause } from "../shared/useAnimationPause";
import { advance, placeBlock, type Block } from "./rules";
export default function PerfectStack() {
  const [blocks, setBlocks] = useState<Block[]>([{ x: 60, width: 200 }]);
  const [started, setStarted] = useState(false);
  const [over, setOver] = useState(false);
  const [feedback, setFeedback] = useState("Find your rhythm.");
  const [paused, setPaused] = usePause();
  const sound = useGameSound(paused);
  const scene = useAnimationPause(paused);
  const [offcut, setOffcut] = useState<(Block & { level: number }) | null>(
    null,
  );
  const [visibleLevels, setVisibleLevels] = useState(3);
  useEffect(() => {
    const element = scene.current;
    if (!element) return;
    const resize = new ResizeObserver(() =>
      setVisibleLevels(
        Math.max(3, Math.min(9, Math.floor((element.clientHeight - 108) / 24))),
      ),
    );
    resize.observe(element);
    return () => resize.disconnect();
  }, [scene]);
  const moving = useRef<HTMLDivElement>(null);
  const x = useRef(0);
  const direction = useRef(1);
  const score = blocks.length - 1;
  const top = blocks[blocks.length - 1];
  useEffect(() => {
    if (!started || paused || over) return;
    let frame = 0;
    let previous = performance.now();
    function tick(now: number) {
      const next = advance(
        x.current,
        direction.current,
        80 + Math.min(score * 8, 140),
        (now - previous) / 1000,
        320 - top.width,
      );
      previous = now;
      x.current = next.x;
      direction.current = next.direction;
      if (moving.current)
        moving.current.style.transform = `translateX(${(next.x / top.width) * 100}%)`;
      frame = requestAnimationFrame(tick);
    }
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [started, paused, over, score, top.width]);
  function drop() {
    if (paused || over) return;
    if (!started) {
      sound.play("start");
      setStarted(true);
      return;
    }
    const result = placeBlock(top, x.current);
    if (result.missed) {
      sound.play("end");
      setOver(true);
      setFeedback("A little off the edge.");
      return;
    }
    sound.play(result.perfect ? "merge" : "land");
    setOffcut(
      result.offcut ? { ...result.offcut, level: blocks.length } : null,
    );
    setBlocks([...blocks, { x: result.x, width: result.width }]);
    setFeedback(
      result.perfect
        ? "Perfect landing!"
        : `${Math.round(result.width / 2)}% of your starting width remains.`,
    );
    x.current = score % 2 ? 0 : 320 - result.width;
    direction.current = score % 2 ? 1 : -1;
  }
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.code === "Space" && e.target === document.body) {
        e.preventDefault();
        if (!e.repeat) drop();
      }
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  });
  function reset() {
    setBlocks([{ x: 60, width: 200 }]);
    setStarted(false);
    setOver(false);
    setFeedback("Find your rhythm.");
    setOffcut(null);
    x.current = 0;
    direction.current = 1;
  }
  return (
    <GameShell
      sound={sound}
      title="Perfect Stack"
      number="02"
      subtitle="A little timing. A taller tomorrow."
      score={score}
      secondaryValue={score + 1}
      secondaryLabel="Next level"
      paused={paused}
      onPause={setPaused}
      onReset={reset}
      hint="Tap Drop or press Space when the edges line up."
    >
      <div
        className="stack-scene"
        ref={scene}
        role="img"
        aria-label={`Tower with ${score} blocks stacked`}
        data-testid="stack-scene"
      >
        <div className="stack-horizon" />
        <div
          className="stack-blocks"
          key={blocks.length}
          data-camera={blocks.length > visibleLevels || undefined}
        >
          {blocks.slice(-visibleLevels).map((block, i, list) => (
            <div
              key={`${blocks.length - list.length + i}`}
              className={`stack-block ${score > 0 && i === list.length - 1 ? "stack-landed" : ""}`}
              style={{
                left: `${(block.x / 320) * 100}%`,
                width: `${(block.width / 320) * 100}%`,
                bottom: `${i * 24}px`,
                background: `hsl(${15 + i * 3} 55% ${40 + i * 3}%)`,
              }}
            />
          ))}
          {offcut && (
            <div
              key={`cut-${offcut.level}`}
              className="stack-block stack-offcut"
              aria-hidden="true"
              style={{
                left: `${(offcut.x / 320) * 100}%`,
                width: `${(offcut.width / 320) * 100}%`,
                bottom: `${Math.min(offcut.level, visibleLevels - 1) * 24}px`,
              }}
            />
          )}
          {!over && (
            <div
              ref={moving}
              className="stack-block moving-block"
              style={{
                left: 0,
                transform: `translateX(${(x.current / top.width) * 100}%)`,
                width: `${(top.width / 320) * 100}%`,
                bottom: `${Math.min(blocks.length, visibleLevels) * 24 + 20}px`,
              }}
            />
          )}
        </div>
        <span className="stack-caption" role="status">
          {feedback}
        </span>
      </div>
      <button
        className="original-button primary stack-drop"
        disabled={paused || over}
        onClick={drop}
      >
        {started ? "Drop block" : "Start stacking"}
      </button>
      {over && !paused && (
        <div className="original-overlay">
          <h2>A good little tower.</h2>
          <p>{score} blocks. One more try?</p>
          <button className="original-button primary" onClick={reset}>
            Play again
          </button>
        </div>
      )}
    </GameShell>
  );
}
