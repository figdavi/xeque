import { Router } from 'express';
import { makeAuthController } from '@main/factories/make-auth-controller.factory';
import { validate } from '@infrastructure/http/middlewares/validate';
import { authRateLimit } from '@infrastructure/http/middlewares/rate-limit';
import {
    loginBody,
    refreshTokenBody,
    registerBody,
} from '@infrastructure/http/validation/schemas';

// Rotas públicas, mas com limite rígido de requisições (força bruta)
export const authRoutes = Router();
const authController = makeAuthController();

authRoutes.post(
    '/register',
    authRateLimit,
    validate({ body: registerBody }),
    (req, res) => {
        return authController.register(req, res);
    },
);

authRoutes.post(
    '/login',
    authRateLimit,
    validate({ body: loginBody }),
    (req, res) => {
        return authController.login(req, res);
    },
);

authRoutes.post(
    '/refresh',
    authRateLimit,
    validate({ body: refreshTokenBody }),
    (req, res) => {
        return authController.refresh(req, res);
    },
);

authRoutes.post('/logout', validate({ body: refreshTokenBody }), (req, res) => {
    return authController.logout(req, res);
});
