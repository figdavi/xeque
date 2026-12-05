import { makeAuthenticate } from '@infrastructure/http/middlewares/authenticate';
import { tokenService } from '@main/factories/repositories';

// Middleware de autenticação já ligado ao serviço de JWT da aplicação
export const authenticate = makeAuthenticate(tokenService);
