// Original, slow D-major ambient miniature: warm chord swells and sparse sine plucks.
const BAR = 3.75; // Four beats at 64 BPM.
const CHORDS = [[50, 57, 61, 66], [45, 52, 59, 64], [47, 54, 57, 62], [43, 50, 57, 62]];
const MELODY = [[69, 66], [64, 61], [66, 62], [64, 69], [73, 69], [68, 64], [66, 69], [64, 62]];
const frequency = (midi: number) => 440 * 2 ** ((midi - 69) / 12);

function note(context: BaseAudioContext, output: AudioNode, midi: number, start: number, duration: number, pad: boolean) {
  const oscillator = context.createOscillator();
  const envelope = context.createGain();
  oscillator.type = pad ? 'triangle' : 'sine';
  oscillator.frequency.value = frequency(midi);
  envelope.gain.setValueAtTime(0, start);
  envelope.gain.linearRampToValueAtTime(pad ? 0.045 : 0.1, start + (pad ? 0.65 : 0.035));
  if (pad) envelope.gain.setValueAtTime(0.045, start + duration - 1.25);
  envelope.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  oscillator.connect(envelope); envelope.connect(output);
  oscillator.start(start); oscillator.stop(start + duration + 0.02);
  oscillator.onended = () => { oscillator.disconnect(); envelope.disconnect(); };
}

export function scheduleBar(context: BaseAudioContext, output: AudioNode, bar: number, start: number) {
  for (const midi of CHORDS[bar % CHORDS.length]) note(context, output, midi, start, BAR + 0.6, true);
  MELODY[bar % MELODY.length].forEach((midi, index) => note(context, output, midi, start + (index ? 2.35 : 0.85), 1.8, false));
}

export function createAmbientMusic(sharedContext?: AudioContext) {
  const context = sharedContext ?? new AudioContext();
  const filter = context.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = 1400;
  const master = context.createGain(); master.gain.value = 0;
  filter.connect(master); master.connect(context.destination);
  let bar = 0; let nextBar = context.currentTime + 0.06;
  let timer: ReturnType<typeof setInterval> | undefined;
  let suspendTimer: ReturnType<typeof setTimeout> | undefined;
  let disposed = false;
  let playing = false;
  function schedule() {
    // Skip missed bars after an OS/browser interruption instead of queuing past voices.
    if (nextBar < context.currentTime - BAR) {
      const skipped = Math.ceil((context.currentTime - nextBar) / BAR);
      bar += skipped; nextBar += skipped * BAR;
    }
    while (nextBar < context.currentTime + 0.8) {
      scheduleBar(context, filter, bar++, nextBar); nextBar += BAR;
    }
  }
  return {
    async play() {
      if (disposed) return;
      playing = true;
      clearTimeout(suspendTimer);
      if (!sharedContext) await context.resume();
      if (!playing || disposed) return;
      master.gain.cancelScheduledValues(context.currentTime);
      master.gain.setTargetAtTime(0.35, context.currentTime, 0.15);
      schedule();
      if (!timer) timer = setInterval(schedule, 250);
    },
    pause(immediate = false) {
      playing = false; clearInterval(timer); timer = undefined;
      if (disposed || context.state === 'closed') return;
      master.gain.cancelScheduledValues(context.currentTime);
      master.gain.setTargetAtTime(0, context.currentTime, 0.012);
      clearTimeout(suspendTimer);
      if (!sharedContext) {
        if (immediate) void context.suspend().catch(() => {});
        else suspendTimer = setTimeout(() => { if (!playing && !disposed) void context.suspend().catch(() => {}); }, 80);
      }
    },
    dispose() {
      disposed = true; playing = false;
      clearInterval(timer); clearTimeout(suspendTimer);
      master.disconnect(); filter.disconnect();
      if (!sharedContext) void context.close().catch(() => {});
    },
  };
}
