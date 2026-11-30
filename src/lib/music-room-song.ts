// First verse performed a cappella by Dcoetzee (CC0), trimmed and normalized for the classroom.
export const song = {
  title: 'Twinkle, Twinkle, Little Star',
  audio: '/song-audio/twinkle-first-verse.mp3',
  source: 'https://commons.wikimedia.org/wiki/File:Twinkle_Twinkle_Little_Star_-_sung_with_full_lyrics.ogg',
  questions: [
    {
      prompt: 'Which word comes just before “star”?',
      choices: ['bright', 'little', 'silver'],
      answer: 'little',
    },
    { prompt: 'I wonder what you ___.', answer: 'are' },
    {
      prompt: 'Where does the singer see the star?',
      choices: ['Under the sea', 'On the ground', 'Above the world'],
      answer: 'Above the world',
    },
    {
      prompt: 'What does the singer compare the star to?',
      choices: ['A diamond', 'A lantern', 'A flower'],
      answer: 'A diamond',
    },
  ],
};
export function restoreSongBest(value: unknown) {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0 && value <= song.questions.length
    ? value
    : undefined;
}
export function songScore(answers: string[]) {
  return song.questions.filter((q, i) => answers[i]?.trim().toLowerCase() === q.answer.toLowerCase()).length;
}
