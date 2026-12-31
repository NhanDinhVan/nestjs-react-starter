import { useMutation } from '@tanstack/react-query';

import { type SetPasswordRequest, userResponseSchema } from '@base/contracts';
import { useSetCurrentUser } from '@entities/user';
import { postToApi } from '@shared/api';

export function useSetPassword() {
  const setCurrentUser = useSetCurrentUser();

  return useMutation({
    mutationFn: (request: SetPasswordRequest) =>
      postToApi('/auth/set-password', userResponseSchema, request),
    onSuccess: setCurrentUser,
  });
}
