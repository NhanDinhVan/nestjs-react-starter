import { useMutation } from '@tanstack/react-query';

import { type LoginRequest, userResponseSchema } from '@base/contracts';
import { useSetCurrentUser } from '@entities/user';
import { postToApi } from '@shared/api';

export function useLogin() {
  const setCurrentUser = useSetCurrentUser();

  return useMutation({
    mutationFn: (request: LoginRequest) => postToApi('/auth/login', userResponseSchema, request),
    onSuccess: setCurrentUser,
  });
}
