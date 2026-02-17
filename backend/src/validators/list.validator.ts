import Joi from 'joi';

export const createListSchema = Joi.object({
    title: Joi.string().min(1).max(100).required(),
    position: Joi.number().integer().min(0).optional(),
});

export const updateListSchema = Joi.object({
    title: Joi.string().min(1).max(100).optional(),
});

export const reorderListSchema = Joi.object({
    position: Joi.number().integer().min(0).required(),
});
