import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';

import type { Env } from '@configs';
import { AppModule } from './app.module.js';
import { setupApp } from './app.setup.js';

const app = await NestFactory.create<NestExpressApplication>(AppModule);

setupApp(app);

const config = app.get<ConfigService<Env, true>>(ConfigService);

await app.listen(config.get('PORT', { infer: true }));
