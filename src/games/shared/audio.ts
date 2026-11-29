type Tone = readonly [
  frequency: number,
  endFrequency: number,
  duration: number,
  delay?: number,
];
const cues = {
  tap: [[320, 280, 0.045]],
  move: [[180, 230, 0.055]],
  merge: [
    [360, 540, 0.11],
    [720, 720, 0.09, 0.04],
  ],
  collect: [[520, 780, 0.12]],
  clear: [
    [440, 660, 0.13],
    [880, 880, 0.12, 0.045],
  ],
  success: [
    [523, 523, 0.12],
    [659, 659, 0.12, 0.07],
    [784, 784, 0.16, 0.14],
  ],
  miss: [[180, 120, 0.12]],
  end: [
    [260, 180, 0.18],
    [160, 110, 0.2, 0.12],
  ],
  start: [[330, 495, 0.12]],
  launch: [[220, 440, 0.1]],
  land: [[150, 90, 0.09]],
  warning: [[280, 240, 0.07]],
} satisfies Record<string, readonly Tone[]>;
export type SoundCue = keyof typeof cues;
export function createGameAudio(
  factory: () => AudioContext = () => new AudioContext(),
) {
  let context: AudioContext | null = null,
    output: GainNode | null = null,
    muted = false,
    paused = false,
    disposed = false;
  let resuming: Promise<void> | null = null;
  const voices = new Map<OscillatorNode, GainNode>(),
    lastCue = new Map<SoundCue, number>();
  function stopVoices() {
    for (const [oscillator, envelope] of voices) {
      oscillator.onended = null;
      try {
        oscillator.stop();
      } catch {}
      oscillator.disconnect();
      envelope.disconnect();
    }
    voices.clear();
    lastCue.clear();
  }
  function resume() {
    if (
      !context ||
      context.state === "closed" ||
      context.state === "running" ||
      muted ||
      paused ||
      resuming
    )
      return;
    const current = context;
    try {
      resuming = current.resume().then(
        () => {
          resuming = null;
          if (context === current) {
            if (muted || paused) void current.suspend().catch(() => {});
            else if (current.state === "suspended") resume();
          }
        },
        () => {
          resuming = null;
          if (context === current) stopVoices();
        },
      );
    } catch {
      stopVoices();
    }
  }
  function gate() {
    if (!context || !output || context.state === "closed") return;
    output.gain.cancelScheduledValues(context.currentTime);
    output.gain.setValueAtTime(muted || paused ? 0 : 0.22, context.currentTime);
    if (muted || paused) {
      stopVoices();
      void context.suspend().catch(() => {});
    } else resume();
  }
  return {
    unlock() {
      if (disposed) return;
      try {
        if (!context) {
          context = factory();
          output = context.createGain();
          output.gain.value = muted || paused ? 0 : 0.22;
          output.connect(context.destination);
        }
        resume();
      } catch {
        const failed = context;
        context = null;
        output = null;
        if (failed && failed.state !== "closed")
          void failed.close().catch(() => {});
      }
    },
    play(cue: SoundCue) {
      if (
        disposed ||
        muted ||
        paused ||
        !context ||
        !output ||
        (context.state !== "running" &&
          !(resuming && context.state === "suspended"))
      )
        return;
      const now = context.currentTime;
      if (now - (lastCue.get(cue) ?? -Infinity) < 0.06) return;
      lastCue.set(cue, now);
      try {
        for (const [frequency, endFrequency, duration, delay = 0] of cues[
          cue
        ]) {
          if (voices.size >= 12) break;
          const oscillator = context.createOscillator(),
            envelope = context.createGain(),
            start = now + delay + 0.005;
          oscillator.type = "sine";
          oscillator.frequency.setValueAtTime(frequency, start);
          oscillator.frequency.exponentialRampToValueAtTime(
            endFrequency,
            start + duration,
          );
          envelope.gain.setValueAtTime(0, start);
          envelope.gain.linearRampToValueAtTime(
            cue === "warning" ? 0.06 : 0.12,
            start + 0.006,
          );
          envelope.gain.exponentialRampToValueAtTime(0.0001, start + duration);
          oscillator.connect(envelope);
          envelope.connect(output);
          voices.set(oscillator, envelope);
          oscillator.onended = () => {
            voices.delete(oscillator);
            oscillator.disconnect();
            envelope.disconnect();
          };
          oscillator.start(start);
          oscillator.stop(start + duration + 0.01);
        }
      } catch {
        stopVoices();
      }
    },
    setMuted(value: boolean) {
      muted = value;
      gate();
    },
    isMuted: () => muted,
    getContext: () => context,
    setPaused(value: boolean) {
      paused = value;
      gate();
    },
    release() {
      stopVoices();
      output?.disconnect();
      output = null;
      const old = context;
      context = null;
      resuming = null;
      if (old && old.state !== "closed") void old.close().catch(() => {});
    },
    dispose() {
      disposed = true;
      this.release();
    },
  };
}
