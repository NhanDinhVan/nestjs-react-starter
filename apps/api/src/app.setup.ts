import { StandardSchemaValidationPipe } from '@nestjs/common';
import type { NestExpressApplication } from '@nestjs/platform-express';
import helmet from 'helmet';

import { ErrorCodeFilter } from '@commons/filters';
import { configs } from '@configs';

export function setupApp(app: NestExpressApplication): void {
  app.set('trust proxy', configs.TRUSTED_PROXY_COUNT);

  app.setGlobalPrefix('api');
  app.use(helmet());

  app.enableCsrfProtection();

  app.useGlobalPipes(new StandardSchemaValidationPipe());

  app.useGlobalFilters(new ErrorCodeFilter(app.getHttpAdapter()));

  app.enableShutdownHooks();
}
