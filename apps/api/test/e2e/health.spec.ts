import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { DataSource } from 'typeorm';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

import { createTestApp } from '@test/helpers/create-test-app.js';

describe('Health', () => {
  let app: INestApplication<App>;

  beforeAll(async () => {
    app = await createTestApp();
  });

  afterAll(async () => {
    await app.close();
  });

  it('GET /api/health returns ok', async () => {
    const response = await request(app.getHttpServer()).get('/api/health').expect(200);
    expect(response.body).toEqual({ status: 'ok' });
  });

  it('GET /api/health/ready returns ok when the database answers', async () => {
    const response = await request(app.getHttpServer()).get('/api/health/ready').expect(200);
    expect(response.body).toEqual({ status: 'ok' });
  });

  it('GET /api/health/ready returns 503 when the database fails', async () => {
    app.useLogger(false);
    const query = vi
      .spyOn(app.get(DataSource), 'query')
      .mockRejectedValueOnce(new Error('connect ECONNREFUSED'));

    const response = await request(app.getHttpServer()).get('/api/health/ready').expect(503);

    expect(response.text).not.toContain('ECONNREFUSED');
    query.mockRestore();
  });
});
