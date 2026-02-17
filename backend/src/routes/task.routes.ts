import { Router } from 'express';
import { taskController } from '../controllers/task.controller';
import { authenticate } from '../middleware/auth';
import { validate } from '../middleware/validate';
import {
    assignTaskSchema,
    createTaskSchema,
    filterTasksSchema,
    moveTaskSchema,
    updateTaskSchema,
} from '../validators/task.validator';

const router = Router();

router.use(authenticate);

// Tasks scoped to lists
router.get('/lists/:listId/tasks', taskController.getTasksByList);
router.post('/lists/:listId/tasks', validate(createTaskSchema), taskController.createTask);

// Individual task routes
router.get('/tasks/:id', taskController.getTaskById);
router.put('/tasks/:id', validate(updateTaskSchema), taskController.updateTask);
router.delete('/tasks/:id', taskController.deleteTask);
router.put('/tasks/:id/move', validate(moveTaskSchema), taskController.moveTask);

// Task assignments
router.post('/tasks/:id/assign', validate(assignTaskSchema), taskController.assignTask);
router.delete('/tasks/:id/assign/:userId', taskController.unassignTask);

// Task filtering (board-scoped)
router.get('/boards/:boardId/tasks', validate(filterTasksSchema, 'query'), taskController.filterTasks);

export default router;
