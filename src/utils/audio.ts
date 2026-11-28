let audioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!audioCtx) {
        const AudioCtx =
            window.AudioContext ||
            (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (AudioCtx) {
            audioCtx = new AudioCtx();
        }
    }
    if (audioCtx && audioCtx.state === 'suspended') {
        audioCtx.resume().catch(() => {});
    }
    return audioCtx;
}

export function unlockAudio(): void {
    getAudioContext();
}

export type ToneType = 'start' | 'hold' | 'down' | 'rest' | 'done';

const TONE_MAP: Record<ToneType, { freq: number; duration: number; type: OscillatorType }> = {
    start: { freq: 587.33, duration: 0.14, type: 'sine' }, // D5
    hold: { freq: 783.99, duration: 0.12, type: 'sine' },  // G5
    down: { freq: 440.0, duration: 0.14, type: 'sine' },   // A4
    rest: { freq: 329.63, duration: 0.22, type: 'triangle' }, // E4
    done: { freq: 880.0, duration: 0.35, type: 'sine' },   // A5
};

export function playTone(tone: ToneType, enabled: boolean): void {
    if (!enabled) return;
    const ctx = getAudioContext();
    if (!ctx) return;

    const { freq, duration, type } = TONE_MAP[tone];
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, ctx.currentTime);

    gain.gain.setValueAtTime(0.001, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.18, ctx.currentTime + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start();
    osc.stop(ctx.currentTime + duration + 0.02);
}