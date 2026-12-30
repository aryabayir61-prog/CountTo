/**
 * Key emotional & signature words for Ariana Grande's "petal" editorial lyric stage.
 * Matched against lowercase punctuation-stripped tokens so words like "heartbreak,"
 * or "paradise." illuminate smoothly in velvet crimson.
 */
const PETAL_CRIMSON_WORDS = new Set<string>([
  'petal',
  'petals',
  'pavement',
  'heartbreak',
  'paradise',
  'fucked',
  'fuck',
  'cry',
  'cried',
  'crying',
  'tears',
  'tear',
  'die',
  'dying',
  'dead',
  'never',
  'blame',
  'victim',
  'curse',
  'cursed',
  'bye',
  'goodbye',
  'ovation',
  'record',
  'rotation',
  'bite',
  'bites',
  'save',
  'catastrophe',
  'drowning',
  'drown',
  'blessings',
  'blessing',
  'blood',
  'red',
  'crimson',
  'rose',
  'roses',
  'fire',
  'burn',
  'burning',
  'pain',
  'scar',
  'scars',
  'broken',
  'break',
  'breaks',
  'heart',
  'hearts',
  'love',
  'loved',
  'hate',
  'alone',
  'hurt',
  'hurts',
  'fade',
  'falling',
  'fallen',
  'fall',
  'gone',
  'forever',
  'real',
  'night',
  'nights',
  'lies',
  'lie',
  'mistake',
  'sorry',
  'kill',
  'empty',
  'cold',
  'dark',
  'shadow',
  'rain',
  'artist',
  'stories',
  'story',
  'tired',
  'picture',
  'pictures',
  'ride',
  'conflation',
  'situation',
  'wrong',
  'right',
  'feel',
  'mine',
  'boys',
]);

export function normalizeLyricToken(word: string): string {
  return word
    .toLowerCase()
    .replace(/^[^a-z0-9çğıöşü]+|[^a-z0-9çğıöşü]+$/gi, '')
    .replace(/[’']/g, '');
}

export function isPetalKeyWord(word: string): boolean {
  const token = normalizeLyricToken(word);
  if (!token) return false;
  return PETAL_CRIMSON_WORDS.has(token);
}

export function lineHasPetalKeyWord(text: string): boolean {
  return text.split(/\s+/).some((w) => isPetalKeyWord(w));
}
