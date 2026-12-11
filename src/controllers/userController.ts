import { Request, Response } from 'express';
import { UserService } from '../services/userService';
import { AppDataSource } from '../config/data-source';
import { User } from '../entities/User';
import { sendSuccess, sendCreated, sendNoContent, sendPaginated, createPaginationMeta } from '../utils/response';
import { createLogger } from '../utils/logger';

const logger = createLogger('UserController');

export class UserController {
    static async getAll(req: Request, res: Response) {
        const { page = 1, limit = 10, sort = 'createdAt', order = 'DESC' } = req.query;

        const [users, total] = await UserService.findAll({
            page: Number(page),
            limit: Number(limit),
            sort: sort as string,
            order: order as 'ASC' | 'DESC',
        });

        const meta = createPaginationMeta(total, Number(page), Number(limit));

        logger.info('Users retrieved', { count: total, page, limit });
        sendPaginated(res, users, meta);
    }

    static async getById(req: Request, res: Response) {
        const id = Number(req.params.id);
        const user = await UserService.findById(id);

        logger.info('User retrieved', { userId: id });
        sendSuccess(res, user);
    }

    static async create(req: Request, res: Response) {
        const normalizedRole = req.body.role === 'Admin' ? 'Admin' : 'User';
        const user = await UserService.create({
            ...req.body,
            role: normalizedRole,
        });

        logger.info('User created', { userId: user.id, email: user.email, role: user.role });
        sendCreated(res, user, 'User created successfully');
    }

    static async update(req: Request, res: Response) {
        const id = Number(req.params.id);
        const user = await UserService.update(id, req.body);

        logger.info('User updated', { userId: id });
        sendSuccess(res, user, 'User updated successfully');
    }

    static async delete(req: Request, res: Response) {
        const id = Number(req.params.id);
        await UserService.delete(id);

        logger.info('User deleted', { userId: id });
        sendNoContent(res);
    }

    static async updateRole(req: Request, res: Response) {
        const id = Number(req.params.id);
        const { role } = req.body;

        if (!['Admin', 'User'].includes(role)) {
            return res.status(400).json({ message: 'Invalid role. Must be Admin or User.' });
        }

        const userRepository = AppDataSource.getRepository(User);
        const user = await userRepository.findOne({ where: { id } });

        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }

        user.role = role;
        await userRepository.save(user);

        return res.json({
            message: `Updated ${user.name}'s role to ${role}.`,
            data: {
                id: user.id,
                name: user.name,
                email: user.email,
                role: user.role,
                age: user.age,
                gender: user.gender,
                isActive: user.isActive,
                isVerified: user.isVerified,
                createdAt: user.createdAt,
            },
        });
    }

    static async updateStatus(req: Request, res: Response) {
        const id = Number(req.params.id);
        const { isActive } = req.body;

        const userRepository = AppDataSource.getRepository(User);
        const user = await userRepository.findOne({ where: { id } });

        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }

        user.isActive = typeof isActive === 'boolean' ? isActive : !user.isActive;
        await userRepository.save(user);

        return res.json({
            message: `${user.isActive ? 'Enabled' : 'Disabled'} ${user.name}.`,
            data: {
                id: user.id,
                name: user.name,
                email: user.email,
                role: user.role,
                age: user.age,
                gender: user.gender,
                isActive: user.isActive,
                isVerified: user.isVerified,
                createdAt: user.createdAt,
            },
        });
    }
}