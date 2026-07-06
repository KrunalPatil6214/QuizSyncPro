
# QuizSyncPro 🎯
QuizSyncPro is a real-time, interactive quiz management application. Designed for live events, trivia nights, or classroom activities, it features a synchronized interface for presenters and attendees powered by WebSockets.

## Feature
- **Real-Time Sync**: Driven by Socket.io, ensuring that the quiz state updates instantly across all connected clients.
- **Team Management**: Dynamically create teams and track their scores.
- **Live Leaderboard**: Display up-to-date standings as points are awarded or deducted.
- **Robust Session History**: Features full undo capabilities. Every state change is tracked and recorded.
- **Session Auto-Saving**: Automatically saves the game state to CSV files in the `outputs/` folder, allowing you to seamlessly recover a session if the server restarts or crashes.
- **Modern UI**: Built with React, Vite, and Tailwind CSS (along with Radix UI and Shadcn components) for a smooth and responsive experience.


## Tech Stack
**Prerequisites:**  Node.js
- **Frontend**: React 19, Vite, Tailwind CSS (v4), Radix UI, Motion for animations.
- **Backend**: Node.js, Express, Socket.io (TypeScript).
- **Tooling**: esbuild for server compilation, `@yao-pkg/pkg` for generating standalone executables.

## Getting Started
### Prerequisites
- [Node.js](https://nodejs.org/) (v22 or later recommended)
- [pnpm](https://pnpm.io/)

### Installation
1. Clone the repository and navigate to the folder.
2. Install the dependencies:
   ```bash
   pnpm install
   ```

### Running Locally (Development Mode)
Start the development server (runs both the Vite frontend and Express backend concurrently):
```bash
pnpm dev
```
The application will be available at `http://localhost:3000`.

## License
This project is private and intended for local/demonstration purposes.
