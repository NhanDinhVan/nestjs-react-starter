import { z, type ZodType } from 'zod';

import { errorResponseSchema } from '@base/contracts';
import { ApiError } from './api-error';

export const noContentSchema = z.void();

export function fetchFromApi<T>(path: string, responseSchema: ZodType<T>): Promise<T> {
  return requestApi(path, responseSchema);
}

export function postToApi<T>(path: string, responseSchema: ZodType<T>, body?: object): Promise<T> {
  return requestApi(path, responseSchema, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
}

async function requestApi<T>(
  path: string,
  responseSchema: ZodType<T>,
  options?: RequestInit,
): Promise<T> {
  const response = await fetch(`/api${path}`, options);

  if (!response.ok) {
    throw await convertResponseToApiError(response);
  }

  const text = await response.text();

  return responseSchema.parse(text ? JSON.parse(text) : undefined);
}

async function convertResponseToApiError(response: Response): Promise<ApiError> {
  // A proxy in front of the API can answer with a body that is not ours, or with none.
  const body = await response.json().catch(() => undefined);
  const { data } = errorResponseSchema.safeParse(body);

  return new ApiError(
    response.status,
    String(data?.message ?? `Request failed with status ${response.status}`),
    data?.code,
  );
}
