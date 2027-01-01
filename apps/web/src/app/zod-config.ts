import { z } from 'zod';

// Zod would try to generate code, which the security headers in production forbid. It decides when
// a schema is created, so main.tsx has to import this file first.
z.config({ jitless: true });
