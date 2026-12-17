const ARCADE_STORAGE_KEY = 'countto_arcade_scores';

export interface ArcadeHighScores {
  precisionBest: number;
  precisionBestDiffMs: number | null;
  noteHuntBest: number;
  blindClockBest: number;
  pulseBest: number;
  memoryBest: number;
}

export function loadArcadeHighScores(): ArcadeHighScores {
  try {
    const raw = localStorage.getItem(ARCADE_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        precisionBest: Number(parsed?.precisionBest) || 0,
        precisionBestDiffMs:
          typeof parsed?.precisionBestDiffMs === 'number' ? parsed.precisionBestDiffMs : null,
        noteHuntBest: Number(parsed?.noteHuntBest) || 0,
        blindClockBest: Number(parsed?.blindClockBest) || 0,
        pulseBest: Number(parsed?.pulseBest) || 0,
        memoryBest: Number(parsed?.memoryBest) || 0,
      };
    }
  } catch {
    // Ignore storage issues
  }
  return {
    precisionBest: 0,
    precisionBestDiffMs: null,
    noteHuntBest: 0,
    blindClockBest: 0,
    pulseBest: 0,
    memoryBest: 0,
  };
}

export function saveArcadeHighScores(scores: ArcadeHighScores) {
  try {
    localStorage.setItem(ARCADE_STORAGE_KEY, JSON.stringify(scores));
  } catch {
    // Ignore storage errors
  }
}
