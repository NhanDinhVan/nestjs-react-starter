import { join } from 'node:path';

import { DataSource } from 'typeorm';

import { configs } from '@configs';
import { buildDatabaseOptions } from './database.options.js';

export default new DataSource({
  ...buildDatabaseOptions(configs.DATABASE_URL),
  migrations: [join(import.meta.dirname, 'migrations/*.js')],
});
