import express from 'express';
import healthRouter from './health/health.route.js';
import { container } from 'tsyringe';
import { HttpLogger } from '../infrastructure/observability/logger/http.logger.js';
import { RequestContextMiddleware } from '../infrastructure/observability/request-context/request-context.middleware.js';
import { ErrorHandlerMiddleware } from './middleware/error-handle.middleware.js';
import { registerSecurity } from '../infrastructure/security/security.js';

export const app = express();

registerSecurity(app);

const requestContextMiddleware = container.resolve(RequestContextMiddleware);
app.use(requestContextMiddleware.handle);

const httpLogger = container.resolve(HttpLogger);
app.use(httpLogger.middleware);

app.use(healthRouter);

import identityRouter from '../modules/identity/presentation/routes/identity.routes.js';

app.use('/api/v1/identity', identityRouter);

const errorHandler = container.resolve(ErrorHandlerMiddleware);
app.use(errorHandler.handle);
