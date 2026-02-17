import { NextFunction, Request, Response } from 'express';
import { authService } from '../services/auth.service';
import { generateAccessToken, verifyRefreshToken } from '../utils/jwt';

export class AuthController {
    async register(req: Request, res: Response, next: NextFunction) {
        try {
            const { email, password, username } = req.body;
            const result = await authService.register(email, password, username);

            res.status(201).json({
                success: true,
                data: result,
            });
        } catch (error) {
            next(error);
        }
    }

    async login(req: Request, res: Response, next: NextFunction) {
        try {
            const { email, password } = req.body;
            const result = await authService.login(email, password);

            res.json({
                success: true,
                data: result,
            });
        } catch (error) {
            next(error);
        }
    }

    async logout(req: Request, res: Response, next: NextFunction) {
        try {
            // In a production app, you'd blacklist the token here
            res.json({
                success: true,
                data: { message: 'Logged out successfully' },
            });
        } catch (error) {
            next(error);
        }
    }

    async getMe(req: Request, res: Response, next: NextFunction) {
        try {
            const user = await authService.getCurrentUser(req.user!.userId);

            res.json({
                success: true,
                data: user,
            });
        } catch (error) {
            next(error);
        }
    }

    async updateProfile(req: Request, res: Response, next: NextFunction) {
        try {
            const user = await authService.updateProfile(req.user!.userId, req.body);

            res.json({
                success: true,
                data: user,
            });
        } catch (error) {
            next(error);
        }
    }

    async refreshToken(req: Request, res: Response, next: NextFunction) {
        try {
            const { refreshToken } = req.body;
            const payload = verifyRefreshToken(refreshToken);
            const accessToken = generateAccessToken({
                userId: payload.userId,
                email: payload.email,
            });

            res.json({
                success: true,
                data: { accessToken },
            });
        } catch (error) {
            next(error);
        }
    }
}

export const authController = new AuthController();
