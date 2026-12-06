export const getMongoDbName = () => process.env.MONGODB_DB_NAME || 'pcmax';

export const getMongoConnectOptions = () => ({ dbName: getMongoDbName() });
