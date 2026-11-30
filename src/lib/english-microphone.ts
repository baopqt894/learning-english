type WordsEvent = { resultIndex: number; results: ArrayLike<ArrayLike<{ transcript: string }>> };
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
  error: (reason: string) => void;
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
      callbacks.error(reason);
    }
    function background() {
      if (document.hidden && live) release();
    }
    function deadline(ms: number) {
      clearTimeout(timer);
      timer = window.setTimeout(() => fail('timeout'), ms);
    }
    recognition.lang = 'en-US';
    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.maxAlternatives = 3;
    recognition.onstart = () => {
      if (!live || phase !== 'starting') return;
      phase = 'listening';
      callbacks.phase(phase);
      deadline(35000);
    };
    recognition.onresult = event => {
      if (!live) return;
      const alternatives = Array.from(event.results[event.resultIndex] ?? [], item => item.transcript.trim()).filter(Boolean);
      if (!alternatives.length) { fail('no-speech'); return; }
      release();
      callbacks.words(alternatives);
    };
    recognition.onerror = event => fail(event.error);
    recognition.onend = () => fail('end');
    function stop() {
      if (phase === 'starting') { release(); return; }
      if (phase === 'checking') return;
      phase = 'checking';
      callbacks.phase(phase);
      deadline(5000);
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
