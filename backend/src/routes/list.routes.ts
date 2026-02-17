import { Router } from 'express';
import { listController } from '../controllers/list.controller';
import { authenticate } from '../middleware/auth';
import { validate } from '../middleware/validate';
import { createListSchema, reorderListSchema, updateListSchema } from '../validators/list.validator';

const router = Router();

router.use(authenticate);

// List routes (board-scoped)
router.get('/boards/:boardId/lists', listController.getListsByBoard);
router.post('/boards/:boardId/lists', validate(createListSchema), listController.createList);

// Individual list routes
router.put('/lists/:id', validate(updateListSchema), listController.updateList);
router.delete('/lists/:id', listController.deleteList);
router.put('/lists/:id/position', validate(reorderListSchema), listController.reorderList);

export default router;
