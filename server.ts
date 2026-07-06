import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { createServer } from 'http';
import { Server } from 'socket.io';
import fs from 'fs';

const PORT = 3000;
const appRoot = process.env.APP_ROOT || process.cwd();
const dataDir = process.env.DATA_DIR || process.cwd();
const OUTPUT_DIR = path.join(dataDir, 'outputs');

// Ensure output directory exists
if (!fs.existsSync(OUTPUT_DIR)) {
  fs.mkdirSync(OUTPUT_DIR, { recursive: true });
}

interface Team {
  id: number;
  score: number;
}

interface QuizState {
  numQuestions: number;
  numTeams: number;
  status: 'setup' | 'idle' | 'question' | 'result' | 'leaderboard' | 'ended';
  currentQuestion: number;
  teams: Team[];
  answeredWrongTeams: number[];
  lastResult: { teamId: number; isCorrect: boolean; pointsDelta: number; skipped?: boolean } | null;
}

let state: QuizState = {
  numQuestions: 0,
  numTeams: 0,
  status: 'setup',
  currentQuestion: 0,
  teams: [],
  answeredWrongTeams: [],
  lastResult: null,
};

let history: QuizState[] = [];

// Each session gets its own CSV file named by start timestamp
let sessionCsvFile: string | null = null;

function getSessionCsvFile(): string {
  if (!sessionCsvFile) {
    const ts = new Date().toISOString().replace(/[:.]/g, '-');
    sessionCsvFile = path.join(OUTPUT_DIR, `session_${ts}.csv`);
  }
  return sessionCsvFile;
}

