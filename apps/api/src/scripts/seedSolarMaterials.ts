import dotenv from 'dotenv';
import path from 'node:path';
import mongoose from 'mongoose';
import { UnitOfMeasurement } from '@ins-solar/shared';
import { Product } from '../models/Product.js';
import { ProductCategory } from '../models/ProductCategory.js';
import { Warehouse } from '../models/Warehouse.js';
import { StockBalance } from '../models/StockBalance.js';
import { StockMovement } from '../models/StockMovement.js';

dotenv.config({ path: path.resolve(process.cwd(), '.env') });

const SOLAR_SCHEDULE_ITEMS = [
  { sku: 'SOL-PNL-585', name: 'Solar PV Modules / Panels (580-590 Wp)', cat: 'Electrical', uom: UnitOfMeasurement.PCS, brand: 'WAAREE', spec: '580-590 Wp each', qty: 50 },
  { sku: 'SOL-INV-3KW', name: 'Solar Inverter (3 kW Single Phase)', cat: 'Electrical', uom: UnitOfMeasurement.PCS, brand: 'LUMINOUS', spec: '3 kW; Single phase inverter LUMINOUS', qty: 20 },
  { sku: 'SOL-ACDB-DCDB', name: 'ACDB / DCDB', cat: 'Electrical', uom: UnitOfMeasurement.SET, brand: 'HAVELLS', spec: 'MCB Havells (box design by company)', qty: 30 },
  { sku: 'SOL-AC-MCB-32A', name: 'AC MCB (32 A)', cat: 'Electrical', uom: UnitOfMeasurement.NOS, brand: 'HAVELLS', spec: '32 A', qty: 50 },
  { sku: 'SOL-GEN-MTR-BRD', name: 'Generation Meter Board', cat: 'Electrical', uom: UnitOfMeasurement.NOS, brand: 'STANDARD', spec: 'For generation meter', qty: 30 },
  { sku: 'SOL-STR-PURLIN', name: 'MS Angle / Channel Purlin', cat: 'Structure', uom: UnitOfMeasurement.PCS, brand: 'GI-HEAVY', spec: 'Heavy galvanized Hot Deep GI', qty: 100 },
  { sku: 'SOL-STR-RAFTER', name: 'MS Angle / Channel Rafter', cat: 'Structure', uom: UnitOfMeasurement.PCS, brand: 'GI-HEAVY', spec: 'Heavy galvanized', qty: 100 },
  { sku: 'SOL-STR-LEGS', name: 'MS Angle / Channel Legs (4 ft & 6 ft)', cat: 'Structure', uom: UnitOfMeasurement.PCS, brand: 'GI-HEAVY', spec: '4 ft and 6 ft', qty: 100 },
  { sku: 'SOL-STR-BASEPLT', name: 'MS Base Plates', cat: 'Structure', uom: UnitOfMeasurement.PCS, brand: 'GI-HEAVY', spec: 'Heavy galvanized', qty: 100 },
  { sku: 'SOL-STR-CHEM', name: 'Structure Chemical', cat: 'Structure', uom: UnitOfMeasurement.LOT, brand: 'STANDARD', spec: 'Heavy-duty; specification to be confirmed', qty: 50 },
  { sku: 'SOL-STR-M10-NB', name: 'M10 Nut-Bolt with Double Washer', cat: 'Structure', uom: UnitOfMeasurement.PCS, brand: 'SS-304', spec: 'Stainless steel as specified', qty: 500 },
  { sku: 'SOL-STR-M10-FST', name: 'M10 Fasteners', cat: 'Structure', uom: UnitOfMeasurement.PCS, brand: 'SS-304', spec: 'Stainless steel as specified', qty: 500 },
  { sku: 'SOL-CBL-DC-4SQ', name: 'DC Cable (4 sq mm, 1-core)', cat: 'Cable', uom: UnitOfMeasurement.MTR, brand: 'HAVELLS/POLYCAB', spec: '4 sq mm, 1-core Havells / Polycab', qty: 1000 },
  { sku: 'SOL-CBL-EARTH-6SQ', name: 'Earthing Cable (6 sq mm Copper, 1-core)', cat: 'Cable', uom: UnitOfMeasurement.MTR, brand: 'ISI-MARK', spec: '6 sq mm copper, 1-core ISI Mark', qty: 1000 },
  { sku: 'SOL-CBL-AC-2SQ', name: 'AC Cable (2 sq mm, 2-core)', cat: 'Cable', uom: UnitOfMeasurement.MTR, brand: 'HAVELLS/POLYCAB', spec: '2 sq mm, 2-core Havells / Polycab', qty: 1000 },
  { sku: 'SOL-CBL-LA-16SQ', name: 'LA Earthing Cable (16 sq mm Aluminum)', cat: 'Cable', uom: UnitOfMeasurement.MTR, brand: 'ISI-MARK', spec: '16 sq mm, Aluminum ISI mark', qty: 500 },
  { sku: 'SOL-ERT-BUCKET', name: 'Earthing Buckets / Pit Cores', cat: 'Earthing', uom: UnitOfMeasurement.NOS, brand: 'HEAVY-DUTY', spec: 'Heavy duty', qty: 60 },
  { sku: 'SOL-ERT-CHEM-15K', name: 'Earthing Chemical (15 kg)', cat: 'Earthing', uom: UnitOfMeasurement.NOS, brand: 'STANDARD', spec: '15 kg', qty: 60 },
  { sku: 'SOL-ERT-ROD-1M', name: 'Earthing Rods (1 m, Copper-Wounded)', cat: 'Earthing', uom: UnitOfMeasurement.NOS, brand: 'COPPER-BOND', spec: '1 m, copper-wounded', qty: 60 },
  { sku: 'SOL-ERT-LA-3M', name: 'Lightning Arrester (LA, 3 m Copper-Wounded)', cat: 'Earthing', uom: UnitOfMeasurement.NOS, brand: 'COPPER-BOND', spec: '3 m, copper-wounded', qty: 40 },
  { sku: 'SOL-ERT-6MM-NB', name: '6 mm Nut-Bolt with Washer (Galvanized)', cat: 'Earthing', uom: UnitOfMeasurement.NOS, brand: 'GI', spec: 'Galvanized', qty: 500 },
  { sku: 'SOL-BOS-PVC-25', name: 'PVC Pipe (25 mm)', cat: 'BOS', uom: UnitOfMeasurement.NOS, brand: 'STANDARD', spec: '25 mm', qty: 200 },
  { sku: 'SOL-BOS-TBEND-25', name: 'T-Bend (25 mm)', cat: 'BOS', uom: UnitOfMeasurement.PCS, brand: 'STANDARD', spec: '25 mm', qty: 200 },
  { sku: 'SOL-BOS-ELBOW-25', name: 'Elbow (25 mm)', cat: 'BOS', uom: UnitOfMeasurement.PCS, brand: 'STANDARD', spec: '25 mm', qty: 200 },
  { sku: 'SOL-BOS-KAJU-25', name: 'Kaju Clip (25 mm)', cat: 'BOS', uom: UnitOfMeasurement.PKT, brand: 'STANDARD', spec: '25 mm', qty: 100 },
  { sku: 'SOL-BOS-MC4-4SQ', name: 'MC4 Connectors (M/F, 4 sq mm)', cat: 'BOS', uom: UnitOfMeasurement.PAIRS, brand: 'STANDARD', spec: '4 sq mm', qty: 200 },
  { sku: 'SOL-BOS-TIES-150', name: 'Cable Ties (150 x 3.6 mm)', cat: 'BOS', uom: UnitOfMeasurement.PKT, brand: 'STANDARD', spec: '150 x 3.6 mm', qty: 100 },
  { sku: 'SOL-BOS-FLEX-25', name: 'Flexible Pipe (25 mm)', cat: 'BOS', uom: UnitOfMeasurement.MTR, brand: 'STANDARD', spec: '25 mm', qty: 500 },
  { sku: 'SOL-BOS-TAPE-SET', name: 'Electrical Tape (PVC R/Y/B/B/G)', cat: 'BOS', uom: UnitOfMeasurement.SET, brand: 'STANDARD', spec: 'PVC tape: R/Y/B/B/G', qty: 100 },
  { sku: 'SOL-BOS-LUG-10SQ', name: 'Aluminum Lugs (10 sq mm)', cat: 'BOS', uom: UnitOfMeasurement.NOS, brand: 'STANDARD', spec: '10 sq mm', qty: 300 },
  { sku: 'SOL-BOS-LUG-8SQ', name: 'Aluminum Lugs (8 sq mm)', cat: 'BOS', uom: UnitOfMeasurement.NOS, brand: 'STANDARD', spec: '8 sq mm', qty: 300 }
];

