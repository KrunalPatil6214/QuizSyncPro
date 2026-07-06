import { useState } from 'react';
import { QuizState } from '../types';
import { socket } from '../socket';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from './ui/card';
import { Edit, Save, Undo2, SkipForward, Ban } from 'lucide-react';

export function AdminView({ state }: { state: QuizState }) {
  const [numQuestions, setNumQuestions] = useState(10);
  const [numTeams, setNumTeams] = useState(4);
  const [selectedTeam, setSelectedTeam] = useState<number | null>(null);

  // Score editing
  const [editingTeam, setEditingTeam] = useState<number | null>(null);
  const [editScoreValue, setEditScoreValue] = useState<number>(0);

  const handleSetup = () => socket.emit('setupQuiz', { numQuestions, numTeams });
  const handleStart = () => socket.emit('startQuiz');
  const handleNextQuestion = () => socket.emit('nextQuestion');
  const handleShowLeaderboard = () => socket.emit('showLeaderboard');
  const handleResume = () => socket.emit('resumeQuiz');
  const handleUndo = () => socket.emit('undo');
  const handleEnd = () => socket.emit('endQuiz');
  const handleSkip = () => {
    setSelectedTeam(null);
    socket.emit('skipQuestion');
  };

  const handleClear = () => {
    if (confirm('Are you sure you want to delete all quiz data and start fresh?')) {
      socket.emit('clearAllData');
    }
  };

  const handleAnswer = (correct: boolean) => {
    if (selectedTeam !== null) {
      socket.emit('answerQuestion', { teamId: selectedTeam, isCorrect: correct });
      setSelectedTeam(null);
    }
  };

  const saveEditedScore = (teamId: number) => {
    socket.emit('editScore', { teamId, score: editScoreValue });
    setEditingTeam(null);
  };

  // ── Setup screen ────────────────────────────────────────────────────────────
  if (state.status === 'setup') {
    return (
      <div className="min-h-screen bg-[#0F0A1F] text-slate-100 font-sans flex items-center justify-center p-4">
        <Card className="w-full max-w-md bg-[#161030] border-purple-500/20 text-slate-100 shadow-[0_0_30px_rgba(147,51,234,0.1)]">
          <CardHeader className="border-b border-purple-500/10">
            <CardTitle className="text-2xl flex items-center gap-2 font-bold tracking-tight">
              <div className="w-8 h-8 bg-purple-600 rounded-lg flex items-center justify-center">
                <span className="font-bold text-white text-sm">Q</span>
              </div>
              QUIZ<span className="text-purple-400">SYNC</span> PRO
            </CardTitle>
            <CardDescription className="text-slate-400 uppercase tracking-widest text-xs font-bold mt-2">Initialize Session</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6 pt-6">
            <div className="space-y-2">
              <Label className="text-xs font-bold text-slate-400 uppercase tracking-widest">Number of Questions</Label>
              <Input type="number" min={1} value={numQuestions} onChange={e => setNumQuestions(Number(e.target.value))} className="bg-slate-900 border-slate-700 text-white h-12 text-lg" />
            </div>
            <div className="space-y-2">
              <Label className="text-xs font-bold text-slate-400 uppercase tracking-widest">Number of Teams</Label>
              <Input type="number" min={1} value={numTeams} onChange={e => setNumTeams(Number(e.target.value))} className="bg-slate-900 border-slate-700 text-white h-12 text-lg" />
            </div>
          </CardContent>
          <CardFooter>
            <Button onClick={handleSetup} className="w-full h-14 bg-purple-600 hover:bg-purple-700 text-white font-black text-lg rounded-xl uppercase tracking-widest transition-all">Initialize Quiz</Button>
          </CardFooter>
        </Card>
      </div>
    );
  }

  // ── Main admin UI ────────────────────────────────────────────────────────────
  const answeredWrong = state.answeredWrongTeams ?? [];
  const allAnsweredWrong = state.teams.length > 0 && state.teams.every(t => answeredWrong.includes(t.id));

  return (
    <div className="min-h-screen bg-[#0F0A1F] text-slate-100 font-sans flex flex-col overflow-hidden">

      {/* Top Nav */}
      <nav className="h-16 border-b border-purple-500/20 bg-[#161030] flex items-center justify-between px-8 shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 bg-purple-600 rounded-lg flex items-center justify-center">
            <span className="font-bold text-white">Q</span>
          </div>
          <h1 className="text-xl font-bold tracking-tight text-white">QUIZ<span className="text-purple-400">SYNC</span> PRO</h1>
        </div>
        <div className="flex items-center gap-6">
          <div className="flex items-center gap-2 px-3 py-1 bg-green-500/10 rounded-full border border-green-500/20">
            <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
            <span className="text-xs font-mono text-green-400 uppercase tracking-widest">Live Sync Active</span>
          </div>
          <div className="flex gap-2">
            <Button onClick={handleClear} variant="ghost" className="px-4 py-1.5 bg-red-600/20 border border-red-500/40 rounded-md text-xs font-semibold hover:bg-red-600/30 text-red-100 transition-all h-auto">RESET ALL</Button>
            <Button onClick={handleEnd} variant="ghost" className="px-4 py-1.5 bg-purple-600/20 border border-purple-500/40 rounded-md text-xs font-semibold hover:bg-purple-600/30 text-purple-100 transition-all h-auto">END SESSION</Button>
          </div>
        </div>
      </nav>

      <main className="flex-1 flex overflow-hidden flex-col md:flex-row">

        {/* ── Left: Admin Controller ── */}
        <section className="w-full md:w-3/5 border-r border-purple-500/20 flex flex-col">
          <div className="p-6 bg-[#161030]/50 border-b border-purple-500/10 flex justify-between items-end shrink-0">
            <div>
              <p className="text-xs text-purple-400 font-bold uppercase tracking-[0.2em] mb-1">Current Phase: {state.status}</p>
              {state.status === 'question' || state.status === 'result' ? (
                <h2 className="text-4xl font-black text-white italic uppercase">
                  QUESTION {String(state.currentQuestion).padStart(2, '0')} <span className="text-lg font-normal text-slate-400 not-italic ml-2">/ {state.numQuestions}</span>
                </h2>
              ) : (
                <h2 className="text-4xl font-black text-white italic uppercase">{state.status}</h2>
              )}
            </div>
            <Button onClick={handleUndo} variant="outline" className="flex items-center gap-2 px-4 py-2 bg-slate-800 border-slate-700 rounded-lg text-sm font-medium hover:bg-slate-700 text-white transition-all h-auto">
              <Undo2 className="w-4 h-4" /> UNDO LAST ACTION
            </Button>
          </div>

          <div className="flex-1 p-6 flex flex-col gap-6 overflow-y-auto custom-scrollbar">

            {/* Idle */}
            {state.status === 'idle' && (
              <div className="flex-1 flex items-center justify-center">
                <Button onClick={handleStart} className="w-full max-w-sm py-8 bg-emerald-600 hover:bg-emerald-700 text-white font-black text-2xl rounded-2xl uppercase tracking-widest shadow-lg shadow-emerald-900/20 border-b-8 border-emerald-800 transition-all active:scale-95">
                  Start Quiz
                </Button>
              </div>
            )}

            {/* Question — team selection + answer buttons + skip */}
            {state.status === 'question' && (
              <>
                {/* Wrong-answer banner */}
                {answeredWrong.length > 0 && (
                  <div className="flex items-center gap-3 p-3 bg-rose-900/20 border border-rose-500/30 rounded-xl">
                    <Ban className="w-4 h-4 text-rose-400 shrink-0" />
                    <p className="text-xs text-rose-300 font-bold uppercase tracking-widest">
                      Team{answeredWrong.length > 1 ? 's' : ''} {answeredWrong.map(id => id).join(', ')} answered wrong — locked out
                    </p>
                  </div>
                )}

                {/* All-teams-wrong notice */}
                {allAnsweredWrong && (
                  <div className="p-3 bg-amber-900/20 border border-amber-500/30 rounded-xl text-xs text-amber-300 font-bold uppercase tracking-widest text-center">
                    All teams have answered wrong — skip the question below
                  </div>
                )}

                {/* Team Selection Grid */}
                <div>
                  <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-4">Select Active Team</h3>
                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                    {state.teams.map(team => {
                      const isLocked = answeredWrong.includes(team.id);
                      return (
                        <button
                          key={team.id}
                          onClick={() => !isLocked && setSelectedTeam(team.id)}
                          disabled={isLocked}
                          className={`p-4 border rounded-xl flex flex-col items-center gap-2 transition-all ${
                            isLocked
                              ? 'bg-slate-900/40 border-rose-500/20 opacity-40 cursor-not-allowed'
                              : selectedTeam === team.id
                                ? 'bg-purple-600/20 border-purple-500 shadow-[0_0_20px_rgba(147,51,234,0.15)]'
                                : 'bg-slate-800/40 border-slate-700 hover:border-purple-500/50'
                          }`}
                        >
                          <span className={`text-2xl font-bold ${isLocked ? 'text-slate-600' : selectedTeam === team.id ? 'text-white' : 'text-slate-400'}`}>
                            {String(team.id).padStart(2, '0')}
                          </span>
                          {isLocked && <span className="text-[9px] text-rose-400 font-bold uppercase tracking-widest">Wrong</span>}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* +4 / -2 Scoring Buttons */}
                <div className="flex gap-4 h-24">
                  <button
                    onClick={() => handleAnswer(true)}
                    disabled={selectedTeam === null}
                    className={`flex-1 rounded-2xl flex items-center justify-center gap-3 transition-all shadow-lg border-b-4 ${
                      selectedTeam === null
                        ? 'bg-slate-800 border-slate-900 opacity-50 cursor-not-allowed'
                        : 'bg-emerald-600 hover:scale-[1.02] active:scale-95 shadow-emerald-900/20 border-emerald-800'
                    }`}
                  >
                    <span className="text-4xl font-black text-white">+4</span>
                    <span className={`text-sm font-bold uppercase tracking-widest ${selectedTeam === null ? 'text-slate-400' : 'text-emerald-100'}`}>Correct</span>
                  </button>
                  <button
                    onClick={() => handleAnswer(false)}
                    disabled={selectedTeam === null}
                    className={`flex-1 rounded-2xl flex items-center justify-center gap-3 transition-all shadow-lg border-b-4 ${
                      selectedTeam === null
                        ? 'bg-slate-800 border-slate-900 opacity-50 cursor-not-allowed'
                        : 'bg-rose-600 hover:scale-[1.02] active:scale-95 shadow-rose-900/20 border-rose-800'
                    }`}
                  >
                    <span className="text-4xl font-black text-white">-2</span>
                    <span className={`text-sm font-bold uppercase tracking-widest ${selectedTeam === null ? 'text-slate-400' : 'text-rose-100'}`}>Wrong</span>
                  </button>
                </div>

                {/* Skip Question */}
                <button
                  onClick={handleSkip}
                  className="w-full py-4 flex items-center justify-center gap-3 rounded-xl border-2 border-dashed border-slate-600 hover:border-amber-500/60 bg-slate-900/40 hover:bg-amber-900/10 text-slate-400 hover:text-amber-300 transition-all font-bold uppercase tracking-widest text-sm"
                >
                  <SkipForward className="w-5 h-5" />
                  Skip Question — No Team Answered
                </button>
              </>
            )}

            {/* Result */}
            {state.status === 'result' && (
              <div className="flex-1 flex flex-col items-center justify-center space-y-8">
                {state.lastResult?.skipped ? (
                  <div className="p-8 rounded-2xl text-center w-full max-w-md bg-slate-800/60 border border-slate-600">
                    <p className="text-sm font-bold uppercase tracking-widest text-slate-400 mb-2">Question {state.currentQuestion}</p>
                    <p className="text-5xl font-black italic mb-4 text-amber-400">SKIPPED</p>
                    <p className="text-lg font-medium text-slate-400">No team answered correctly</p>
                  </div>
                ) : (
                  <div className={`p-8 rounded-2xl text-center w-full max-w-md ${state.lastResult?.isCorrect ? 'bg-emerald-900/40 border border-emerald-500/50' : 'bg-rose-900/40 border border-rose-500/50'}`}>
                    <p className="text-sm font-bold uppercase tracking-widest text-slate-400 mb-2">Team {state.lastResult?.teamId}</p>
                    <p className={`text-5xl font-black italic mb-4 ${state.lastResult?.isCorrect ? 'text-emerald-400' : 'text-rose-400'}`}>
                      {state.lastResult?.isCorrect ? 'CORRECT' : 'INCORRECT'}
                    </p>
                    <p className="text-2xl font-medium text-white">{(state.lastResult?.pointsDelta ?? 0) > 0 ? '+' : ''}{state.lastResult?.pointsDelta} points</p>
                  </div>
                )}

                <button
                  onClick={handleNextQuestion}
                  className="w-full max-w-md py-4 bg-white text-black font-black text-lg rounded-xl uppercase tracking-widest hover:bg-purple-100 transition-all"
                >
                  {state.currentQuestion < state.numQuestions ? 'Next Question →' : 'Finish Quiz →'}
                </button>
              </div>
            )}

            {/* Ended */}
            {state.status === 'ended' && (
              <div className="flex-1 flex flex-col items-center justify-center space-y-6">
                <div className="text-center p-8 bg-[#161030] rounded-2xl border border-purple-500/20 w-full max-w-md">
                  <h3 className="text-3xl font-black italic text-white mb-4">QUIZ ENDED</h3>
                  <p className="text-xs text-slate-500 uppercase tracking-widest mb-6">Session auto-saved to outputs/</p>
                  <Button onClick={handleShowLeaderboard} className="w-full py-6 bg-purple-600 hover:bg-purple-700 text-white font-bold text-lg rounded-xl">Show Final Leaderboard</Button>
                </div>
              </div>
            )}

            {/* Leaderboard */}
            {state.status === 'leaderboard' && (
              <div className="flex-1 flex flex-col items-center justify-center space-y-6">
                <Button onClick={handleResume} className="w-full max-w-md py-6 bg-slate-800 hover:bg-slate-700 text-white font-bold text-lg rounded-xl border border-slate-600">
                  Resume Quiz Activity
                </Button>
              </div>
            )}
          </div>
        </section>

        {/* ── Right: Live Feed & Standings ── */}
        <section className="w-full md:w-2/5 flex flex-col bg-[#0b0717]">

          {/* Presenter Screen Preview */}
          <div className="p-6 shrink-0">
            <div className="aspect-video bg-[#1a103d] rounded-2xl border-2 border-purple-500/30 overflow-hidden relative shadow-[0_0_30px_rgba(147,51,234,0.15)] flex flex-col">
              <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_50%,rgba(139,92,246,0.1),transparent)]" />
              <div className="flex-1 flex flex-col items-center justify-center p-4 text-center z-10 relative">
                <span className="text-[8px] font-bold uppercase tracking-[0.4em] text-purple-400 mb-1">Live Broadcast</span>
                <div className="w-full h-px bg-purple-500/30 mb-4" />
                {state.status === 'question' && (
                  <>
                    <h4 className="text-xl font-bold text-slate-400 uppercase tracking-widest mb-2">Question</h4>
                    <div className="text-6xl font-black text-white">{state.currentQuestion}</div>
                  </>
                )}
                {state.status === 'result' && state.lastResult && (
                  state.lastResult.skipped ? (
                    <div className="text-2xl font-black italic text-amber-400">SKIPPED</div>
                  ) : (
                    <>
                      <h4 className="text-2xl font-black italic text-white mb-2">TEAM {String(state.lastResult.teamId).padStart(2, '0')}</h4>
                      <div className={`px-4 py-1 font-black text-xs rounded mb-4 ${state.lastResult.isCorrect ? 'bg-emerald-500 text-black' : 'bg-rose-500 text-white'}`}>
                        {state.lastResult.pointsDelta > 0 ? '+' : ''}{state.lastResult.pointsDelta} POINTS
                      </div>
                    </>
                  )
                )}
                {state.status === 'leaderboard' && (
                  <h4 className="text-2xl font-black italic text-white mb-2">LEADERBOARD</h4>
                )}
              </div>
              <div className="w-full p-2 bg-black/50 backdrop-blur-sm text-[8px] flex justify-between z-10 font-mono text-slate-400">
                <span>QUEST: {String(state.currentQuestion).padStart(2, '0')}/{String(state.numQuestions).padStart(2, '0')}</span>
                <span>SYNCHRONIZED</span>
              </div>
            </div>
            <div className="flex justify-between items-center mt-3">
              <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Presenter Monitor Preview</p>
              <Button onClick={handleShowLeaderboard} variant="ghost" size="sm" className="h-6 text-[10px] text-purple-400 hover:text-purple-300 font-bold underline px-0">SHOW LDB. ON SCREEN</Button>
            </div>
          </div>

          {/* Real-Time Standings */}
          <div className="flex-1 px-6 pb-6 flex flex-col min-h-0 overflow-hidden">
            <div className="flex items-center justify-between mb-4 shrink-0">
              <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest">Real-Time Standings</h3>
            </div>

            <div className="flex-1 overflow-y-auto space-y-2 pr-2 custom-scrollbar">
              {[...state.teams].sort((a, b) => b.score - a.score).map((team, index) => (
                <div key={team.id} className={`flex items-center p-3 rounded-lg border ${index === 0 ? 'bg-purple-600/10 border-purple-500/20' : 'bg-slate-800/30 border-slate-700/50'}`}>
                  <span className={`w-6 text-sm font-black italic ${index === 0 ? 'text-yellow-500' : 'text-slate-400'}`}>
                    {String(index + 1).padStart(2, '0')}
                  </span>
                  <div className="flex-1 ml-3">
                    <p className={`text-sm font-bold ${index === 0 ? 'text-white' : 'text-slate-300'}`}>Team {team.id}</p>
                  </div>

                  {editingTeam === team.id ? (
                    <div className="flex items-center gap-1 bg-slate-900 rounded border border-slate-700 p-1">
                      <Input
                        type="number"
                        className="w-16 h-6 text-xs text-right font-mono bg-transparent border-none text-white p-0"
                        value={editScoreValue}
                        onChange={e => setEditScoreValue(Number(e.target.value))}
                        autoFocus
                      />
                      <Button size="icon" variant="ghost" className="w-6 h-6" onClick={() => saveEditedScore(team.id)}>
                        <Save className="w-3 h-3 text-emerald-400" />
                      </Button>
                    </div>
                  ) : (
                    <div className="flex items-center gap-2">
                      <span className="text-lg font-black text-white font-mono">{team.score}</span>
                      <Button size="icon" variant="ghost" className="w-6 h-6 hover:bg-slate-700 rounded" onClick={() => {
                        setEditingTeam(team.id);
                        setEditScoreValue(team.score);
                      }}>
                        <Edit className="w-3 h-3 text-slate-500 hover:text-white" />
                      </Button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="h-10 bg-[#0a0614] border-t border-purple-500/10 px-8 flex items-center justify-between text-[10px] font-medium text-slate-500 tracking-widest shrink-0">
        <div>SESSION CSV: <span className="text-purple-400">outputs/session_*.csv</span></div>
        <div>AUTO-SAVE ENABLED</div>
        <div>v2.5.0 STABLE</div>
      </footer>
    </div>
  );
}
