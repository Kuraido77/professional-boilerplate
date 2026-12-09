import jwt from 'jsonwebtoken';
import * as bcrypt from 'bcryptjs';
import { AppDataSource } from '../config/data-source';
import { User } from '../entities/User';
import { UnauthorizedError } from '../utils/errors';
import { config } from '../config/env';
import { createLogger } from '../utils/logger';

const logger = createLogger('AuthService');
const userRepository = AppDataSource.getRepository(User);

interface LoginInput {
    email: string;
    password: string;
}

interface TokenPayload {
    userId: number;
    email: string;
    role: string;
}

interface UserProfile {
    id: number;
    name: string;
    email: string;
    role: string;
    isActive: boolean;
    isVerified: boolean;
    createdAt: Date;
}

interface AuthResponse {
    token: string;
    user: {
        id: number;
        email: string;
        name: string;
        role: string;
        isActive: boolean;
        isVerified: boolean;
        createdAt: Date;
    };
}

export class AuthService {
    /**
     * Login user and generate JWT token
     */
    static async login(input: LoginInput): Promise<AuthResponse> {
        const { email, password } = input;

        // 1. Find user by email (include password, role, and createdAt)
        const user = await userRepository.findOne({
            where: { email },
            select: {
                id: true,
                email: true,
                name: true,
                role: true,
                password: true,
                isActive: true,
                isVerified: true,
                createdAt: true,
            },
        });

        if (!user) {
            logger.warn('Login attempt with non-existent email', { email });
            throw new UnauthorizedError('Invalid email or password');
        }

        // Check if email is verified
        if (!user.isVerified) {
            logger.warn('Login attempt for unverified account', { email });
            throw new UnauthorizedError(
                'Please verify your email address before logging in. Check your inbox for the verification link.'
            );
        }

        // 2. Check if user is active
        if (!user.isActive) {
            logger.warn('Login attempt for inactive account', { email });
            throw new UnauthorizedError('Account is deactivated');
        }

        // 3. Compare passwords with bcryptjs
        const isPasswordValid = await bcrypt.compare(password, user.password);

        if (!isPasswordValid) {
            logger.warn('Login attempt with wrong password', { email });
            throw new UnauthorizedError('Invalid email or password');
        }

        // 3.5 Promote first account to Admin if no Admin exists in the database yet
        const adminCount = await userRepository.count({ where: { role: 'Admin' } });
        if (adminCount === 0) {
            user.role = 'Admin';
            await userRepository.save(user);
            logger.info('Promoted first account to Admin', { userId: user.id, email });
        }

        const userRole = user.role || 'User';

        // 4. Generate JWT token (include role for adminMiddleware & taskController)
        const tokenPayload: TokenPayload = {
            userId: user.id,
            email: user.email,
            role: userRole,
        };

        const token = jwt.sign(tokenPayload, config.jwt.secret, {
            expiresIn: config.jwt.expiresIn as jwt.SignOptions['expiresIn'],
        });

        logger.info('User logged in successfully', { userId: user.id, email, role: userRole });

        // 5. Return token and full user data (without password)
        return {
            token,
            user: {
                id: user.id,
                email: user.email,
                name: user.name,
                role: userRole,
                isActive: user.isActive,
                isVerified: user.isVerified,
                createdAt: user.createdAt,
            },
        };
    }

    /**
     * Verify JWT token and return decoded payload
     */
    static async verifyToken(token: string): Promise<TokenPayload> {
        try {
            const decoded = jwt.verify(token, config.jwt.secret) as TokenPayload;
            return decoded;
        } catch (error) {
            if (error instanceof Error) {
                if (error.name === 'TokenExpiredError') {
                    throw new UnauthorizedError('Token has expired');
                }
                if (error.name === 'JsonWebTokenError') {
                    throw new UnauthorizedError('Invalid token');
                }
            }
            throw new UnauthorizedError('Authentication failed');
        }
    }

    /**
     * Get user from token (useful for getting full user data)
     */
    static async getUserFromToken(token: string): Promise<UserProfile> {
        const decoded = await this.verifyToken(token);

        const user = await userRepository.findOne({
            where: { id: decoded.userId },
            select: {
                id: true,
                email: true,
                name: true,
                role: true,
                isActive: true,
                createdAt: true,
                isVerified: true,
            },
        });

        if (!user) {
            throw new UnauthorizedError('User not found');
        }

        if (!user.isActive) {
            throw new UnauthorizedError('Account is deactivated');
        }

        return {
            id: user.id,
            name: user.name,
            email: user.email,
            role: user.role || 'User',
            isActive: user.isActive,
            isVerified: user.isVerified,
            createdAt: user.createdAt,
        };
    }
}