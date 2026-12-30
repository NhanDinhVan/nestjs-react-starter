import { z } from 'zod';

/** Clients decide what to do from the code. The message is for people and may change. */
export const errorCodeSchema = z.enum([
  'INVALID_INPUT',
  'INVALID_CREDENTIALS',
  'NOT_LOGGED_IN',
  'INVALID_LINK',
  'CROSS_ORIGIN_REFUSED',
  'TOO_MANY_REQUESTS',
]);

export const errorResponseSchema = z.object({
  statusCode: z.number().int(),
  message: z.union([z.string(), z.array(z.string())]),
  error: z.string().optional(),
  /** Missing on errors that need no special handling, such as an unknown route. */
  code: errorCodeSchema.optional(),
});

export type ErrorCode = z.infer<typeof errorCodeSchema>;
export type ErrorResponse = z.infer<typeof errorResponseSchema>;
