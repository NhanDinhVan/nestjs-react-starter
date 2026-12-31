import { useMutation } from '@tanstack/react-query';

import { useSetCurrentUser } from '@entities/user';
import { noContentSchema, postToApi } from '@shared/api';

export function useLogout() {
  const setCurrentUser = useSetCurrentUser();

  return useMutation({
    mutationFn: () => postToApi('/auth/logout', noContentSchema),
    onSuccess: () => setCurrentUser(null),
  });
}
