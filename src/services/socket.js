import { io } from 'socket.io-client';
import { BACKEND_BASE_URL } from './api';

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || BACKEND_BASE_URL;

let socket = null;

export function getSocket() {
  if (!socket) {
    socket = io(SOCKET_URL, {
      autoConnect: true,
      transports: ['websocket', 'polling'],
    });
  }
  return socket;
}
