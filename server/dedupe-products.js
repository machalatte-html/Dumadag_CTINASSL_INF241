import 'dotenv/config';
import mongoose from 'mongoose';
import { Product } from './models.js';
import { getMongoConnectOptions, getMongoDbName } from './mongo-config.js';

if (!process.env.MONGODB_URI) {
  console.error('MONGODB_URI is not configured.');
  process.exit(1);
}

const pickKeeper = (group) =>
  [...group].sort((a, b) => {
    const aImage = a.image ? 1 : 0;
    const bImage = b.image ? 1 : 0;
    if (bImage !== aImage) return bImage - aImage;
    return new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime();
  })[0];

try {
  await mongoose.connect(process.env.MONGODB_URI, {
    ...getMongoConnectOptions(),
    serverSelectionTimeoutMS: 15000,
  });
  const dbName = mongoose.connection.name || getMongoDbName();
  const products = await Product.find({}).select('_id name category image createdAt active').lean();
  const groups = new Map();
  for (const product of products) {
    const key = `${String(product.category)}::${product.name.trim().toLowerCase()}`;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(product);
  }

  let removed = 0;
  for (const [, group] of groups) {
    if (group.length <= 1) continue;
    const keeper = pickKeeper(group);
    const duplicateIds = group.filter((item) => String(item._id) !== String(keeper._id)).map((item) => item._id);
    const result = await Product.deleteMany({ _id: { $in: duplicateIds } });
    removed += result.deletedCount || 0;
    console.log(
      `Kept "${keeper.name}" (${keeper._id}) and removed ${result.deletedCount || 0} duplicate(s).`,
    );
  }

  const inactiveWithoutImage = await Product.deleteMany({
    active: false,
    $or: [{ image: '' }, { image: { $exists: false } }],
  });
  removed += inactiveWithoutImage.deletedCount || 0;

  console.log(
    `PCMAX database "${dbName}": removed ${removed} duplicate or inactive blank-image products. ${await Product.countDocuments()} products remain.`,
  );
} catch (error) {
  console.error(`Duplicate cleanup failed: ${error.message}`);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}