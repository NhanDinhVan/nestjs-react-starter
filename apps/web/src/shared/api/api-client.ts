import type { ZodType } from 'zod';

import { errorResponseSchema } from '@base/contracts';
import { ApiError } from './api-error';

export async function fetchFromApi<T>(path: string, responseSchema: ZodType<T>): Promise<T> {
  const response = await fetch(`/api${path}`);

  if (!response.ok) {
    throw await convertResponseToApiError(response);
  }

  return responseSchema.parse(await response.json());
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
