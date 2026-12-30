import { Controller, Get } from '@nestjs/common';

import { HealthService } from './health.service.js';

@Controller('health')
export class HealthController {
  constructor(private readonly healthService: HealthService) {}

  /** Liveness: the process is running. Does not check dependencies. */
  @Get()
  check() {
    return { status: 'ok' };
  }

  /** Readiness: the API can serve requests, including database access. */
  @Get('ready')
  async ready() {
    await this.healthService.assertReady();
    return { status: 'ok' };
  }
}
