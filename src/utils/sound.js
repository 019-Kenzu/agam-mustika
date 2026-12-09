// Browsers only allow audio after the user has interacted with the page, and a
// context created outside a gesture starts suspended. Keep one shared context
// and resume it on the first click/tap/key press so later alerts can play.
let ctx = null;

function getContext() {
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return null;
  if (!ctx) ctx = new AudioCtx();
  return ctx;
}

function unlock() {
  const audio = getContext();
  if (audio && audio.state === 'suspended') audio.resume().catch(() => {});
}

if (typeof window !== 'undefined') {
  ['pointerdown', 'keydown', 'touchstart'].forEach((event) =>
    window.addEventListener(event, unlock, { passive: true })
  );
}

export function playNotificationSound() {
  try {
    const audio = getContext();
    if (!audio) return;

    const play = () => {
      const playTone = (freq, startTime, duration) => {
        const osc = audio.createOscillator();
        const gain = audio.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, startTime);
        gain.gain.setValueAtTime(0.15, startTime);
        gain.gain.exponentialRampToValueAtTime(0.001, startTime + duration);
        osc.connect(gain);
        gain.connect(audio.destination);
        osc.start(startTime);
        osc.stop(startTime + duration);
      };

      const now = audio.currentTime;
      playTone(880, now, 0.15);
      playTone(1174.66, now + 0.12, 0.25);
    };

    if (audio.state === 'running') {
      play();
    } else {
      // Still locked until the user has interacted with the page; try anyway.
      audio.resume().then(play).catch(() => {});
    }
  } catch {
    // Audio is not available; the visual update still happens.
  }
}
