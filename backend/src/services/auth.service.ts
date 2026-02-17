import prisma from '../config/database';
import { ConflictError, NotFoundError, UnauthorizedError } from '../utils/errors';
import { generateAccessToken, generateRefreshToken, TokenPayload } from '../utils/jwt';
import { comparePassword, hashPassword } from '../utils/password';

export class AuthService {
    async register(email: string, password: string, username: string) {
        // Check if user exists
        const existingUser = await prisma.user.findFirst({
            where: {
                OR: [{ email }, { username }],
            },
        });

        if (existingUser) {
            if (existingUser.email === email) {
                throw new ConflictError('Email already registered');
            }
            throw new ConflictError('Username already taken');
        }

        const passwordHash = await hashPassword(password);

        const user = await prisma.user.create({
            data: {
                email,
                passwordHash,
                username,
            },
            select: {
                id: true,
                email: true,
                username: true,
                avatarUrl: true,
                createdAt: true,
            },
        });

        const tokenPayload: TokenPayload = { userId: user.id, email: user.email };
        const accessToken = generateAccessToken(tokenPayload);
        const refreshToken = generateRefreshToken(tokenPayload);

        return { user, accessToken, refreshToken };
    }

    async login(email: string, password: string) {
        const user = await prisma.user.findUnique({
            where: { email },
        });

        if (!user) {
            throw new UnauthorizedError('Invalid email or password');
        }

        const isPasswordValid = await comparePassword(password, user.passwordHash);
        if (!isPasswordValid) {
            throw new UnauthorizedError('Invalid email or password');
        }

        const tokenPayload: TokenPayload = { userId: user.id, email: user.email };
        const accessToken = generateAccessToken(tokenPayload);
        const refreshToken = generateRefreshToken(tokenPayload);

        return {
            user: {
                id: user.id,
                email: user.email,
                username: user.username,
                avatarUrl: user.avatarUrl,
                createdAt: user.createdAt,
            },
            accessToken,
            refreshToken,
        };
    }

    async getCurrentUser(userId: string) {
        const user = await prisma.user.findUnique({
            where: { id: userId },
            select: {
                id: true,
                email: true,
                username: true,
                avatarUrl: true,
                createdAt: true,
                updatedAt: true,
            },
        });

        if (!user) {
            throw new NotFoundError('User not found');
        }

        return user;
    }

    async updateProfile(userId: string, data: { username?: string; avatarUrl?: string | null }) {
        // Check username uniqueness if being updated
        if (data.username) {
            const existing = await prisma.user.findFirst({
                where: {
                    username: data.username,
                    NOT: { id: userId },
                },
            });
            if (existing) {
                throw new ConflictError('Username already taken');
            }
        }

        const user = await prisma.user.update({
            where: { id: userId },
            data,
            select: {
                id: true,
                email: true,
                username: true,
                avatarUrl: true,
                createdAt: true,
                updatedAt: true,
            },
        });

        return user;
    }
}

export const authService = new AuthService();
