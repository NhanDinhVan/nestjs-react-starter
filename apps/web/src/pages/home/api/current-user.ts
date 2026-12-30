import { useQuery } from '@tanstack/react-query';

import { ERROR_CODE, type UserResponse, userResponseSchema } from '@base/contracts';
import { ApiError, fetchFromApi } from '@shared/api';

export function useCurrentUser() {
  return useQuery({ queryKey: ['current-user'], queryFn: fetchCurrentUser });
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
