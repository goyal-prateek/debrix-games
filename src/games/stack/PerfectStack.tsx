import { useEffect, useRef, useState } from "react";
import { GameShell, usePause } from "../shared/GameShell";
import { advance, placeBlock, type Block } from "./rules";
export default function PerfectStack() {
  const [blocks, setBlocks] = useState<Block[]>([{ x: 60, width: 200 }]);
  const [started, setStarted] = useState(false);
  const [over, setOver] = useState(false);
  const [feedback, setFeedback] = useState("Find your rhythm.");
  const [paused, setPaused] = usePause();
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
        moving.current.style.left = `${(next.x / 320) * 100}%`;
      frame = requestAnimationFrame(tick);
    }
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [started, paused, over, score, top.width]);
  function drop() {
    if (paused || over) return;
    if (!started) {
      setStarted(true);
      return;
    }
    const result = placeBlock(top, x.current);
    if (result.missed) {
      setOver(true);
      setFeedback("A little off the edge.");
      return;
    }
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
    x.current = 0;
    direction.current = 1;
  }
  return (
    <GameShell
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
        role="img"
        aria-label={`Tower with ${score} blocks stacked`}
        data-testid="stack-scene"
      >
        <div className="stack-horizon" />
        <div className="stack-blocks">
          {blocks.slice(-9).map((block, i, list) => (
            <div
              key={`${blocks.length - list.length + i}`}
              className="stack-block"
              style={{
                left: `${(block.x / 320) * 100}%`,
                width: `${(block.width / 320) * 100}%`,
                bottom: `${i * 24}px`,
                background: `hsl(${15 + i * 3} 55% ${40 + i * 3}%)`,
              }}
            />
          ))}
          {!over && (
            <div
              ref={moving}
              className="stack-block moving-block"
              style={{
                left: `${(x.current / 320) * 100}%`,
                width: `${(top.width / 320) * 100}%`,
                bottom: `${Math.min(blocks.length, 9) * 24 + 20}px`,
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
