import { io, Socket } from 'socket.io-client';

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || 'http://localhost:5000';

let socket: Socket | null = null;

export function getSocket(): Socket | null {
    return socket;
}

export function connectSocket(): Socket {
    const token = localStorage.getItem('accessToken');
    if (!token) throw new Error('No auth token');

    if (socket?.connected) return socket;

    socket = io(SOCKET_URL, {
        auth: { token },
        transports: ['websocket', 'polling'],
        reconnection: true,
        reconnectionAttempts: 5,
        reconnectionDelay: 1000,
    });

    socket.on('connect', () => console.log('[Socket] Connected:', socket?.id));
    socket.on('disconnect', (reason) => console.log('[Socket] Disconnected:', reason));
    socket.on('connect_error', (err) => console.error('[Socket] Error:', err.message));

    return socket;
}

export function disconnectSocket() {
    if (socket) {
        socket.disconnect();
        socket = null;
    }
}

export function joinBoard(boardId: string) {
    socket?.emit('join-board', boardId);
}

export function leaveBoard(boardId: string) {
    socket?.emit('leave-board', boardId);
}

export function emitTyping(boardId: string, field: string) {
    socket?.emit('typing', { boardId, field });
}

export function emitStopTyping(boardId: string, field: string) {
    socket?.emit('stop-typing', { boardId, field });
}
