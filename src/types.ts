export interface Team {
  id: number;
  score: number;
}

export interface QuizState {
  numQuestions: number;
  numTeams: number;
  status: 'setup' | 'idle' | 'question' | 'result' | 'leaderboard' | 'ended';
  currentQuestion: number;
  teams: Team[];
  /** Teams that have already answered wrong this question — cannot answer again */
  answeredWrongTeams: number[];
  lastResult: { teamId: number; isCorrect: boolean; pointsDelta: number; skipped?: boolean } | null;
}
