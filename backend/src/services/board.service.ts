import { BoardRole } from '@prisma/client';
import prisma from '../config/database';
import { BadRequestError, ConflictError, ForbiddenError, NotFoundError } from '../utils/errors';

export class BoardService {
    async getUserBoards(userId: string, page = 1, limit = 10) {
        const skip = (page - 1) * limit;

        const [boards, total] = await Promise.all([
            prisma.board.findMany({
                where: {
                    members: {
                        some: { userId },
                    },
                },
                include: {
                    owner: {
                        select: { id: true, username: true, avatarUrl: true },
                    },
                    members: {
                        include: {
                            user: {
                                select: { id: true, username: true, avatarUrl: true },
                            },
                        },
                    },
                    _count: {
                        select: { lists: true },
                    },
                },
                orderBy: { updatedAt: 'desc' },
                skip,
                take: limit,
            }),
            prisma.board.count({
                where: {
                    members: {
                        some: { userId },
                    },
                },
            }),
        ]);

        return {
            boards,
            pagination: {
                page,
                limit,
                total,
                totalPages: Math.ceil(total / limit),
            },
        };
    }

    async createBoard(title: string, description: string | null, userId: string) {
        const board = await prisma.board.create({
            data: {
                title,
                description,
                ownerId: userId,
                members: {
                    create: {
                        userId,
                        role: BoardRole.OWNER,
                    },
                },
            },
            include: {
                owner: {
                    select: { id: true, username: true, avatarUrl: true },
                },
                members: {
                    include: {
                        user: {
                            select: { id: true, username: true, avatarUrl: true },
                        },
                    },
                },
            },
        });

        return board;
    }

    async getBoardById(boardId: string, userId: string) {
        const board = await prisma.board.findUnique({
            where: { id: boardId },
            include: {
                owner: {
                    select: { id: true, username: true, avatarUrl: true },
                },
                members: {
                    include: {
                        user: {
                            select: { id: true, username: true, avatarUrl: true, email: true },
                        },
                    },
                },
                lists: {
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
                    },
                },
            },
        });

        if (!board) {
            throw new NotFoundError('Board not found');
        }

        // Check membership
        await this.checkMembership(boardId, userId);

        return board;
    }

    async updateBoard(boardId: string, userId: string, data: { title?: string; description?: string | null }) {
        await this.checkAdminAccess(boardId, userId);

        const board = await prisma.board.update({
            where: { id: boardId },
            data,
            include: {
                owner: {
                    select: { id: true, username: true, avatarUrl: true },
                },
            },
        });

        return board;
    }

    async deleteBoard(boardId: string, userId: string) {
        const board = await prisma.board.findUnique({
            where: { id: boardId },
        });

        if (!board) {
            throw new NotFoundError('Board not found');
        }

        if (board.ownerId !== userId) {
            throw new ForbiddenError('Only the board owner can delete the board');
        }

        await prisma.board.delete({ where: { id: boardId } });
        return { message: 'Board deleted successfully' };
    }

    async searchBoards(userId: string, query: string, page = 1, limit = 10) {
        const skip = (page - 1) * limit;

        const [boards, total] = await Promise.all([
            prisma.board.findMany({
                where: {
                    members: { some: { userId } },
                    OR: [
                        { title: { contains: query, mode: 'insensitive' } },
                        { description: { contains: query, mode: 'insensitive' } },
                    ],
                },
                include: {
                    owner: {
                        select: { id: true, username: true, avatarUrl: true },
                    },
                    _count: { select: { lists: true } },
                },
                orderBy: { updatedAt: 'desc' },
                skip,
                take: limit,
            }),
            prisma.board.count({
                where: {
                    members: { some: { userId } },
                    OR: [
                        { title: { contains: query, mode: 'insensitive' } },
                        { description: { contains: query, mode: 'insensitive' } },
                    ],
                },
            }),
        ]);

        return {
            boards,
            pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
        };
    }

    async addMember(boardId: string, inviterId: string, email: string, role: BoardRole) {
        await this.checkAdminAccess(boardId, inviterId);

        const user = await prisma.user.findUnique({ where: { email } });
        if (!user) {
            throw new NotFoundError('User not found with this email');
        }

        // Check if already a member
        const existingMember = await prisma.boardMember.findUnique({
            where: { boardId_userId: { boardId, userId: user.id } },
        });
        if (existingMember) {
            throw new ConflictError('User is already a member of this board');
        }

        // Cannot add as OWNER
        if (role === BoardRole.OWNER) {
            throw new BadRequestError('Cannot add a member as OWNER');
        }

        const member = await prisma.boardMember.create({
            data: { boardId, userId: user.id, role },
            include: {
                user: {
                    select: { id: true, username: true, avatarUrl: true, email: true },
                },
            },
        });

        return member;
    }

    async removeMember(boardId: string, removerId: string, targetUserId: string) {
        await this.checkAdminAccess(boardId, removerId);

        const board = await prisma.board.findUnique({ where: { id: boardId } });
        if (!board) throw new NotFoundError('Board not found');
        if (board.ownerId === targetUserId) {
            throw new ForbiddenError('Cannot remove the board owner');
        }

        await prisma.boardMember.delete({
            where: { boardId_userId: { boardId, userId: targetUserId } },
        });

        return { message: 'Member removed successfully' };
    }

    async updateMemberRole(boardId: string, updaterId: string, targetUserId: string, role: BoardRole) {
        const board = await prisma.board.findUnique({ where: { id: boardId } });
        if (!board) throw new NotFoundError('Board not found');
        if (board.ownerId !== updaterId) {
            throw new ForbiddenError('Only the board owner can change roles');
        }
        if (board.ownerId === targetUserId) {
            throw new ForbiddenError('Cannot change the owner role');
        }
        if (role === BoardRole.OWNER) {
            throw new BadRequestError('Cannot assign OWNER role');
        }

        const member = await prisma.boardMember.update({
            where: { boardId_userId: { boardId, userId: targetUserId } },
            data: { role },
            include: {
                user: {
                    select: { id: true, username: true, avatarUrl: true },
                },
            },
        });

        return member;
    }

    // Helper: Check if user is a member of the board
    async checkMembership(boardId: string, userId: string) {
        const member = await prisma.boardMember.findUnique({
            where: { boardId_userId: { boardId, userId } },
        });

        if (!member) {
            throw new ForbiddenError('You are not a member of this board');
        }

        return member;
    }

    // Helper: Check if user is an admin or owner
    async checkAdminAccess(boardId: string, userId: string) {
        const member = await this.checkMembership(boardId, userId);

        if (member.role !== BoardRole.OWNER && member.role !== BoardRole.ADMIN) {
            throw new ForbiddenError('You need admin or owner access for this action');
        }

        return member;
    }
}

export const boardService = new BoardService();
