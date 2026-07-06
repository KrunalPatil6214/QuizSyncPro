import { io } from 'socket.io-client';

const URL = window.location.origin;
export const socket = io(URL, {
  // Prefer WebSocket directly; avoids upgrade race with Vite's HMR websocket
  transports: ['websocket', 'polling'],
  reconnectionAttempts: 10,
  reconnectionDelay: 1000,
});