async function run() {
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error('MONGODB_URI missing');
  await mongoose.connect(uri);

  let warehouse = await Warehouse.findOne({ isActive: true });
  if (!warehouse) {
    warehouse = await Warehouse.create({
      code: 'WH-RAIPUR-01',
      name: 'Raipur Main Warehouse',
      isActive: true
    });
  }

  const catCache: Record<string, mongoose.Types.ObjectId> = {};
  for (const catName of ['Electrical', 'Structure', 'Cable', 'Earthing', 'BOS']) {
    const code = catName.toUpperCase();
    let cat = await ProductCategory.findOne({ code });
    if (!cat) {
      cat = await ProductCategory.create({
        code,
        name: catName,
        isActive: true
      });
    }
    catCache[catName] = cat._id as mongoose.Types.ObjectId;
  }

  let createdProducts = 0;
  let createdBalances = 0;

  for (let i = 0; i < SOLAR_SCHEDULE_ITEMS.length; i++) {
    const item = SOLAR_SCHEDULE_ITEMS[i]!;
    const skuNorm = item.sku.toUpperCase();
    let product = await Product.findOne({ skuNormalized: skuNorm });
    if (!product) {
      product = await Product.create({
        productCode: `PRD-${String(i + 101).padStart(4, '0')}`,
        sku: item.sku,
        skuNormalized: skuNorm,
        name: item.name,
        description: item.spec,
        categoryId: catCache[item.cat],
        brand: item.brand,
        model: item.spec,
        productType: item.cat.toUpperCase(),
        uom: item.uom,
        hsnSacCode: item.cat === 'Electrical' ? '8541' : '7308',
        standardPurchaseRatePaise: 0,
        standardSellingRatePaise: 0,
        taxProfileCode: 'GST_18',
        minimumStockThreshold: 5,
        isActive: true
      });
      createdProducts++;
    } else if (product.standardPurchaseRatePaise !== 0 || product.standardSellingRatePaise !== 0) {
      product.standardPurchaseRatePaise = 0;
      product.standardSellingRatePaise = 0;
      await product.save();
    }

    const existingBal = await StockBalance.findOne({
      productId: product._id,
      warehouseId: warehouse._id
    });
    if (!existingBal) {
      await StockBalance.create({
        productId: product._id,
        warehouseId: warehouse._id,
        onHandQuantity: item.qty,
        reservedQuantity: 0,
        availableQuantity: item.qty,
        damagedQuantity: 0,
        inTransitQuantity: 0
      });
      createdBalances++;
    }
  }

  const usedIds = await StockMovement.distinct('productId');
  const oldDupes = await Product.find(
    { sku: { $not: /^SOL-/ }, _id: { $nin: usedIds } },
    { _id: 1 }
  ).lean();
  const oldIds = oldDupes.map(d => d._id);
  if (oldIds.length > 0) {
    await StockBalance.deleteMany({ productId: { $in: oldIds } });
    await Product.deleteMany({ _id: { $in: oldIds } });
  }

  const resetBalRes = await StockBalance.updateMany(
    {},
    {
      onHandQuantity: 0,
      reservedQuantity: 0,
      availableQuantity: 0,
      damagedQuantity: 0,
      inTransitQuantity: 0
    }
  );
  const resetRes = await Product.updateMany(
    {},
    { standardPurchaseRatePaise: 0, standardSellingRatePaise: 0 }
  );
  console.log(`SEED_DONE createdProducts=${createdProducts} createdBalances=${createdBalances} cleanedDupes=${oldIds.length} resetPrices=${resetRes.modifiedCount} resetBalances=${resetBalRes.modifiedCount}`);
  await mongoose.disconnect();
}

run().catch(err => {
  console.error(err);
  process.exit(1);
});
