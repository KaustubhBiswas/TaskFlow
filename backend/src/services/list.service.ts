import prisma from '../config/database';
import { NotFoundError } from '../utils/errors';
import { boardService } from './board.service';

export class ListService {
    async getListsByBoard(boardId: string, userId: string) {
        await boardService.checkMembership(boardId, userId);

        const lists = await prisma.list.findMany({
            where: { boardId },
            orderBy: { position: 'asc' },
            include: {
                tasks: {
                    orderBy: { position: 'asc' },
                    include: {
                        creator: {
                            select: { id: true, username: true, avatarUrl: true },
                        },
                        assignments: {
                            include: {
                                user: {
                                    select: { id: true, username: true, avatarUrl: true },
                                },
                            },
                        },
                    },
                },
                _count: { select: { tasks: true } },
            },
        });

        return lists;
    }

    async createList(boardId: string, userId: string, title: string, position?: number) {
        await boardService.checkMembership(boardId, userId);

        // If no position provided, put it at the end
        if (position === undefined) {
            const lastList = await prisma.list.findFirst({
                where: { boardId },
                orderBy: { position: 'desc' },
            });
            position = lastList ? lastList.position + 1 : 0;
        } else {
            // Shift existing lists at or after this position
            await prisma.list.updateMany({
                where: { boardId, position: { gte: position } },
                data: { position: { increment: 1 } },
            });
        }

        const list = await prisma.list.create({
            data: { boardId, title, position },
            include: {
                tasks: true,
                _count: { select: { tasks: true } },
            },
        });

        return list;
    }

    async updateList(listId: string, userId: string, title: string) {
        const list = await prisma.list.findUnique({ where: { id: listId } });
        if (!list) throw new NotFoundError('List not found');

        await boardService.checkMembership(list.boardId, userId);

        const updatedList = await prisma.list.update({
            where: { id: listId },
            data: { title },
        });

        return updatedList;
    }

    async deleteList(listId: string, userId: string) {
        const list = await prisma.list.findUnique({ where: { id: listId } });
        if (!list) throw new NotFoundError('List not found');

        await boardService.checkMembership(list.boardId, userId);

        // Delete the list (tasks cascade)
        await prisma.list.delete({ where: { id: listId } });

        // Re-normalize positions
        const remainingLists = await prisma.list.findMany({
            where: { boardId: list.boardId },
            orderBy: { position: 'asc' },
        });

        for (let i = 0; i < remainingLists.length; i++) {
            if (remainingLists[i].position !== i) {
                await prisma.list.update({
                    where: { id: remainingLists[i].id },
                    data: { position: i },
                });
            }
        }

        return { message: 'List deleted successfully', boardId: list.boardId };
    }

    async reorderList(listId: string, userId: string, newPosition: number) {
        const list = await prisma.list.findUnique({ where: { id: listId } });
        if (!list) throw new NotFoundError('List not found');

        await boardService.checkMembership(list.boardId, userId);

        const oldPosition = list.position;
        if (oldPosition === newPosition) return list;

        // Shift other lists
        if (newPosition > oldPosition) {
            await prisma.list.updateMany({
                where: {
                    boardId: list.boardId,
                    position: { gt: oldPosition, lte: newPosition },
                },
                data: { position: { decrement: 1 } },
            });
        } else {
            await prisma.list.updateMany({
                where: {
                    boardId: list.boardId,
                    position: { gte: newPosition, lt: oldPosition },
                },
                data: { position: { increment: 1 } },
            });
        }

        const updatedList = await prisma.list.update({
            where: { id: listId },
            data: { position: newPosition },
        });

        return updatedList;
    }

    // Helper to get board ID from list
    async getBoardIdFromList(listId: string): Promise<string> {
        const list = await prisma.list.findUnique({ where: { id: listId } });
        if (!list) throw new NotFoundError('List not found');
        return list.boardId;
    }
}

export const listService = new ListService();
