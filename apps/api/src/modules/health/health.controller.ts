import { Controller, Get } from '@nestjs/common';
import { Public } from '@nestjs/authentication';

import type { HealthResponse } from '@commons/interfaces';
import { HealthService } from './health.service.js';

@Public()
@Controller('health')
export class HealthController {
  constructor(private readonly healthService: HealthService) {}

  @Get()
  getLiveness(): HealthResponse {
    return this.healthService.getLiveness();
  }

  @Get('ready')
  getReadiness(): Promise<HealthResponse> {
    return this.healthService.getReadiness();
  }
}
