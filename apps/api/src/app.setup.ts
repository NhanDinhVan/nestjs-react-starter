import type { INestApplication } from '@nestjs/common';
import helmet from 'helmet';

/** Settings shared by the real server and the e2e tests, so both behave the same. */
export function setupApp(app: INestApplication): void {
  app.setGlobalPrefix('api');
  app.use(helmet());
  app.enableShutdownHooks();
}
