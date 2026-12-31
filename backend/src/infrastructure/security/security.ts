import { Express } from 'express';
import { helmetMiddleware } from './helmet.js';
import { bodyParserMiddleware } from './body-parser.js';
import { cookieParserMiddleware } from './cookies.js';
import { corsMiddleware } from './cors.js';
import { globalRateLimiter } from './rate-limter.js';
// import { timeoutMiddleware } from './timeout.js';

export const registerSecurity = (app: Express) => {
  app.set('trust-proxy', 1);

  app.use(helmetMiddleware);
  app.use(bodyParserMiddleware);
  app.use(cookieParserMiddleware);
  app.use(corsMiddleware);
  app.use(globalRateLimiter)
  // app.use(timeoutMiddleware);
};
