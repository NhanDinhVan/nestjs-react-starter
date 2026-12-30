import { type INestApplication, StandardSchemaValidationPipe } from '@nestjs/common';
import helmet from 'helmet';

import { ErrorCodeFilter } from '@commons/filters';

export function setupApp(app: INestApplication): void {
  app.setGlobalPrefix('api');
  app.use(helmet());

  app.enableCsrfProtection();

  app.useGlobalPipes(new StandardSchemaValidationPipe());

  app.useGlobalFilters(new ErrorCodeFilter(app.getHttpAdapter()));

  app.enableShutdownHooks();
}
