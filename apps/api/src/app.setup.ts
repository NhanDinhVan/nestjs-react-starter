import { StandardSchemaValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { NestExpressApplication } from '@nestjs/platform-express';
import helmet from 'helmet';

import { ErrorCodeFilter } from '@commons/filters';
import type { Env } from '@configs';

export function setupApp(app: NestExpressApplication): void {
  const config = app.get<ConfigService<Env, true>>(ConfigService);

  app.set('trust proxy', config.get('TRUSTED_PROXY_COUNT', { infer: true }));

  app.setGlobalPrefix('api');
  app.use(helmet());

  app.enableCsrfProtection();

  app.useGlobalPipes(new StandardSchemaValidationPipe());

  app.useGlobalFilters(new ErrorCodeFilter(app.getHttpAdapter()));

  app.enableShutdownHooks();
}
