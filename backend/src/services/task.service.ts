import { TaskPriority } from '@prisma/client';
import prisma from '../config/database';
import { ForbiddenError, NotFoundError } from '../utils/errors';
import { boardService } from './board.service';

export class TaskService {
    async getTasksByList(listId: string, userId: string) {
        // Verify membership via the list's board
        const list = await prisma.list.findUnique({ where: { id: listId } });
        if (!list) throw new NotFoundError('List not found');
        await boardService.checkMembership(list.boardId, userId);

        const tasks = await prisma.task.findMany({
            where: { listId },
            orderBy: { position: 'asc' },
            include: {
                creator: { select: { id: true, username: true, avatarUrl: true } },
                assignments: {
                    include: {
                        user: { select: { id: true, username: true, avatarUrl: true } },
                    },
                },
            },
        });

        return tasks;
    }

    async createTask(
        listId: string,
        userId: string,
        data: {
            title: string;
            description?: string | null;
            position?: number;
            dueDate?: Date | null;
            priority?: TaskPriority;
        }
    ) {
        const list = await prisma.list.findUnique({ where: { id: listId } });
        if (!list) throw new NotFoundError('List not found');
        await boardService.checkMembership(list.boardId, userId);

        let position = data.position;
        if (position === undefined) {
            const lastTask = await prisma.task.findFirst({
                where: { listId },
                orderBy: { position: 'desc' },
            });
            position = lastTask ? lastTask.position + 1 : 0;
        } else {
            await prisma.task.updateMany({
                where: { listId, position: { gte: position } },
                data: { position: { increment: 1 } },
            });
        }

        const task = await prisma.task.create({
            data: {
                listId,
                title: data.title,
                description: data.description || null,
                position,
                dueDate: data.dueDate || null,
                priority: data.priority || TaskPriority.MEDIUM,
                createdBy: userId,
            },
            include: {
                creator: { select: { id: true, username: true, avatarUrl: true } },
                assignments: {
                    include: {
                        user: { select: { id: true, username: true, avatarUrl: true } },
                    },
                },
            },
        });

        return { task, boardId: list.boardId };
    }

    async getTaskById(taskId: string, userId: string) {
        const task = await prisma.task.findUnique({
            where: { id: taskId },
            include: {
                list: { select: { id: true, title: true, boardId: true } },
                creator: { select: { id: true, username: true, avatarUrl: true } },
                assignments: {
                    include: {
                        user: { select: { id: true, username: true, avatarUrl: true, email: true } },
                    },
                },
            },
        });

        if (!task) throw new NotFoundError('Task not found');
        await boardService.checkMembership(task.list.boardId, userId);

        return task;
    }

    async updateTask(
        taskId: string,
        userId: string,
        data: {
            title?: string;
            description?: string | null;
            dueDate?: Date | null;
            priority?: TaskPriority;
        }
    ) {
        const task = await prisma.task.findUnique({
            where: { id: taskId },
            include: { list: true },
        });
        if (!task) throw new NotFoundError('Task not found');
        // Only admins and owners can edit tasks
        await boardService.checkAdminAccess(task.list.boardId, userId);

        const updatedTask = await prisma.task.update({
            where: { id: taskId },
            data,
            include: {
                creator: { select: { id: true, username: true, avatarUrl: true } },
                assignments: {
                    include: {
                        user: { select: { id: true, username: true, avatarUrl: true } },
                    },
                },
            },
        });

        return { task: updatedTask, boardId: task.list.boardId };
    }

    async deleteTask(taskId: string, userId: string) {
        const task = await prisma.task.findUnique({
            where: { id: taskId },
            include: { list: true },
        });
        if (!task) throw new NotFoundError('Task not found');
        // Only admins and owners can delete tasks
        await boardService.checkAdminAccess(task.list.boardId, userId);

        await prisma.task.delete({ where: { id: taskId } });

        // Re-normalize positions
        const remainingTasks = await prisma.task.findMany({
            where: { listId: task.listId },
            orderBy: { position: 'asc' },
        });

        for (let i = 0; i < remainingTasks.length; i++) {
            if (remainingTasks[i].position !== i) {
                await prisma.task.update({
                    where: { id: remainingTasks[i].id },
                    data: { position: i },
                });
            }
        }

        return { message: 'Task deleted successfully', boardId: task.list.boardId, listId: task.listId };
    }

