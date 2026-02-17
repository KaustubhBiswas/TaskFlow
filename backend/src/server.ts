import cookieParser from 'cookie-parser';
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { createServer } from 'http';
import { env } from './config/env';
import { errorHandler } from './middleware/errorHandler';
import authRoutes from './routes/auth.routes';
import boardRoutes from './routes/board.routes';
import listRoutes from './routes/list.routes';
import taskRoutes from './routes/task.routes';
import { initializeSocket } from './socket';

const app = express();
const httpServer = createServer(app);

// ==================== MIDDLEWARE ====================

app.use(helmet());
app.use(cors({
    origin: env.CORS_ORIGIN,
    credentials: true,
}));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// ==================== ROUTES ====================

// Health check
app.get('/api/health', (req, res) => {
    res.json({
        success: true,
        data: {
            status: 'healthy',
            timestamp: new Date().toISOString(),
            environment: env.NODE_ENV,
        },
    });
});

// API routes
app.use('/api/auth', authRoutes);
app.use('/api/boards', boardRoutes);
app.use('/api', listRoutes);
app.use('/api', taskRoutes);

// 404 handler
app.use((req, res) => {
    res.status(404).json({
        success: false,
        error: { message: 'Route not found', statusCode: 404 },
    });
});

// Global error handler (must be last)
app.use(errorHandler);

// ==================== SOCKET.IO ====================

initializeSocket(httpServer);

// ==================== START SERVER ====================

httpServer.listen(env.PORT, () => {
    console.log(`
  ╔══════════════════════════════════════════════════╗
  ║   🚀 Task Collaboration Platform                ║
  ║   Server running on port ${env.PORT}                 ║
  ║   Environment: ${env.NODE_ENV.padEnd(33)}║
  ║   API: http://localhost:${env.PORT}/api              ║
  ╚══════════════════════════════════════════════════╝
  `);
});

export default app;
