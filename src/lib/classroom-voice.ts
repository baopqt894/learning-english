import clips from './narration-clips.json';
import { englishLine, type StudentSettings } from './student-support';

const recordings: Readonly<Record<string, string>> = clips;
let playing: HTMLAudioElement | undefined;
let generation = 0;

export function stopClassroomVoice() {
  generation++;
  if (playing) {
    playing.onplaying = null;
    playing.onended = null;
    playing.onerror = null;
    playing.pause();
    playing = undefined;
  }
  window.speechSynthesis?.cancel();
}

type Events = { start?: () => void; end?: () => void; error?: () => void };

export function speakEnglish(text: string, settings: StudentSettings, events: Events = {}) {
  stopClassroomVoice();
  const active = generation;
  const clean = text.replace(/_{2,}/g, 'blank').replace(/\s+/g, ' ').trim();
  const parts: string[] = [];
  if (!settings.voice) {
    if (recordings[clean]) parts.push(recordings[clean]);
    else {
      // A story turn can join two separately recorded lines.
      for (let i = clean.indexOf(' '); i >= 0; i = clean.indexOf(' ', i + 1)) {
        const first = recordings[clean.slice(0, i)],
          next = recordings[clean.slice(i + 1)];
        if (first && next) {
          parts.push(first, next);
          break;
        }
      }
    }
  }
  function deviceVoice() {
    if (active !== generation) return;
    if (!window.speechSynthesis) {
      events.error?.();
      return;
    }
    const line = englishLine(clean, settings.pace, settings.voice);
    line.onstart = () => {
      if (active === generation) events.start?.();
    };
    line.onend = () => {
      if (active === generation) events.end?.();
    };
    line.onerror = (e) => {
      if (active === generation && e.error !== 'interrupted' && e.error !== 'canceled') events.error?.();
    };
    window.speechSynthesis.speak(line);
  }
  if (!parts.length) {
    deviceVoice();
    return;
  }
  function play(index: number) {
    if (active !== generation) return;
    const clip = new Audio(parts[index]);
    playing = clip;
    clip.playbackRate = settings.pace === 'slow' ? 0.83 : 1;
    clip.onplaying = () => {
      if (active === generation && index === 0) events.start?.();
    };
    clip.onended = () => {
      if (active !== generation) return;
      playing = undefined;
      if (index + 1 < parts.length) play(index + 1);
      else events.end?.();
    };
    const fallback = () => {
      if (active !== generation || playing !== clip) return;
      playing = undefined;
      deviceVoice();
    };
    clip.onerror = fallback;
    void clip.play().catch(fallback);
  }
  play(0);
}
