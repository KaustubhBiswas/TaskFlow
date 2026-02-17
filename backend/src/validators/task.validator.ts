import Joi from 'joi';

export const createTaskSchema = Joi.object({
    title: Joi.string().min(1).max(200).required(),
    description: Joi.string().max(2000).allow(null, '').optional(),
    position: Joi.number().integer().min(0).optional(),
    dueDate: Joi.date().iso().allow(null).optional(),
    priority: Joi.string().valid('LOW', 'MEDIUM', 'HIGH').default('MEDIUM'),
});

export const updateTaskSchema = Joi.object({
    title: Joi.string().min(1).max(200).optional(),
    description: Joi.string().max(2000).allow(null, '').optional(),
    dueDate: Joi.date().iso().allow(null).optional(),
    priority: Joi.string().valid('LOW', 'MEDIUM', 'HIGH').optional(),
});

export const moveTaskSchema = Joi.object({
    targetListId: Joi.string().uuid().required(),
    position: Joi.number().integer().min(0).required(),
});

export const assignTaskSchema = Joi.object({
    userId: Joi.string().uuid().required(),
});

export const filterTasksSchema = Joi.object({
    assigneeId: Joi.string().uuid().optional(),
    priority: Joi.string().valid('LOW', 'MEDIUM', 'HIGH').optional(),
    dueBefore: Joi.date().iso().optional(),
    dueAfter: Joi.date().iso().optional(),
    search: Joi.string().max(100).optional(),
    page: Joi.number().integer().min(1).default(1),
    limit: Joi.number().integer().min(1).max(50).default(20),
});
