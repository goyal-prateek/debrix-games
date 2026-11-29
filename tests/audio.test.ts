import { test } from "node:test";
import assert from "node:assert/strict";
import { createGameAudio } from "../src/games/shared/audio.ts";
function fake() {
  const sources: { stopped: boolean; onended: (() => void) | null }[] = [];
  const param = () => ({
    value: 0,
    setValueAtTime() {},
    linearRampToValueAtTime() {},
    exponentialRampToValueAtTime() {},
    cancelScheduledValues() {},
  });
  const context = {
    currentTime: 0,
    state: "suspended",
    destination: {},
    resume() {
      this.state = "running";
      return Promise.resolve();
    },
    suspend() {
      this.state = "suspended";
      return Promise.resolve();
    },
    close() {
      this.state = "closed";
      return Promise.resolve();
    },
    createGain() {
      return { gain: param(), connect() {}, disconnect() {} };
    },
    createOscillator() {
      const source = {
        stopped: false,
        onended: null as (() => void) | null,
        type: "sine",
        frequency: param(),
        connect() {},
        disconnect() {},
        start() {},
        stop(at?: number) {
          if (at === undefined) {
            source.stopped = true;
            source.onended?.();
          }
        },
      };
      sources.push(source);
      return source;
    },
  };
  return { context, sources };
}
test("audio stays lazy, makes bounded short cues, and mute stops voices without replay", () => {
  const f = fake();
  let factories = 0;
  const audio = createGameAudio(() => {
    factories++;
    return f.context as unknown as AudioContext;
  });
  audio.play("merge");
  assert.equal(factories, 0);
  audio.unlock();
  assert.equal(factories, 1);
  audio.play("merge");
  assert.ok(f.sources.length > 0);
  const count = f.sources.length;
  audio.play("merge");
  assert.equal(f.sources.length, count);
  audio.setMuted(true);
  assert.ok(f.sources.every((s) => s.stopped));
  assert.equal(f.context.state, "suspended");
  f.context.currentTime = 1;
  audio.play("collect");
  assert.equal(f.sources.length, count);
  audio.setMuted(false);
  assert.equal(f.sources.length, count);
  audio.play("collect");
  assert.ok(f.sources.length > count);
  audio.dispose();
  assert.equal(f.context.state, "closed");
  audio.unlock();
  assert.equal(factories, 1);
});
test("pause, release and rapid input stop old voices and keep voice count bounded", () => {
  const f = fake();
  const audio = createGameAudio(() => f.context as unknown as AudioContext);
  audio.unlock();
  for (let i = 0; i < 50; i++) {
    f.context.currentTime += 0.1;
    audio.play("success");
  }
  assert.ok(f.sources.filter((s) => !s.stopped).length <= 12);
  audio.setPaused(true);
  assert.ok(f.sources.every((s) => s.stopped));
  const count = f.sources.length;
  audio.play("end");
  assert.equal(f.sources.length, count);
  audio.setPaused(false);
  assert.equal(f.sources.length, count);
  audio.release();
  assert.equal(f.context.state, "closed");
});
test("unavailable audio and rejected resume cannot break gameplay or leave scheduled voices", async () => {
  const missing = createGameAudio(() => {
    throw Error("No audio");
  });
  assert.doesNotThrow(() => {
    missing.unlock();
    missing.play("tap");
    missing.setMuted(true);
    missing.dispose();
  });
  const f = fake();
  f.context.resume = () => Promise.reject(Error("Blocked"));
  const audio = createGameAudio(() => f.context as unknown as AudioContext);
  audio.unlock();
  audio.play("tap");
  await Promise.resolve();
  await Promise.resolve();
  assert.ok(f.sources.every((s) => s.stopped));
  audio.dispose();
});

test("a pending mobile resume cannot wake audio after mute or pause", async () => {
  const f = fake();
  let finish!: () => void;
  f.context.resume = () =>
    new Promise<void>((resolve) => {
      finish = () => {
        f.context.state = "running";
        resolve();
      };
    });
  const audio = createGameAudio(() => f.context as unknown as AudioContext);
  audio.unlock();
  audio.setMuted(true);
  finish();
  await Promise.resolve();
  await Promise.resolve();
  assert.equal(f.context.state, "suspended");
  audio.dispose();
});
