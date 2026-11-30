// Keep the learner's spelling on this tab. A shared room only needs the graded choice.
const KEY = 'campus-race-written-review';

export function createRaceWrittenReview() {
  let current: {round: string; player: string; words: Record<number, string>} | undefined;
  function get(round: string, player: string) {
    if (current?.round === round && current.player === player) return current;
    let words: Record<number, string> = {};
    try {
      const saved = JSON.parse(sessionStorage.getItem(KEY) ?? 'null');
      if (saved?.round === round && saved.player === player && saved.words && typeof saved.words === 'object') {
        words = Object.fromEntries(Object.entries(saved.words).filter(([index, word]) =>
          /^\d+$/.test(index) && typeof word === 'string' && word.length <= 80)) as Record<number,string>;
      }
    } catch { /* Keep the in-memory review when browser storage is unavailable. */ }
    return current = {round, player, words};
  }
  return {
    words: (round: string, player: string) => get(round, player).words,
    remember(round: string, player: string, index: number, text: string) {
      const entry = get(round, player);
      entry.words[index] = text;
      try { sessionStorage.setItem(KEY, JSON.stringify(entry)); } catch { /* In-memory review remains available. */ }
    },
  };
}
