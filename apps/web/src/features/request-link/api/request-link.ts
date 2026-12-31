import { useMutation } from '@tanstack/react-query';

import type { ForgotPasswordRequest, RegisterRequest } from '@base/contracts';
import { noContentSchema, postToApi } from '@shared/api';

export type RequestLinkPath = '/auth/register' | '/auth/forgot-password';

export function useRequestLink(path: RequestLinkPath) {
  return useMutation({
    mutationFn: (request: RegisterRequest | ForgotPasswordRequest) =>
      postToApi(path, noContentSchema, request),
  });
}
