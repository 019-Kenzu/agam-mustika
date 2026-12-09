// Browsers only allow audio after the user has interacted with the page, and a
// context created outside a gesture starts suspended. Keep one shared context,
// resume it on the first click/tap/key press, and let the UI show whether
// sound is currently enabled.
import { useSyncExternalStore } from 'react';

let ctx = null;
let lastPlay = 0;
const listeners = new Set();
const notify = () => listeners.forEach((fn) => fn());

function getContext() {
  const AudioCtx = typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext);
  if (!AudioCtx) return null;
  if (!ctx) {
    ctx = new AudioCtx();
    ctx.onstatechange = notify;
  }
  return ctx;
}

function unlock() {
  const audio = getContext();
  if (audio && audio.state !== 'running') audio.resume().then(notify).catch(() => {});
  notify();
}

if (typeof window !== 'undefined') {
  ['pointerdown', 'keydown', 'touchstart', 'click'].forEach((event) =>
    window.addEventListener(event, unlock, { passive: true })
  );
}

function tones(audio) {
  const tone = (freq, start, duration) => {
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, start);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(0.6, start + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
    osc.connect(gain);
    gain.connect(audio.destination);
    osc.start(start);
    osc.stop(start + duration);
  };
  const now = audio.currentTime;
  tone(880, now, 0.25);
  tone(1174.66, now + 0.2, 0.25);
  tone(1568, now + 0.4, 0.4);
}

export function playNotificationSound() {
  try {
    const audio = getContext();
    if (!audio) return;
    const t = Date.now();
    if (t - lastPlay < 500) return; // one beep per burst of events
    lastPlay = t;
    if (audio.state === 'running') tones(audio);
    else audio.resume().then(() => tones(audio)).catch(() => {});
  } catch {
    // Audio not available; the visual update still happens.
  }
}

// Called from a click: unlocks audio and plays a test beep.
export function enableSound() {
  const audio = getContext();
  if (!audio) return;
  audio.resume().then(() => { notify(); lastPlay = 0; playNotificationSound(); }).catch(() => {});
}

function subscribe(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function useSoundReady() {
  return useSyncExternalStore(subscribe, () => ctx?.state === 'running', () => true);
}
