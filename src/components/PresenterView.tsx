import { motion, AnimatePresence } from 'motion/react';
import { QuizState } from '../types';
import { Podium } from './Podium';
import { Trophy } from 'lucide-react';


export function PresenterView({ state }: { state: QuizState }) {

  return (
    <div className="w-screen h-screen flex flex-col items-center justify-center bg-[#0F0A1F] text-slate-100 overflow-hidden relative">

      {/* Background Decor */}
      <div className="absolute inset-0 pointer-events-none opacity-20">
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] rounded-full bg-purple-600/20 blur-3xl" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] rounded-full bg-slate-800/30 blur-3xl" />
      </div>

      <AnimatePresence mode="wait">

        {/* Setup / Idle State */}
        {(state.status === 'setup' || state.status === 'idle') && (
          <motion.div
            key="idle"
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, y: -50 }}
            className="text-center z-10 flex flex-col items-center gap-6"
          >
            <motion.div
              animate={{ rotate: [0, -10, 10, -10, 0] }}
              transition={{ repeat: Infinity, duration: 2.5, ease: "easeInOut" }}
              className="text-[8rem] leading-none select-none"
            >
              🎯
            </motion.div>
            <h1 className="text-7xl font-black text-white tracking-tight">
              Get Ready for the Quiz!
            </h1>
            <p className="text-2xl text-purple-400 font-bold tracking-widest uppercase">
              ⚡ Starting Soon ⚡
            </p>
          </motion.div>
        )}

        {/* Question State */}
        {state.status === 'question' && (
          <motion.div
            key={`question-${state.currentQuestion}`}
            initial={{ opacity: 0, x: 100 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, scale: 0.9 }}
            transition={{ type: "spring", bounce: 0.4 }}
            className="text-center z-10 flex flex-col items-center"
          >
            <h2 className="text-4xl text-purple-400 font-bold mb-8 uppercase tracking-[0.4em]">
              Question
            </h2>
            <div className="text-[20rem] font-black leading-none text-white drop-shadow-lg italic">
              {String(state.currentQuestion).padStart(2, '0')}
            </div>
            <p className="text-3xl text-slate-500 mt-8 font-medium">
              Out of {String(state.numQuestions).padStart(2, '0')}
            </p>

            {/* Wrong-answer flash — shown while question stays open */}
            <AnimatePresence mode="wait">
              {state.lastResult && !state.lastResult.isCorrect && !state.lastResult.skipped && (
                <motion.div
                  key={`wrong-${state.lastResult.teamId}-${state.answeredWrongTeams?.length}`}
                  initial={{ opacity: 0, y: 30 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -20 }}
                  transition={{ type: "spring", bounce: 0.3 }}
                  className="mt-10 flex items-center gap-5 px-10 py-5 bg-rose-900/50 border-4 border-rose-500/70 rounded-3xl shadow-[0_0_60px_rgba(225,29,72,0.25)]"
                >
                  <div className="text-left">
                    <p className="text-2xl font-bold text-rose-300 uppercase tracking-widest">
                      Team {String(state.lastResult.teamId).padStart(2, '0')} — Incorrect
                    </p>
                    <p className="text-5xl font-black text-white mt-1">{state.lastResult.pointsDelta} pts</p>
                  </div>
                  <div className="text-right ml-8 border-l border-rose-500/40 pl-8">
                    <p className="text-xl text-rose-400 font-bold uppercase tracking-widest">Question still open</p>
                    <p className="text-lg text-slate-400 mt-1">Other teams can still answer</p>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        )}


        {/* Result State — correct, incorrect, or skipped */}
        {state.status === 'result' && state.lastResult && (
          <motion.div
            key={`result-${state.currentQuestion}`}
            initial={{ opacity: 0, scale: 0.5, rotate: -5 }}
            animate={{ opacity: 1, scale: 1, rotate: 0 }}
            exit={{ opacity: 0, scale: 1.5 }}
            transition={{ type: "spring", bounce: 0.5 }}
            className="text-center z-10 flex flex-col items-center"
          >
            {state.lastResult.skipped ? (
              <motion.div
                initial={{ y: 20 }} animate={{ y: 0 }}
                className="bg-amber-900/30 border-8 border-amber-500/60 rounded-[3rem] p-20 shadow-[0_0_100px_rgba(245,158,11,0.2)]"
              >
                <h3 className="text-[8rem] font-black text-amber-400 uppercase tracking-tighter italic leading-none">
                  Skipped
                </h3>
                <p className="text-4xl font-bold text-slate-400 mt-8 uppercase tracking-widest">
                  No team answered correctly
                </p>
              </motion.div>
            ) : (
              <>
                <h2 className="text-6xl font-bold text-slate-400 mb-6 uppercase tracking-widest">
                  Team {String(state.lastResult.teamId).padStart(2, '0')}
                </h2>
                {state.lastResult.isCorrect ? (
                  <motion.div
                    initial={{ y: 20 }} animate={{ y: 0 }}
                    className="bg-emerald-900/40 border-8 border-emerald-500 rounded-[3rem] p-20 shadow-[0_0_100px_rgba(16,185,129,0.3)]"
                  >
                    <h3 className="text-[8rem] font-black text-emerald-400 uppercase tracking-tighter italic leading-none">
                      Correct!
                    </h3>
                    <p className="text-7xl font-bold text-white mt-8">
                      +{state.lastResult.pointsDelta} Points
                    </p>
                  </motion.div>
                ) : (
                  <motion.div
                    initial={{ y: 20 }} animate={{ y: 0 }}
                    className="bg-rose-900/40 border-8 border-rose-500 rounded-[3rem] p-20 shadow-[0_0_100px_rgba(225,29,72,0.3)]"
                  >
                    <h3 className="text-[8rem] font-black text-rose-400 uppercase tracking-tighter italic leading-none">
                      Incorrect
                    </h3>
                    <p className="text-7xl font-bold text-white mt-8">
                      {state.lastResult.pointsDelta} Points
                    </p>
                  </motion.div>
                )}
              </>
            )}
          </motion.div>
        )}

        {/* Leaderboard State — Podium for top 3, scrollable list for the rest */}
        {state.status === 'leaderboard' && (
          <motion.div
            key="leaderboard"
            initial={{ opacity: 0, y: 50 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="w-full h-full max-w-5xl mx-auto z-10 flex flex-col px-8 py-6"
          >
            <h2 className="text-5xl font-black mb-6 uppercase tracking-[0.2em] text-white flex items-center gap-4 italic shrink-0">
              <Trophy className="w-12 h-12 text-yellow-500" /> LEADERBOARD
            </h2>

            {/* Podium — fixed height, never grows */}
            <div className="shrink-0 mb-6">
              <Podium teams={state.teams} />
            </div>

            {/* Teams 4+ — scrollable */}
            {state.teams.length > 3 && (
              <div
                className="flex-1 overflow-y-auto space-y-2 pr-2"
                style={{ scrollbarWidth: 'thin', scrollbarColor: '#7c3aed #0f0a1f' }}
              >
                {[...state.teams]
                  .sort((a, b) => b.score - a.score)
                  .slice(3)
                  .map((team, index) => (
                    <motion.div
                      key={team.id}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: 0.3 + index * 0.04 }}
                      className="flex items-center px-5 py-3 rounded-xl border bg-[#161030]/80 border-purple-500/10"
                    >
                      <span className="font-bold text-slate-500 italic w-10 text-lg shrink-0">
                        #{String(index + 4).padStart(2, '0')}
                      </span>
                      <span className="flex-1 ml-4 font-semibold text-xl text-slate-200">
                        Team {String(team.id).padStart(2, '0')}
                      </span>
                      <span className="font-black text-2xl font-mono" style={{ color: '#ffffff' }}>
                        {team.score} <span className="text-sm font-normal" style={{ color: '#ffffff' }}>pts</span>
                      </span>
                    </motion.div>
                  ))}
              </div>
            )}
          </motion.div>
        )}

        {/* Ended State */}
        {state.status === 'ended' && (
          <motion.div
            key="ended"
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="text-center z-10 px-12"
          >
            <h1 className="text-[8rem] font-black text-transparent bg-clip-text bg-gradient-to-b from-white to-slate-500 italic leading-none">
              QUIZ
            </h1>
            <h1 className="text-[8rem] font-black text-transparent bg-clip-text bg-gradient-to-b from-white to-slate-500 italic leading-none">
              ENDED
            </h1>
            <p className="text-5xl text-purple-400 mt-8 uppercase tracking-widest font-bold">
              Thank you for playing!
            </p>
          </motion.div>
        )}

      </AnimatePresence>
    </div>
  );
}
