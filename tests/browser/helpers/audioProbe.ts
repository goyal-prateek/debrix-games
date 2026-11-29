import type { Page } from "@playwright/test";
declare global {
  interface Window {
    __gameAudio: { contexts: AudioContext[]; starts: number; peak: number };
  }
}
export async function probe(page: Page) {
  await page.addInitScript(() => {
    const original = window.AudioContext;
    window.__gameAudio = { contexts: [], starts: 0, peak: 0 };
    window.AudioContext = new Proxy(original, {
      construct(Target, args) {
        const context = Reflect.construct(Target, args) as AudioContext;
        window.__gameAudio.contexts.push(context);
        const analyser = context.createAnalyser();
        analyser.fftSize = 256;
        analyser.connect(context.destination);
        const createGain = context.createGain.bind(context);
        context.createGain = () => {
          const gain = createGain(),
            connect = gain.connect.bind(gain);
          gain.connect = ((target: AudioNode, ...args: unknown[]) =>
            target === context.destination
              ? connect(analyser)
              : Reflect.apply(connect, gain, [
                  target,
                  ...args,
                ])) as typeof gain.connect;
          return gain;
        };
        const createOscillator = context.createOscillator.bind(context);
        let until = 0,
          sampling = false;
        const sample = () => {
          const data = new Float32Array(256);
          analyser.getFloatTimeDomainData(data);
          window.__gameAudio.peak = Math.max(
            window.__gameAudio.peak,
            ...data.map(Math.abs),
          );
          if (context.state !== "closed" && performance.now() < until)
            requestAnimationFrame(sample);
          else sampling = false;
        };
        context.createOscillator = () => {
          const oscillator = createOscillator(),
            start = oscillator.start.bind(oscillator);
          oscillator.start = (...args) => {
            window.__gameAudio.starts++;
            until = performance.now() + 600;
            if (!sampling) {
              sampling = true;
              requestAnimationFrame(sample);
            }
            return start(...args);
          };
          return oscillator;
        };
        return context;
      },
    });
    Math.random = () => 0;
  });
}
