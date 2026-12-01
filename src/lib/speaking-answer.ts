const wordVariants: Record<string, string> = {
  programme: 'program', organisers: 'organizers', organiser: 'organizer',
  centimetre: 'centimeter', centimetres: 'centimeters', millimetre: 'millimeter', millimetres: 'millimeters',
  centre: 'center', defence: 'defense', practised: 'practiced', practise: 'practice',
};
const contractions: Record<string, string> = {
  "it's": 'it is', "i'm": 'i am', "i'll": 'i will',
  "don't": 'do not', "doesn't": 'does not', "didn't": 'did not',
  "can't": 'can not', cannot: 'can not', "won't": 'will not',
  "hasn't": 'has not', "haven't": 'have not', "hadn't": 'had not',
  "isn't": 'is not', "aren't": 'are not', "wasn't": 'was not', "weren't": 'were not',
  "you'll": 'you will', "we'll": 'we will', "they'll": 'they will',
  "you've": 'you have', "we've": 'we have', "they've": 'they have',
  "you're": 'you are', "we're": 'we are', "they're": 'they are',
};

// Keep word counts comparable when the recogniser writes a small number as digits.
const smallNumbers = 'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(' ');
const tens = 'zero ten twenty thirty forty fifty sixty seventy eighty ninety'.split(' ');
function numberWords(digits: string) {
  if (!/^(0|[1-9][0-9]?)$/.test(digits)) return digits;
  const value = Number(digits);
  if (value < 20) return smallNumbers[value];
  return tens[Math.floor(value / 10)] + (value % 10 ? ' ' + smallNumbers[value % 10] : '');
}

export function spokenWords(text: string) {
  const normalized = text.normalize('NFKC').toLowerCase().replace(/[‘’]/g, "'")
    .replace(/(^|\s)[−-](?=\d)/g, '$1minus ')
    .replace(/\b(\d+(?:\.\d+)?)\s*(cm|mm)\b/g, (_, amount: string, unit: string) =>
      amount + ' ' + (unit === 'cm' ? 'centimeter' : 'millimeter') + (amount === '1' ? '' : 's'))
    .replace(/(\d)\.(\d+)/g, (_, end: string, fraction: string) => end + ' point ' + [...fraction].map(numberWords).join(' '))
    .replace(/\btouch[\s-]+line\b/g, 'touchline')
    .replace(/\bnotice[\s-]+board\b/g, 'noticeboard');
  return (normalized.match(/[a-z0-9]+(?:'[a-z]+)*/g) ?? [])
    .map(word => Object.hasOwn(contractions, word) ? contractions[word] : Object.hasOwn(wordVariants, word) ? wordVariants[word] : numberWords(word))
    .join(' ');
}

export function matchesSpokenAnswer(expected: string, submitted: string): boolean {
  const target = spokenWords(expected);
  return !!target && target === spokenWords(submitted);
}