// Append current state snapshot to the session CSV
function appendStateToCSV(label?: string) {
  try {
    const csvFile = getSessionCsvFile();
    if (!fs.existsSync(csvFile)) {
      fs.writeFileSync(csvFile, 'Timestamp,Label,StateJSON\n');
    }
    const timestamp = new Date().toISOString();
    const stateJson = JSON.stringify(state).replace(/"/g, '""');
    fs.appendFileSync(csvFile, `${timestamp},"${label ?? state.status}","${stateJson}"\n`);
  } catch (e) {
    console.error('Failed to write to CSV', e);
  }
}

// Load last known state from the most recent session CSV (if any)
function loadLatestStateFromCSV() {
  try {
    const files = fs.readdirSync(OUTPUT_DIR)
      .filter(f => f.startsWith('session_') && f.endsWith('.csv'))
      .sort();
    if (files.length === 0) return;

    const latestFile = path.join(OUTPUT_DIR, files[files.length - 1]);
    const content = fs.readFileSync(latestFile, 'utf-8');
    const lines = content.trim().split('\n');

    if (lines.length > 1) {
      const lastLine = lines[lines.length - 1];
      // CSV columns: Timestamp, Label, StateJSON
      // StateJSON may contain commas, so split on first two commas only
      const firstComma = lastLine.indexOf(',');
      const secondComma = lastLine.indexOf(',', firstComma + 1);
      const jsonPart = lastLine
        .substring(secondComma + 1)
        .replace(/(^"|"$)/g, '')
        .replace(/""/g, '"');

      const loadedState = JSON.parse(jsonPart);
      if (loadedState && typeof loadedState === 'object') {
        // Only restore non-setup states
        if (loadedState.status && loadedState.status !== 'setup') {
          state = { answeredWrongTeams: [], ...loadedState };
          sessionCsvFile = latestFile; // continue the same session file
          console.log(`Resumed session from: ${latestFile}`);
        }
      }
    }
  } catch (e) {
    console.error('Failed to load state from CSV', e);
  }
}

// Initialize
loadLatestStateFromCSV();

async function startServer() {
  const app = express();
  const httpServer = createServer(app);
  const io = new Server(httpServer, {
    cors: {
      origin: '*',
      methods: ['GET', 'POST'],
    },
  });

  io.on('connection', (socket) => {
    // Send current state on connect
    socket.emit('stateUpdate', state);

    // ── Setup Quiz ───────────────────────────────────────────────────────────
    socket.on('setupQuiz', (data: { numQuestions: number; numTeams: number }) => {
      // New session → new CSV file
      sessionCsvFile = null;

      history.push(JSON.parse(JSON.stringify(state)));
      state = {
        numQuestions: data.numQuestions,
        numTeams: data.numTeams,
        status: 'idle',
        currentQuestion: 0,
        teams: Array.from({ length: data.numTeams }, (_, i) => ({ id: i + 1, score: 0 })),
        answeredWrongTeams: [],
        lastResult: null,
      };
      appendStateToCSV('setup');
      io.emit('stateUpdate', state);
    });

    // ── Start Quiz ───────────────────────────────────────────────────────────
    socket.on('startQuiz', () => {
      history.push(JSON.parse(JSON.stringify(state)));
      state.status = 'question';
      state.currentQuestion = 1;
      state.answeredWrongTeams = [];
      state.lastResult = null;
      appendStateToCSV('start');
      io.emit('stateUpdate', state);
    });

    // ── Answer Question ──────────────────────────────────────────────────────
    // Wrong answer: deduct points, keep question open for other teams.
    // Correct answer: add points, move to result.
    socket.on('answerQuestion', (data: { teamId: number; isCorrect: boolean }) => {
      history.push(JSON.parse(JSON.stringify(state)));

      const team = state.teams.find(t => t.id === data.teamId);
      if (!team) return;

      if (data.isCorrect) {
        const pointsDelta = 4;
        team.score += pointsDelta;
        state.status = 'result';
        state.lastResult = { teamId: data.teamId, isCorrect: true, pointsDelta };
        state.answeredWrongTeams = []; // reset for next question
      } else {
        const pointsDelta = -2;
        team.score += pointsDelta;
        // Stay in 'question' — other teams can still answer
        state.answeredWrongTeams = [...state.answeredWrongTeams, data.teamId];
        state.lastResult = { teamId: data.teamId, isCorrect: false, pointsDelta };
      }

      appendStateToCSV('answer');
      io.emit('stateUpdate', state);
    });

    // ── Skip Question ────────────────────────────────────────────────────────
    socket.on('skipQuestion', () => {
      history.push(JSON.parse(JSON.stringify(state)));
      state.status = 'result';
      state.lastResult = { teamId: 0, isCorrect: false, pointsDelta: 0, skipped: true };
      state.answeredWrongTeams = [];
      appendStateToCSV('skip');
      io.emit('stateUpdate', state);
    });

    // ── Next Question ────────────────────────────────────────────────────────
    socket.on('nextQuestion', () => {
      history.push(JSON.parse(JSON.stringify(state)));
      if (state.currentQuestion < state.numQuestions) {
        state.status = 'question';
        state.currentQuestion += 1;
        state.answeredWrongTeams = [];
        state.lastResult = null;
      } else {
        state.status = 'ended';
        appendStateToCSV('ended'); // auto-save on natural end
      }
      appendStateToCSV('next');
      io.emit('stateUpdate', state);
    });

    // ── Show Leaderboard ─────────────────────────────────────────────────────
    socket.on('showLeaderboard', () => {
      history.push(JSON.parse(JSON.stringify(state)));
      state.status = 'leaderboard';
      appendStateToCSV('leaderboard');
      io.emit('stateUpdate', state);
    });

    // ── End Quiz Manually ────────────────────────────────────────────────────
    socket.on('endQuiz', () => {
      history.push(JSON.parse(JSON.stringify(state)));
      state.status = 'ended';
      appendStateToCSV('ended'); // auto-save on manual end
      io.emit('stateUpdate', state);
    });

    // ── Resume from Leaderboard ──────────────────────────────────────────────
    socket.on('resumeQuiz', () => {
      history.push(JSON.parse(JSON.stringify(state)));
      if (state.currentQuestion > 0 && state.currentQuestion <= state.numQuestions) {
        state.status = state.lastResult && !state.lastResult.skipped ? 'result' : 'question';
      } else if (state.currentQuestion > state.numQuestions) {
        state.status = 'ended';
      } else {
        state.status = 'idle';
      }
      appendStateToCSV('resume');
      io.emit('stateUpdate', state);
    });

    // ── Edit Score ───────────────────────────────────────────────────────────
    socket.on('editScore', (data: { teamId: number; score: number }) => {
      history.push(JSON.parse(JSON.stringify(state)));
      const team = state.teams.find(t => t.id === data.teamId);
      if (team) team.score = data.score;
      appendStateToCSV('editScore');
      io.emit('stateUpdate', state);
    });

    // ── Undo ─────────────────────────────────────────────────────────────────
    socket.on('undo', () => {
      if (history.length > 0) {
        state = history.pop() as QuizState;
        appendStateToCSV('undo');
        io.emit('stateUpdate', state);
      }
    });

    // ── Clear All Data ────────────────────────────────────────────────────────
    socket.on('clearAllData', () => {
      sessionCsvFile = null; // next action creates a fresh CSV
      state = {
        numQuestions: 0,
        numTeams: 0,
        status: 'setup',
        currentQuestion: 0,
        teams: [],
        answeredWrongTeams: [],
        lastResult: null,
      };
      history = [];
      io.emit('stateUpdate', state);
    });
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: { server: httpServer },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(appRoot, 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
