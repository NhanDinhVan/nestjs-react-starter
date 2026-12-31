import { useQuery, useQueryClient } from '@tanstack/react-query';

import { ERROR_CODE, type UserResponse, userResponseSchema } from '@base/contracts';
import { ApiError, fetchFromApi } from '@shared/api';

const CURRENT_USER_KEY = 'current-user';

export function useCurrentUser() {
  return useQuery({ queryKey: [CURRENT_USER_KEY], queryFn: fetchCurrentUser });
}

export function useSetCurrentUser() {
  const queryClient = useQueryClient();

  return async (user: UserResponse | null): Promise<void> => {
    // A request that is still running would overwrite the new User with the old one.
    await queryClient.cancelQueries({ queryKey: [CURRENT_USER_KEY] });

    // Everything else that was loaded belongs to the previous User.
    queryClient.removeQueries({ predicate: ({ queryKey }) => queryKey[0] !== CURRENT_USER_KEY });

    queryClient.setQueryData([CURRENT_USER_KEY], user);
  };
}

async function fetchCurrentUser(): Promise<UserResponse | null> {
  try {
    return await fetchFromApi('/auth/me', userResponseSchema);
  } catch (error) {
    if (error instanceof ApiError && error.code === ERROR_CODE.NOT_LOGGED_IN) {
      return null;
    }

    throw error;
  }
}
