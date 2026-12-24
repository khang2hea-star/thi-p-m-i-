/**
 * Gentle Web Audio API music-box synthesizer playing a nostalgic graduation chord melody.
 * Used when no custom audio file URL is configured so the vinyl music button always works offline.
 */

const MELODY_NOTES: Array<{ freq: number; duration: number }> = [
  // Gentle Canon-inspired pastel music box progression
  { freq: 523.25, duration: 0.55 }, // C5
  { freq: 659.25, duration: 0.55 }, // E5
  { freq: 783.99, duration: 0.85 }, // G5
  { freq: 659.25, duration: 0.55 }, // E5
  { freq: 493.88, duration: 0.55 }, // B4
  { freq: 587.33, duration: 0.55 }, // D5
  { freq: 739.99, duration: 0.85 }, // F#5
  { freq: 587.33, duration: 0.55 }, // D5
  { freq: 440.0, duration: 0.55 },  // A4
  { freq: 523.25, duration: 0.55 }, // C5
  { freq: 659.25, duration: 0.85 }, // E5
  { freq: 523.25, duration: 0.55 }, // C5
  { freq: 392.0, duration: 0.55 },  // G4
  { freq: 493.88, duration: 0.55 }, // B4
  { freq: 587.33, duration: 0.85 }, // D5
  { freq: 493.88, duration: 0.55 }, // B4
  { freq: 349.23, duration: 0.55 }, // F4
  { freq: 440.0, duration: 0.55 },  // A4
  { freq: 523.25, duration: 0.85 }, // C5
  { freq: 440.0, duration: 0.55 },  // A4
  { freq: 329.63, duration: 0.55 }, // E4
  { freq: 392.0, duration: 0.55 },  // G4
  { freq: 523.25, duration: 1.0 },  // C5
  { freq: 587.33, duration: 0.55 }, // D5
  { freq: 659.25, duration: 1.1 },  // E5
];

export class MusicBoxPlayer {
  private ctx: AudioContext | null = null;
  private timer: number | null = null;
  private noteIndex = 0;
  private playing = false;

  public start(): void {
    if (this.playing) return;
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    if (!this.ctx) {
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }

    this.playing = true;
    this.scheduleNext();
  }

  public stop(): void {
    this.playing = false;
    if (this.timer !== null) {
      window.clearTimeout(this.timer);
      this.timer = null;
    }
  }

  public isPlaying(): boolean {
    return this.playing;
  }

  private scheduleNext(): void {
    if (!this.playing || !this.ctx) return;
    const note = MELODY_NOTES[this.noteIndex];
    this.playTone(note.freq, note.duration);
    this.noteIndex = (this.noteIndex + 1) % MELODY_NOTES.length;
    this.timer = window.setTimeout(() => this.scheduleNext(), note.duration * 1000);
  }

  private playTone(freq: number, duration: number): void {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const overtone = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    const overtoneGain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);

    overtone.type = 'triangle';
    overtone.frequency.setValueAtTime(freq * 2, now);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(0.06, now + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + duration * 1.4);

    overtoneGain.gain.setValueAtTime(0.001, now);
    overtoneGain.gain.exponentialRampToValueAtTime(0.015, now + 0.02);
    overtoneGain.gain.exponentialRampToValueAtTime(0.0005, now + duration * 0.7);

    osc.connect(gain);
    overtone.connect(overtoneGain);
    overtoneGain.connect(gain);
    gain.connect(this.ctx.destination);

    osc.start(now);
    overtone.start(now);
    osc.stop(now + duration * 1.45);
    overtone.stop(now + duration * 0.8);
  }
}
