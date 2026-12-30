import { z } from 'zod';

import { ERROR_CODE } from '../enums/index.js';

export const errorCodeSchema = z.enum(ERROR_CODE);

export const errorResponseSchema = z.object({
  statusCode: z.number().int(),
  message: z.union([z.string(), z.array(z.string())]),
  error: z.string().optional(),
  code: errorCodeSchema.optional(),
});

export type ErrorResponse = z.infer<typeof errorResponseSchema>;
