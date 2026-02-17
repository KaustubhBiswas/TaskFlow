import { NextFunction, Request, Response } from 'express';
import { activityService } from '../services/activity.service';
import { listService } from '../services/list.service';

export class ListController {
    async getListsByBoard(req: Request, res: Response, next: NextFunction) {
        try {
            const boardId = req.params.boardId as string;
            const lists = await listService.getListsByBoard(boardId, req.user!.userId);
            res.json({ success: true, data: lists });
        } catch (error) {
            next(error);
        }
    }

    async createList(req: Request, res: Response, next: NextFunction) {
        try {
            const boardId = req.params.boardId as string;
            const { title, position } = req.body;
            const list = await listService.createList(boardId, req.user!.userId, title, position);

            await activityService.logActivity(
                boardId,
                req.user!.userId,
                'LIST',
                list.id,
                'CREATED',
                { title }
            );

            res.status(201).json({ success: true, data: list });
        } catch (error) {
            next(error);
        }
    }

    async updateList(req: Request, res: Response, next: NextFunction) {
        try {
            const id = req.params.id as string;
            const list = await listService.updateList(id, req.user!.userId, req.body.title);

            const boardId = await listService.getBoardIdFromList(id);
            await activityService.logActivity(
                boardId,
                req.user!.userId,
                'LIST',
                list.id,
                'UPDATED',
                { title: req.body.title }
            );

            res.json({ success: true, data: list });
        } catch (error) {
            next(error);
        }
    }

    async deleteList(req: Request, res: Response, next: NextFunction) {
        try {
            const id = req.params.id as string;
            const boardId = await listService.getBoardIdFromList(id);
            const result = await listService.deleteList(id, req.user!.userId);

            await activityService.logActivity(
                boardId,
                req.user!.userId,
                'LIST',
                id,
                'DELETED',
                { listId: id }
            );

            res.json({ success: true, data: result });
        } catch (error) {
            next(error);
        }
    }

    async reorderList(req: Request, res: Response, next: NextFunction) {
        try {
            const id = req.params.id as string;
            const list = await listService.reorderList(id, req.user!.userId, req.body.position);

            const boardId = await listService.getBoardIdFromList(id);
            await activityService.logActivity(
                boardId,
                req.user!.userId,
                'LIST',
                list.id,
                'MOVED',
                { newPosition: req.body.position }
            );

            res.json({ success: true, data: list });
        } catch (error) {
            next(error);
        }
    }
}

export const listController = new ListController();
