import { Router } from 'express';
import { activityController } from '../controllers/activity.controller';
import { boardController } from '../controllers/board.controller';
import { authenticate } from '../middleware/auth';
import { validate } from '../middleware/validate';
import {
    addMemberSchema,
    createBoardSchema,
    searchBoardsSchema,
    updateBoardSchema,
    updateMemberRoleSchema,
} from '../validators/board.validator';

const router = Router();

// All board routes require authentication
router.use(authenticate);

// Board CRUD
router.get('/', boardController.getUserBoards);
router.post('/', validate(createBoardSchema), boardController.createBoard);
router.get('/search', validate(searchBoardsSchema, 'query'), boardController.searchBoards);
router.get('/:id', boardController.getBoardById);
router.put('/:id', validate(updateBoardSchema), boardController.updateBoard);
router.delete('/:id', boardController.deleteBoard);

// Board members
router.post('/:id/members', validate(addMemberSchema), boardController.addMember);
router.delete('/:id/members/:userId', boardController.removeMember);
router.put('/:id/members/:userId/role', validate(updateMemberRoleSchema), boardController.updateMemberRole);

// Board activities
router.get('/:id/activities', activityController.getBoardActivities);

export default router;
