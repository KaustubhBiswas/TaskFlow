import { NextFunction, Request, Response } from 'express';
import { activityService } from '../services/activity.service';

export class ActivityController {
    async getBoardActivities(req: Request, res: Response, next: NextFunction) {
        try {
            const id = req.params.id as string;
            const page = parseInt(req.query.page as string) || 1;
            const limit = parseInt(req.query.limit as string) || 20;

            const result = await activityService.getBoardActivities(
                id,
                req.user!.userId,
                page,
                limit
            );

            res.json({ success: true, data: result });
        } catch (error) {
            next(error);
        }
    }
}

export const activityController = new ActivityController();
