import { io } from 'socket.io-client';
import { getToken, refreshSession } from './api';
let socket = null;
export function getSocket() {
  if (!socket) {
    socket = io({ autoConnect: false, auth: (cb) => cb({ token: getToken() }) });
    socket.on('connect_error', async (e) => {
      if (e.message === 'unauthorized') { try { await refreshSession(); socket.connect(); } catch { /* session over */ } }
    });
  }
  return socket;
}
export const closeSocket = () => { socket?.disconnect(); socket = null; };
