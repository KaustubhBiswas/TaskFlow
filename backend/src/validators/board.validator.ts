import Joi from 'joi';

export const createBoardSchema = Joi.object({
    title: Joi.string().min(1).max(100).required(),
    description: Joi.string().max(500).allow(null, '').optional(),
});

export const updateBoardSchema = Joi.object({
    title: Joi.string().min(1).max(100).optional(),
    description: Joi.string().max(500).allow(null, '').optional(),
});

export const addMemberSchema = Joi.object({
    email: Joi.string().email().required(),
    role: Joi.string().valid('ADMIN', 'MEMBER').default('MEMBER'),
});

export const updateMemberRoleSchema = Joi.object({
    role: Joi.string().valid('ADMIN', 'MEMBER').required(),
});

export const searchBoardsSchema = Joi.object({
    q: Joi.string().min(1).max(100).required(),
    page: Joi.number().integer().min(1).default(1),
    limit: Joi.number().integer().min(1).max(50).default(10),
});
