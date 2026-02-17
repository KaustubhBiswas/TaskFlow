import { NextFunction, Request, Response } from 'express';
import { activityService } from '../services/activity.service';
import { boardService } from '../services/board.service';

export class BoardController {
    async getUserBoards(req: Request, res: Response, next: NextFunction) {
        try {
            const page = parseInt(req.query.page as string) || 1;
            const limit = parseInt(req.query.limit as string) || 10;
            const result = await boardService.getUserBoards(req.user!.userId, page, limit);

            res.json({ success: true, data: result });
        } catch (error) {
            next(error);
        }
    }

    async createBoard(req: Request, res: Response, next: NextFunction) {
        try {
            const { title, description } = req.body;
            const board = await boardService.createBoard(title, description || null, req.user!.userId);

            await activityService.logActivity(
                board.id,
                req.user!.userId,
                'BOARD',
                board.id,
                'CREATED',
                { title }
            );

            res.status(201).json({ success: true, data: board });
        } catch (error) {
            next(error);
        }
    }

    async getBoardById(req: Request, res: Response, next: NextFunction) {
        try {
            const id = req.params.id as string;
            const board = await boardService.getBoardById(id, req.user!.userId);
            res.json({ success: true, data: board });
        } catch (error) {
            next(error);
        }
    }

    async updateBoard(req: Request, res: Response, next: NextFunction) {
        try {
            const id = req.params.id as string;
            const board = await boardService.updateBoard(id, req.user!.userId, req.body);

            await activityService.logActivity(
                board.id,
                req.user!.userId,
                'BOARD',
                board.id,
                'UPDATED',
                { changes: req.body }
            );

            res.json({ success: true, data: board });
        } catch (error) {
            next(error);
        }
    }

    async deleteBoard(req: Request, res: Response, next: NextFunction) {
        try {
            const id = req.params.id as string;
            const result = await boardService.deleteBoard(id, req.user!.userId);
            res.json({ success: true, data: result });
        } catch (error) {
            next(error);
        }
    }

    async searchBoards(req: Request, res: Response, next: NextFunction) {
        try {
            const query = req.query.q as string;
            const page = parseInt(req.query.page as string) || 1;
            const limit = parseInt(req.query.limit as string) || 10;
            const result = await boardService.searchBoards(req.user!.userId, query, page, limit);

            res.json({ success: true, data: result });
        } catch (error) {
            next(error);
        }
    }

    async addMember(req: Request, res: Response, next: NextFunction) {
        try {
            const id = req.params.id as string;
            const { email, role } = req.body;
            const member = await boardService.addMember(id, req.user!.userId, email, role);

            await activityService.logActivity(
                id,
                req.user!.userId,
                'BOARD',
                id,
                'UPDATED',
                { action: 'member_added', memberEmail: email, role }
            );

            res.status(201).json({ success: true, data: member });
        } catch (error) {
            next(error);
        }
    }

    async removeMember(req: Request, res: Response, next: NextFunction) {
        try {
            const id = req.params.id as string;
            const userId = req.params.userId as string;
            const result = await boardService.removeMember(id, req.user!.userId, userId);

            await activityService.logActivity(
                id,
                req.user!.userId,
                'BOARD',
                id,
                'UPDATED',
                { action: 'member_removed', removedUserId: userId }
            );

            res.json({ success: true, data: result });
        } catch (error) {
            next(error);
        }
    }

    async updateMemberRole(req: Request, res: Response, next: NextFunction) {
        try {
            const id = req.params.id as string;
            const userId = req.params.userId as string;
            const member = await boardService.updateMemberRole(
                id,
                req.user!.userId,
                userId,
                req.body.role
            );

            res.json({ success: true, data: member });
        } catch (error) {
            next(error);
        }
    }
}

export const boardController = new BoardController();
