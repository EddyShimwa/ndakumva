// Changes pitch while someone speaks, before anything is recorded. Two overlapping readers move
// through a short buffer at a different speed. The amount drifts, so it is harder to undo.
class Disguise extends AudioWorkletProcessor {
  constructor(options) {
    super();
    const [a, b, c] = options.processorOptions.seed; // chosen fresh for each recording
    this.n = Math.round(sampleRate * 0.06); this.buf = new Float32Array(this.n * 2); this.w = 0; this.p = 0;
    this.base = a < 0.5 ? 0.76 + b * 0.06 : 1.28 + b * 0.1; this.t = c * 100;
  }
  read(d) {
    const L = this.buf.length; let x = this.w - 1 - d; while (x < 0) x += L;
    const i = Math.floor(x), f = x - i; return this.buf[i % L] * (1 - f) + this.buf[(i + 1) % L] * f;
  }
  process(inputs, outputs) {
    const a = inputs[0][0], o = outputs[0][0];
    if (!a) return true;
    for (let i = 0; i < a.length; i++) {
      this.buf[this.w] = a[i]; this.w = (this.w + 1) % this.buf.length;
      this.t += 1 / sampleRate;
      const r = this.base * (1 + 0.025 * Math.sin(this.t * 1.7) + 0.015 * Math.sin(this.t * 4.1));
      this.p += (1 - r) / this.n; this.p -= Math.floor(this.p);
      const q = (this.p + 0.5) % 1;
      o[i] = this.read(this.p * this.n) * Math.sin(Math.PI * this.p) + this.read(q * this.n) * Math.sin(Math.PI * q);
    }
    return true;
  }
}
registerProcessor('disguise', Disguise);
