import { motion } from "motion/react";
import { Team } from "../types";
import { Trophy } from "lucide-react";

export function Podium({ teams }: { teams: Team[] }) {
  const sorted = [...teams].sort((a, b) => b.score - a.score);

  const first  = sorted[0];
  const second = sorted[1];
  const third  = sorted[2];

  // Each column is: label on top + bar below
  // Bar heights control the podium look; the label is a normal flex child above the bar
  const col = (
    team: Team,
    rank: 1 | 2 | 3,
    barHeightClass: string,
    borderColor: string,
    labelColor: string,
    badgeColor: string,
    delay: number
  ) => (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay }}
      className="flex flex-col items-center justify-end"
    >
      {/* Label */}
      <div className="flex flex-col items-center mb-3 text-center">
        {rank === 1 && (
          <Trophy className="w-10 h-10 text-yellow-400 mb-1 drop-shadow-[0_0_10px_rgba(234,179,8,0.5)]" strokeWidth={1.5} />
        )}
        {rank !== 1 && (
          <div className={`w-10 h-10 rounded-full ${badgeColor} flex items-center justify-center font-bold italic text-lg mb-1`}>
            {rank}
          </div>
        )}
        <span className={`font-bold text-base ${labelColor} leading-tight`}>
          Team {String(team.id).padStart(2, '0')}
        </span>
        <span className="text-sm font-black mt-0.5" style={{ color: '#ffffff' }}>{team.score} pts</span>
      </div>

      {/* Bar */}
      <motion.div
        initial={{ scaleY: 0 }}
        animate={{ scaleY: 1 }}
        transition={{ duration: 0.5, delay: delay + 0.1, ease: "easeOut" }}
        style={{ originY: 1 }}
        className={`w-32 ${barHeightClass} rounded-t-xl border-t-4 ${borderColor} flex items-center justify-center border-x border-x-purple-500/20 shadow-[0_0_30px_rgba(147,51,234,0.15)]`}
      >
        <span className={`font-black text-5xl italic opacity-10 ${rank === 1 ? 'text-yellow-400' : 'text-slate-300'}`}>
          {rank}
        </span>
      </motion.div>
    </motion.div>
  );

  return (
    <div className="flex items-end justify-center gap-3 w-full">
      {second && col(second, 2, 'h-28', 'border-slate-400', 'text-slate-300', 'bg-slate-800 border-2 border-slate-400 text-slate-300', 0.2)}
      {first  && col(first,  1, 'h-40', 'border-yellow-400', 'text-white',    '', 0)}
      {third  && col(third,  3, 'h-20', 'border-amber-700',  'text-slate-300', 'bg-slate-800 border-2 border-amber-700 text-amber-600', 0.4)}
    </div>
  );
}
