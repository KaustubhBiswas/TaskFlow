import { Server as HttpServer } from 'http';
import { Server, Socket } from 'socket.io';
import { env } from '../config/env';
import { verifyAccessToken } from '../utils/jwt';

let io: Server;

export function initializeSocket(httpServer: HttpServer): Server {
    io = new Server(httpServer, {
        cors: {
            origin: env.CORS_ORIGIN,
            methods: ['GET', 'POST'],
            credentials: true,
        },
    });

    // Authentication middleware for socket connections
    io.use((socket, next) => {
        try {
            const token = socket.handshake.auth.token || socket.handshake.headers.authorization?.split(' ')[1];

            if (!token) {
                return next(new Error('Authentication required'));
            }

            const payload = verifyAccessToken(token);
            (socket as any).user = payload;
            next();
        } catch (error) {
            next(new Error('Invalid token'));
        }
    });

    io.on('connection', (socket: Socket) => {
        const user = (socket as any).user;
        console.log(`🔌 User connected: ${user.email} (${socket.id})`);

        // Join a board room
        socket.on('board:join', (boardId: string) => {
            socket.join(`board:${boardId}`);
            console.log(`📋 ${user.email} joined board: ${boardId}`);

            // Notify others in the room
            socket.to(`board:${boardId}`).emit('user:joined', {
                userId: user.userId,
                email: user.email,
                socketId: socket.id,
            });
        });

        // Leave a board room
        socket.on('board:leave', (boardId: string) => {
            socket.leave(`board:${boardId}`);
            console.log(`👋 ${user.email} left board: ${boardId}`);

            socket.to(`board:${boardId}`).emit('user:left', {
                userId: user.userId,
                email: user.email,
            });
        });

        // Typing indicator
        socket.on('user:typing', (data: { boardId: string; listId?: string }) => {
            socket.to(`board:${data.boardId}`).emit('user:typing', {
                userId: user.userId,
                email: user.email,
                listId: data.listId,
            });
        });

        // Handle disconnection
        socket.on('disconnect', () => {
            console.log(`🔌 User disconnected: ${user.email} (${socket.id})`);
        });
    });

    return io;
}

// Helper to broadcast events to a board room
export function emitToBoardRoom(boardId: string, event: string, data: any): void {
    if (io) {
        io.to(`board:${boardId}`).emit(event, data);
    }
}

export function getIO(): Server {
    if (!io) {
        throw new Error('Socket.io not initialized');
    }
    return io;
}
