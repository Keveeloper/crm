import 'dotenv/config';
import { DataSource } from 'typeorm';
import { typeOrmOptions } from './typeorm.config.js';

/** Usado por el CLI de TypeORM (npm run migration:*). */
export default new DataSource(typeOrmOptions(process.env));