    async moveTask(taskId: string, userId: string, targetListId: string, newPosition: number) {
        const task = await prisma.task.findUnique({
            where: { id: taskId },
            include: { list: true },
        });
        if (!task) throw new NotFoundError('Task not found');

        const targetList = await prisma.list.findUnique({ where: { id: targetListId } });
        if (!targetList) throw new NotFoundError('Target list not found');

        // Both lists must be on the same board
        if (task.list.boardId !== targetList.boardId) {
            throw new ForbiddenError('Cannot move tasks between different boards');
        }

        // Only admins and owners can move tasks
        await boardService.checkAdminAccess(task.list.boardId, userId);

        const sourceListId = task.listId;
        const oldPosition = task.position;

        if (sourceListId === targetListId) {
            // Moving within the same list
            if (oldPosition === newPosition) return { task, boardId: task.list.boardId };

            if (newPosition > oldPosition) {
                await prisma.task.updateMany({
                    where: {
                        listId: sourceListId,
                        position: { gt: oldPosition, lte: newPosition },
                    },
                    data: { position: { decrement: 1 } },
                });
            } else {
                await prisma.task.updateMany({
                    where: {
                        listId: sourceListId,
                        position: { gte: newPosition, lt: oldPosition },
                    },
                    data: { position: { increment: 1 } },
                });
            }
        } else {
            // Moving to a different list
            // Close gap in source list
            await prisma.task.updateMany({
                where: {
                    listId: sourceListId,
                    position: { gt: oldPosition },
                },
                data: { position: { decrement: 1 } },
            });

            // Make room in target list
            await prisma.task.updateMany({
                where: {
                    listId: targetListId,
                    position: { gte: newPosition },
                },
                data: { position: { increment: 1 } },
            });
        }

        const movedTask = await prisma.task.update({
            where: { id: taskId },
            data: {
                listId: targetListId,
                position: newPosition,
            },
            include: {
                creator: { select: { id: true, username: true, avatarUrl: true } },
                assignments: {
                    include: {
                        user: { select: { id: true, username: true, avatarUrl: true } },
                    },
                },
            },
        });

        return {
            task: movedTask,
            boardId: task.list.boardId,
            sourceListId,
            targetListId,
        };
    }

    async assignTask(taskId: string, userId: string, assigneeId: string) {
        const task = await prisma.task.findUnique({
            where: { id: taskId },
            include: { list: true },
        });
        if (!task) throw new NotFoundError('Task not found');
        // Only admins and owners can assign tasks
        await boardService.checkAdminAccess(task.list.boardId, userId);

        // The assignee must also be a board member
        await boardService.checkMembership(task.list.boardId, assigneeId);

        const assignment = await prisma.taskAssignment.create({
            data: { taskId, userId: assigneeId },
            include: {
                user: { select: { id: true, username: true, avatarUrl: true } },
            },
        });

        return { assignment, boardId: task.list.boardId };
    }

    async unassignTask(taskId: string, userId: string, assigneeId: string) {
        const task = await prisma.task.findUnique({
            where: { id: taskId },
            include: { list: true },
        });
        if (!task) throw new NotFoundError('Task not found');
        // Only admins and owners can unassign tasks
        await boardService.checkAdminAccess(task.list.boardId, userId);

        await prisma.taskAssignment.delete({
            where: { taskId_userId: { taskId, userId: assigneeId } },
        });

        return { message: 'User unassigned from task', boardId: task.list.boardId };
    }

    async filterTasks(
        boardId: string,
        userId: string,
        filters: {
            assigneeId?: string;
            priority?: TaskPriority;
            dueBefore?: Date;
            dueAfter?: Date;
            search?: string;
            page?: number;
            limit?: number;
        }
    ) {
        await boardService.checkMembership(boardId, userId);

        const page = filters.page || 1;
        const limit = filters.limit || 20;
        const skip = (page - 1) * limit;

        const where: any = {
            list: { boardId },
        };

        if (filters.priority) {
            where.priority = filters.priority;
        }

        if (filters.dueBefore || filters.dueAfter) {
            where.dueDate = {};
            if (filters.dueBefore) where.dueDate.lte = filters.dueBefore;
            if (filters.dueAfter) where.dueDate.gte = filters.dueAfter;
        }

        if (filters.search) {
            where.OR = [
                { title: { contains: filters.search, mode: 'insensitive' } },
                { description: { contains: filters.search, mode: 'insensitive' } },
            ];
        }

        if (filters.assigneeId) {
            where.assignments = { some: { userId: filters.assigneeId } };
        }

        const [tasks, total] = await Promise.all([
            prisma.task.findMany({
                where,
                include: {
                    list: { select: { id: true, title: true } },
                    creator: { select: { id: true, username: true, avatarUrl: true } },
                    assignments: {
                        include: {
                            user: { select: { id: true, username: true, avatarUrl: true } },
                        },
                    },
                },
                orderBy: [{ priority: 'desc' }, { createdAt: 'desc' }],
                skip,
                take: limit,
            }),
            prisma.task.count({ where }),
        ]);

        return {
            tasks,
            pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
        };
    }
}

export const taskService = new TaskService();
