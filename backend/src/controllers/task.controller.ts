import { NextFunction, Request, Response } from 'express';
import { activityService } from '../services/activity.service';
import { taskService } from '../services/task.service';

export class TaskController {
    async getTasksByList(req: Request, res: Response, next: NextFunction) {
        try {
            const listId = req.params.listId as string;
            const tasks = await taskService.getTasksByList(listId, req.user!.userId);
            res.json({ success: true, data: tasks });
        } catch (error) {
            next(error);
        }
    }

    async createTask(req: Request, res: Response, next: NextFunction) {
        try {
            const listId = req.params.listId as string;
            const { task, boardId } = await taskService.createTask(listId, req.user!.userId, req.body);

            await activityService.logActivity(
                boardId,
                req.user!.userId,
                'TASK',
                task.id,
                'CREATED',
                { title: task.title, listId }
            );

            res.status(201).json({ success: true, data: task });
        } catch (error) {
            next(error);
        }
    }

    async getTaskById(req: Request, res: Response, next: NextFunction) {
        try {
            const id = req.params.id as string;
            const task = await taskService.getTaskById(id, req.user!.userId);
            res.json({ success: true, data: task });
        } catch (error) {
            next(error);
        }
    }

    async updateTask(req: Request, res: Response, next: NextFunction) {
        try {
            const id = req.params.id as string;
            const { task, boardId } = await taskService.updateTask(id, req.user!.userId, req.body);

            await activityService.logActivity(
                boardId,
                req.user!.userId,
                'TASK',
                task.id,
                'UPDATED',
                { changes: req.body }
            );

            res.json({ success: true, data: task });
        } catch (error) {
            next(error);
        }
    }

    async deleteTask(req: Request, res: Response, next: NextFunction) {
        try {
            const id = req.params.id as string;
            const result = await taskService.deleteTask(id, req.user!.userId);

            await activityService.logActivity(
                result.boardId,
                req.user!.userId,
                'TASK',
                id,
                'DELETED',
                { taskId: id }
            );

            res.json({ success: true, data: result });
        } catch (error) {
            next(error);
        }
    }

    async moveTask(req: Request, res: Response, next: NextFunction) {
        try {
            const id = req.params.id as string;
            const { targetListId, position } = req.body;
            const result = await taskService.moveTask(id, req.user!.userId, targetListId, position);

            await activityService.logActivity(
                result.boardId,
                req.user!.userId,
                'TASK',
                result.task.id,
                'MOVED',
                {
                    sourceListId: result.sourceListId,
                    targetListId: result.targetListId,
                    newPosition: position,
                }
            );

            res.json({ success: true, data: result.task });
        } catch (error) {
            next(error);
        }
    }

    async assignTask(req: Request, res: Response, next: NextFunction) {
        try {
            const id = req.params.id as string;
            const { assignment, boardId } = await taskService.assignTask(
                id,
                req.user!.userId,
                req.body.userId
            );

            await activityService.logActivity(
                boardId,
                req.user!.userId,
                'TASK',
                id,
                'ASSIGNED',
                { assigneeId: req.body.userId }
            );

            res.status(201).json({ success: true, data: assignment });
        } catch (error) {
            next(error);
        }
    }

    async unassignTask(req: Request, res: Response, next: NextFunction) {
        try {
            const id = req.params.id as string;
            const targetUserId = req.params.userId as string;
            const result = await taskService.unassignTask(id, req.user!.userId, targetUserId);

            await activityService.logActivity(
                result.boardId,
                req.user!.userId,
                'TASK',
                id,
                'UNASSIGNED',
                { unassignedUserId: targetUserId }
            );

            res.json({ success: true, data: result });
        } catch (error) {
            next(error);
        }
    }

    async filterTasks(req: Request, res: Response, next: NextFunction) {
        try {
            const boardId = req.params.boardId as string;
            const result = await taskService.filterTasks(boardId, req.user!.userId, req.query as any);

            res.json({ success: true, data: result });
        } catch (error) {
            next(error);
        }
    }
}

export const taskController = new TaskController();
