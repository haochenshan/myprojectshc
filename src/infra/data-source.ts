import { DataSource } from 'typeorm';
import { BorrowRequest } from '../entities/BorrowRequest';
import { Device } from '../entities/Device';

export function createDataSource(database = ':memory:'): DataSource {
  return new DataSource({
    type: 'better-sqlite3',
    database,
    entities: [Device, BorrowRequest],
    synchronize: true,
    dropSchema: false,
  });
}
