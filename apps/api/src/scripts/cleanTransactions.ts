import dotenv from 'dotenv';
import path from 'node:path';
import mongoose from 'mongoose';
import { StockBalance } from '../models/StockBalance.js';

dotenv.config({ path: path.resolve(process.cwd(), '.env') });

const KEEP_COLLECTIONS = new Set([
  'users',
  'employeeprofiles',
  'employee_profiles',
  'vendors',
  'warehouses',
  'products',
  'productcategories',
  'product_categories',
  'stockbalances',
  'stock_balances',
  'sequencecounters',
  'sequence_counters',
  'sessions'
]);

async function run() {
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error('MONGODB_URI missing');
  await mongoose.connect(uri);

  const db = mongoose.connection.db!;
  const cols = await db.listCollections().toArray();
  let totalDeleted = 0;

  for (const col of cols) {
    const name = col.name;
    if (KEEP_COLLECTIONS.has(name.toLowerCase())) continue;
    const res = await db.collection(name).deleteMany({});
    if (res.deletedCount) {
      console.log(`CLEARED ${name}: ${res.deletedCount}`);
      totalDeleted += res.deletedCount;
    }
  }

  for (const seqCol of ['sequencecounters', 'sequence_counters', 'counters']) {
    try {
      await db.collection(seqCol).deleteMany({});
    } catch {
      // ignore if absent
    }
  }

  const balRes = await StockBalance.updateMany(
    {},
    {
      onHandQuantity: 0,
      reservedQuantity: 0,
      availableQuantity: 0,
      damagedQuantity: 0,
      inTransitQuantity: 0
    }
  );

  console.log(`DB_CLEANED totalDeleted=${totalDeleted} resetBalances=${balRes.modifiedCount}`);
  await mongoose.disconnect();
}

run().catch(err => {
  console.error(err);
  process.exit(1);
});
