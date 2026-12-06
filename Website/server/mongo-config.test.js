import { afterEach, describe, expect, it, vi } from 'vitest';
import { getMongoConnectOptions, getMongoDbName } from './mongo-config.js';

afterEach(() => {
  vi.unstubAllEnvs();
});

describe('MongoDB configuration', () => {
  it('uses pcmax when no database name is configured', () => {
    vi.stubEnv('MONGODB_DB_NAME', '');

    expect(getMongoDbName()).toBe('pcmax');
    expect(getMongoConnectOptions()).toEqual({ dbName: 'pcmax' });
  });

  it('uses the configured database name', () => {
    vi.stubEnv('MONGODB_DB_NAME', 'catalog');

    expect(getMongoDbName()).toBe('catalog');
    expect(getMongoConnectOptions()).toEqual({ dbName: 'catalog' });
  });
});
