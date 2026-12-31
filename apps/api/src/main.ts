import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';

import { configs } from '@configs';
import { AppModule } from './app.module.js';
import { setupApp } from './app.setup.js';

const app = await NestFactory.create<NestExpressApplication>(AppModule);

setupApp(app);

await app.listen(configs.PORT);
