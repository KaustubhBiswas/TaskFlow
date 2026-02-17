import { ActionType, EntityType } from '@prisma/client';
import prisma from '../config/database';
import { boardService } from './board.service';

export class ActivityService {
    async logActivity(
        boardId: string,
        userId: string,
        entityType: EntityType,
        entityId: string,
        action: ActionType,
        metadata?: Record<string, any>
    ) {
        const activity = await prisma.activityLog.create({
            data: {
                boardId,
                userId,
                entityType,
                entityId,
                action,
                metadata: metadata || {},
            },
            include: {
                user: {
                    select: { id: true, username: true, avatarUrl: true },
                },
            },
        });

        return activity;
    }

    async getBoardActivities(boardId: string, userId: string, page = 1, limit = 20) {
        await boardService.checkMembership(boardId, userId);

        const skip = (page - 1) * limit;

        const [activities, total] = await Promise.all([
            prisma.activityLog.findMany({
                where: { boardId },
                include: {
                    user: {
                        select: { id: true, username: true, avatarUrl: true },
                    },
                },
                orderBy: { createdAt: 'desc' },
                skip,
                take: limit,
            }),
            prisma.activityLog.count({ where: { boardId } }),
        ]);

        return {
            activities,
            pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
        };
    }
}

export const activityService = new ActivityService();
