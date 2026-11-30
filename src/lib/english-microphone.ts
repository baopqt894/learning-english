type WordsEvent = { results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal?: boolean }> };
type Recognizer = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onstart: (() => void) | null;
  onend: (() => void) | null;
  onresult: ((event: WordsEvent) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
};
type SpeechBrowser = Window & {
  SpeechRecognition?: new () => Recognizer;
  webkitSpeechRecognition?: new () => Recognizer;
};
export type MicPhase = 'idle' | 'starting' | 'listening' | 'checking';
type Callbacks = {
  phase: (value: MicPhase) => void;
  words: (alternatives: string[]) => void;
  error: (reason: string, partial?: string) => void;
  // Repetition exercises may span pauses. Finish early if the whole prompt was recognised.
  complete?: (words: string) => boolean;
  preview?: (words: string) => void;
};

export const micMessages: Record<string, string> = {
  unavailable: 'Microphone recognition is unavailable in this browser. You can type the sentence.',
  'not-allowed': 'Microphone access was denied. Allow it in your browser or type the sentence.',
  'service-not-allowed': 'This browser blocked speech recognition. You can type the sentence.',
  'audio-capture': 'No microphone was available. Connect a mic or type the sentence.',
  'no-speech': 'No speech was detected. Try again or type the sentence.',
  'language-not-supported': 'English speech recognition is unavailable here. You can type the sentence.',
  network: 'The speech service could not connect. Try again or type the sentence.',
  timeout: 'The microphone took too long. Try again or type the sentence.',
  start: 'The microphone could not start. Try again or type the sentence.',
  end: 'No words were recognised. Try again or type the sentence.',
  interrupted: 'The microphone could not finish. Try again or type the sentence.',
};

// Each mounted exercise owns a capture. Late events are tied to the attempt that produced them.
export function createEnglishMicrophone() {
  let current: { cancel(): void; stop(): void } | undefined;
  function start(callbacks: Callbacks) {
    if (current) return;
    const browser = window as SpeechBrowser;
    const Engine = browser.SpeechRecognition ?? browser.webkitSpeechRecognition;
    if (!browser.isSecureContext || !Engine) { callbacks.error('unavailable'); return; }
    let recognition: Recognizer;
    try { recognition = new Engine(); }
    catch { callbacks.error('start'); return; }
    let alternatives: string[] = [];
    let live = true;
    let phase: MicPhase = 'starting';
    let timer: number;
    function release() {
      live = false;
      current = undefined;
      clearTimeout(timer);
      document.removeEventListener('visibilitychange', background);
      recognition.onstart = recognition.onresult = recognition.onerror = recognition.onend = null;
      try { recognition.abort(); } catch { /* Some browsers close the service before notifying us. */ }
      callbacks.phase('idle');
    }
    function fail(reason: string) {
      if (!live) return;
      release();
      callbacks.error(reason, alternatives[0]);
    }
    function background() {
      if (!document.hidden || !live) return;
      if (alternatives.length) fail('interrupted');
      else release();
    }
    function deadline(ms: number) {
      clearTimeout(timer);
      timer = window.setTimeout(() => fail('timeout'), ms);
    }
    recognition.lang = 'en-US';
    recognition.continuous = !!callbacks.complete;
    recognition.interimResults = false;
    recognition.maxAlternatives = 3;
    recognition.onstart = () => {
      if (!live || phase !== 'starting') return;
      phase = 'listening';
      callbacks.phase(phase);
      deadline(35000);
    };
    function finish() {
      if (!live) return;
      if (!alternatives.length) { fail('end'); return; }
      release();
      callbacks.words(alternatives);
    }
    recognition.onresult = event => {
      if (!live) return;
      // The results list is cumulative. resultIndex marks the first change, not the full utterance.
      const segments = Array.from(event.results)
        .filter(segment => segment.isFinal !== false)
        .map(segment => Array.from(segment, item => item.transcript.trim()).filter(Boolean))
        .filter(segment => segment.length);
      if (!segments.length) return;
      const first = segments.map(segment => segment[0]);
      alternatives = [first.join(' ')];
      for (const [i, segment] of segments.entries()) {
        for (const variant of segment.slice(1)) {
          alternatives.push(first.map((word, index) => index === i ? variant : word).join(' '));
        }
      }
      if (!callbacks.complete || alternatives.some(callbacks.complete)) { finish(); return; }
      callbacks.preview?.(alternatives[0]);
    };
    recognition.onerror = event => fail(event.error);
    recognition.onend = finish;
    function stop() {
      if (phase === 'starting') { release(); return; }
      if (phase === 'checking') return;
      phase = 'checking';
      callbacks.phase(phase);
      clearTimeout(timer);
      timer = window.setTimeout(() => alternatives.length ? finish() : fail('timeout'), 5000);
      try { recognition.stop(); } catch { fail('interrupted'); }
    }
    current = { cancel: release, stop };
    document.addEventListener('visibilitychange', background);
    callbacks.phase(phase);
    deadline(35000);
    try { recognition.start(); } catch { fail('start'); }
  }
  return { start, stop: () => current?.stop(), cancel: () => current?.cancel() };
}
