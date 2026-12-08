const bcrypt = require('bcryptjs');
const env = require('../config/env');
const User = require('../models/User');
const Category = require('../models/Category');
const Medicine = require('../models/Medicine');
const MedicineBatch = require('../models/MedicineBatch');
const Supplier = require('../models/Supplier');
const Purchase = require('../models/Purchase');
const StoreSetting = require('../models/StoreSetting');
const Notification = require('../models/Notification');
const Address = require('../models/Address');
const { syncMedicineFromBatches } = require('./inventoryService');

function futureDate(daysAhead) {
  const d = new Date();
  d.setDate(d.getDate() + daysAhead);
  return d.toISOString().slice(0, 10);
}

function pastDate(daysAgo) {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  return d.toISOString().slice(0, 10);
}

function makeMedSvgDataUri(title, color = '#0877C9', badge = 'Rx') {
  const safe = String(title).replace(/[<>&"]/g, '');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="320" height="240" viewBox="0 0 320 240">
    <defs>
      <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#F5F8FC"/>
        <stop offset="100%" stop-color="#E2EFFB"/>
      </linearGradient>
    </defs>
    <rect width="320" height="240" rx="16" fill="url(#g)"/>
    <rect x="75" y="48" width="170" height="122" rx="18" fill="#FFFFFF" stroke="${color}" stroke-width="2.5"/>
    <rect x="75" y="48" width="170" height="32" rx="14" fill="${color}"/>
    <circle cx="100" cy="64" r="7" fill="#FFFFFF" opacity="0.9"/>
    <rect x="97" y="59" width="6" height="10" rx="1" fill="${color}"/>
    <rect x="95" y="61" width="10" height="6" rx="1" fill="${color}"/>
    <text x="165" y="69" font-family="Arial,sans-serif" font-size="13" font-weight="bold" fill="#FFFFFF" text-anchor="middle">MEDCARE</text>
    <rect x="98" y="96" width="124" height="10" rx="5" fill="#CBD5E1"/>
    <rect x="98" y="114" width="90" height="8" rx="4" fill="#E2E8F0"/>
    <rect x="182" y="134" width="44" height="22" rx="6" fill="${badge === 'Rx' ? '#FEF3C7' : '#DCFCE7'}"/>
    <text x="204" y="149" font-family="Arial,sans-serif" font-size="11" font-weight="bold" fill="${badge === 'Rx' ? '#B45309' : '#15803D'}" text-anchor="middle">${badge}</text>
    <text x="160" y="204" font-family="Arial,sans-serif" font-size="13" font-weight="bold" fill="#0F172A" text-anchor="middle">${safe.slice(0, 26)}</text>
  </svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

async function seedDefaultsIfEmpty() {
  // 1. Store settings
  const existingSettings = await StoreSetting.findOne({ key: 'default' });
  if (!existingSettings) {
    await StoreSetting.create({ key: 'default' });
  }

  // 2. Provision default admin if missing
  let admin = await User.findOne({ role: 'ADMIN' });
  if (!admin) {
    const hash = await bcrypt.hash(env.ADMIN_PASSWORD, 10);
    admin = await User.create({
      name: env.ADMIN_NAME,
      email: env.ADMIN_EMAIL.toLowerCase(),
      phone: env.ADMIN_PHONE,
      passwordHash: hash,
      role: 'ADMIN',
      isEmailVerified: true,
      isBlocked: false,
    });
  }

  // 3. Provision demo customer if no customers exist
  const custCount = await User.countDocuments({ role: 'CUSTOMER' });
  if (custCount === 0) {
    const hash = await bcrypt.hash('Customer@123', 10);
    const demoCust = await User.create({
      name: 'Priya Nair',
      email: 'priya@example.com',
      phone: '9876501234',
      passwordHash: hash,
      role: 'CUSTOMER',
      isEmailVerified: true,
      isBlocked: false,
    });
    await Address.create({
      user: demoCust._id,
      label: 'Home',
      fullName: 'Priya Nair',
      mobile: '9876501234',
      addressLine: 'Flat 402, Emerald Heights, 12th Main Road, HAL 2nd Stage',
      city: 'Bengaluru',
      state: 'Karnataka',
      pinCode: '560008',
      isDefault: true,
    });
  }

  // 4. Categories
  const catCount = await Category.countDocuments({});
  let categories = [];
  if (catCount === 0) {
    const suggested = [
      { name: 'Tablets', slug: 'tablets', description: 'Oral solid dosage tablets for daily & acute care', displayOrder: 1 },
      { name: 'Capsules', slug: 'capsules', description: 'Gelatin & vegetarian capsules for targeted absorption', displayOrder: 2 },
      { name: 'Syrups', slug: 'syrups', description: 'Liquid oral suspensions, cough & pediatric syrups', displayOrder: 3 },
      { name: 'Injections', slug: 'injections', description: 'Sterile ampoules, vials, and insulin pens', displayOrder: 4 },
      { name: 'Vitamins & Supplements', slug: 'vitamins-supplements', description: 'Multivitamins, minerals, Omega-3 & immunity boosters', displayOrder: 5 },
      { name: 'First Aid', slug: 'first-aid', description: 'Antiseptics, bandages, wound dressings & burn care', displayOrder: 6 },
      { name: 'Personal Care', slug: 'personal-care', description: 'Derma care, oral hygiene & sanitizers', displayOrder: 7 },
      { name: 'Baby Care', slug: 'baby-care', description: 'Infant nutrition, gentle washes & diaper rash creams', displayOrder: 8 },
      { name: 'Medical Equipment', slug: 'medical-equipment', description: 'BP monitors, glucometers, oximeters & nebulizers', displayOrder: 9 },
      { name: 'Healthcare Products', slug: 'healthcare-products', description: 'Orthopedic supports, masks & wellness essentials', displayOrder: 10 },
    ];
    for (const c of suggested) {
      categories.push(
        await Category.create({
          ...c,
          image: makeMedSvgDataUri(c.name, '#0877C9', 'CAT'),
        })
      );
    }
  } else {
    categories = await Category.find({});
  }

  const catBySlug = Object.fromEntries(categories.map((c) => [c.slug, c]));

  // 5. Suppliers
  let supplier = await Supplier.findOne({});
  if (!supplier) {
    supplier = await Supplier.create({
      name: 'MedPlus Wholesale Distributors Pvt. Ltd.',
      contactPerson: 'Rajesh Kulkarni',
      phone: '9820098200',
      email: 'dispatch@medpluswholesale.in',
      address: 'Plot 14, Bommasandra Industrial Area, Bengaluru 560099',
      gstNumber: '29AAACM8812G1Z2',
      drugLicenseNumber: 'KA-WHS-20B-90211',
      totalPurchased: 42500,
      totalPaid: 42500,
      balanceDue: 0,
    });
    await Supplier.create({
      name: 'Cipla & SunCare Pharma Agencies',
      contactPerson: 'Meera Deshmukh',
      phone: '9811122334',
      email: 'orders@suncareagencies.in',
      address: '301, Pharma Hub, Andheri East, Mumbai 400069',
      gstNumber: '27AAACS4419K1Z8',
      drugLicenseNumber: 'MH-WHS-21B-77310',
      totalPurchased: 18900,
      totalPaid: 12000,
      balanceDue: 6900,
    });
  }

  // 6. Medicines & Batch-level FEFO records
  const medCount = await Medicine.countDocuments({});
  if (medCount === 0) {
    const sampleMedicines = [
      {
        name: 'Dolo 650mg Tablet',
        genericName: 'Paracetamol IP 650mg',
        brandName: 'Dolo',
        category: catBySlug['tablets']._id,
        manufacturer: 'Micro Labs Ltd',
        batchNumber: 'DL650-26A',
        manufacturingDate: pastDate(90),
        expiryDate: futureDate(420),
        mrp: 35,
        sellingPrice: 30,
        gstPercent: 12,
        minStockLevel: 20,
        prescriptionRequired: false,
        dosageForm: 'Tablet',
        packSize: '15 Tablets Strip',
        isFeatured: true,
        soldCount: 142,
        description: 'Fast-acting antipyretic and analgesic tablet for fever, headache, and mild-to-moderate body pain.',
        batches: [
          { batchNumber: 'DL650-26A', mfg: pastDate(120), exp: futureDate(180), qty: 65 },
          { batchNumber: 'DL650-26B', mfg: pastDate(30), exp: futureDate(520), qty: 120 },
        ],
      },
      {
        name: 'Augmentin 625 Duo Tablet',
        genericName: 'Amoxycillin 500mg + Clavulanic Acid 125mg',
        brandName: 'Augmentin',
        category: catBySlug['tablets']._id,
        manufacturer: 'GlaxoSmithKline Pharmaceuticals',
        batchNumber: 'AUG-2601',
        manufacturingDate: pastDate(60),
        expiryDate: futureDate(320),
        mrp: 223,
        sellingPrice: 196,
        gstPercent: 12,
        minStockLevel: 15,
        prescriptionRequired: true,
        dosageForm: 'Tablet',
        packSize: '10 Tablets Strip',
        isFeatured: true,
        soldCount: 98,
        description: 'Broad-spectrum penicillin antibiotic indicated for bacterial respiratory, ENT, and skin infections. Valid prescription mandatory.',
        batches: [{ batchNumber: 'AUG-2601', mfg: pastDate(60), exp: futureDate(320), qty: 54 }],
      },
      {
        name: 'Pan-D Capsule PR',
        genericName: 'Pantoprazole 40mg + Domperidone 30mg',
        brandName: 'Pan-D',
        category: catBySlug['capsules']._id,
        manufacturer: 'Alkem Laboratories Ltd',
        batchNumber: 'PND-882',
        manufacturingDate: pastDate(45),
        expiryDate: futureDate(480),
        mrp: 210,
        sellingPrice: 178,
        gstPercent: 12,
        minStockLevel: 15,
        prescriptionRequired: true,
        dosageForm: 'Capsule',
        packSize: '15 Capsules Strip',
        isFeatured: true,
        soldCount: 118,
        description: 'Sustained-release gastro-protective capsule for acid reflux, GERD, and gastritis relief.',
        batches: [{ batchNumber: 'PND-882', mfg: pastDate(45), exp: futureDate(480), qty: 80 }],
      },
      {
        name: 'Benadryl Cough Formula Syrup',
        genericName: 'Diphenhydramine + Ammonium Chloride',
        brandName: 'Benadryl',
        category: catBySlug['syrups']._id,
        manufacturer: 'Johnson & Johnson India',
        batchNumber: 'BND-441',
        manufacturingDate: pastDate(50),
        expiryDate: futureDate(365),
        mrp: 138,
        sellingPrice: 122,
        gstPercent: 12,
        minStockLevel: 12,
        prescriptionRequired: false,
        dosageForm: 'Syrup',
        packSize: '150 ml Bottle',
        isFeatured: false,
        soldCount: 64,
        description: 'Soothing antitussive cough syrup for wet & dry cough relief and throat irritation.',
        batches: [{ batchNumber: 'BND-441', mfg: pastDate(50), exp: futureDate(365), qty: 42 }],
      },
      {
        name: 'Lantus SoloStar 100IU/ml Pen',
        genericName: 'Insulin Glargine 100 IU/ml',
        brandName: 'Lantus',
        category: catBySlug['injections']._id,
        manufacturer: 'Sanofi India Ltd',
        batchNumber: 'LNT-709',
        manufacturingDate: pastDate(40),
        expiryDate: futureDate(270),
        mrp: 715,
        sellingPrice: 640,
        gstPercent: 5,
        minStockLevel: 8,
        prescriptionRequired: true,
        dosageForm: 'Injection Pen',
        packSize: '3 ml Prefilled Pen',
        isFeatured: true,
        soldCount: 41,
        description: 'Long-acting basal insulin analog for glycemic control in diabetes mellitus. Cold-chain handled; prescription required.',
        batches: [{ batchNumber: 'LNT-709', mfg: pastDate(40), exp: futureDate(270), qty: 7 }],
      },
      {
        name: 'Shelcal 500mg Tablet',
        genericName: 'Calcium 500mg + Vitamin D3 250 IU',
        brandName: 'Shelcal',
        category: catBySlug['vitamins-supplements']._id,
        manufacturer: 'Torrent Pharmaceuticals',
        batchNumber: 'SHC-510',
        manufacturingDate: pastDate(35),
        expiryDate: futureDate(500),
        mrp: 144,
        sellingPrice: 124,
        gstPercent: 12,
        minStockLevel: 15,
        prescriptionRequired: false,
        dosageForm: 'Tablet',
        packSize: '15 Tablets Strip',
        isFeatured: true,
        soldCount: 110,
        description: 'Daily bone health supplement supporting calcium absorption and skeletal strength.',
        batches: [{ batchNumber: 'SHC-510', mfg: pastDate(35), exp: futureDate(500), qty: 95 }],
      },
      {
        name: 'Betadine 10% Antiseptic Solution',
        genericName: 'Povidone-Iodine 10% w/v',
        brandName: 'Betadine',
        category: catBySlug['first-aid']._id,
        manufacturer: 'Win-Medicare Pvt Ltd',
        batchNumber: 'BTD-190',
        manufacturingDate: pastDate(75),
        expiryDate: futureDate(400),
        mrp: 132,
        sellingPrice: 118,
        gstPercent: 12,
        minStockLevel: 10,
        prescriptionRequired: false,
        dosageForm: 'Liquid',
        packSize: '100 ml Bottle',
        isFeatured: false,
        soldCount: 53,
        description: 'Broad-spectrum microbicidal antiseptic for minor cuts, abrasions, and wound dressing.',
        batches: [{ batchNumber: 'BTD-190', mfg: pastDate(75), exp: futureDate(400), qty: 36 }],
      },
      {
        name: 'Cetaphil Gentle Skin Cleanser',
        genericName: 'Soap-Free Hydrating Cleanser',
        brandName: 'Cetaphil',
        category: catBySlug['personal-care']._id,
        manufacturer: 'Galderma India',
        batchNumber: 'CTP-304',
        manufacturingDate: pastDate(60),
        expiryDate: futureDate(600),
        mrp: 399,
        sellingPrice: 349,
        gstPercent: 18,
        minStockLevel: 10,
        prescriptionRequired: false,
        dosageForm: 'Lotion',
        packSize: '125 ml Bottle',
        isFeatured: true,
        soldCount: 75,
        description: 'Dermatologist-recommended gentle cleanser for dry and sensitive skin.',
        batches: [{ batchNumber: 'CTP-304', mfg: pastDate(60), exp: futureDate(600), qty: 28 }],
      },
      {
        name: 'Himalaya Gentle Baby Wash',
        genericName: 'Chickpea & Fenugreek Herbal Wash',
        brandName: 'Himalaya',
        category: catBySlug['baby-care']._id,
        manufacturer: 'Himalaya Wellness Company',
        batchNumber: 'HIM-221',
        manufacturingDate: pastDate(55),
        expiryDate: futureDate(550),
        mrp: 295,
        sellingPrice: 245,
        gstPercent: 18,
        minStockLevel: 10,
        prescriptionRequired: false,
        dosageForm: 'Liquid',
        packSize: '400 ml Pump Bottle',
        isFeatured: false,
        soldCount: 47,
        description: 'Tear-free mild baby wash formulated to nourish and soften delicate infant skin.',
        batches: [{ batchNumber: 'HIM-221', mfg: pastDate(55), exp: futureDate(550), qty: 30 }],
      },
      {
        name: 'Omron HEM-7120 Digital BP Monitor',
        genericName: 'Automatic Upper Arm Blood Pressure Monitor',
        brandName: 'Omron',
        category: catBySlug['medical-equipment']._id,
        manufacturer: 'Omron Healthcare India',
        batchNumber: 'OMR-991',
        manufacturingDate: pastDate(120),
        expiryDate: futureDate(1200),
        mrp: 2350,
        sellingPrice: 1990,
        gstPercent: 12,
        minStockLevel: 5,
        prescriptionRequired: false,
        dosageForm: 'Device',
        packSize: '1 Unit + Cuff',
        isFeatured: true,
        soldCount: 33,
        description: 'Clinically validated oscillometric blood pressure monitor with irregular heartbeat detection.',
        batches: [{ batchNumber: 'OMR-991', mfg: pastDate(120), exp: futureDate(1200), qty: 14 }],
      },
      {
        name: 'Accu-Chek Active Test Strips (50s)',
        genericName: 'Blood Glucose Test Strips',
        brandName: 'Accu-Chek',
        category: catBySlug['healthcare-products']._id,
        manufacturer: 'Roche Diabetes Care',
        batchNumber: 'ACK-508',
        manufacturingDate: pastDate(80),
        expiryDate: futureDate(280),
        mrp: 1049,
        sellingPrice: 915,
        gstPercent: 12,
        minStockLevel: 10,
        prescriptionRequired: false,
        dosageForm: 'Strips',
        packSize: '50 Strips Vial',
        isFeatured: false,
        soldCount: 82,
        description: 'Accurate blood glucose monitoring test strips compatible with Accu-Chek Active meters.',
        batches: [{ batchNumber: 'ACK-508', mfg: pastDate(80), exp: futureDate(280), qty: 24 }],
      },
      {
        name: 'Azithral 500mg Tablet (Old Batch Demo)',
        genericName: 'Azithromycin IP 500mg',
        brandName: 'Azithral',
        category: catBySlug['tablets']._id,
        manufacturer: 'Alembic Pharmaceuticals',
        batchNumber: 'AZT-OLD1',
        manufacturingDate: pastDate(750),
        expiryDate: pastDate(15),
        mrp: 132,
        sellingPrice: 115,
        gstPercent: 12,
        minStockLevel: 10,
        prescriptionRequired: true,
        dosageForm: 'Tablet',
        packSize: '5 Tablets Strip',
        isFeatured: false,
        soldCount: 19,
        description: 'Macrolide antibiotic. Includes an expired batch demo to verify expired stock blocking.',
        batches: [
          { batchNumber: 'AZT-OLD1', mfg: pastDate(750), exp: pastDate(15), qty: 12 }, // Expired!
          { batchNumber: 'AZT-26N', mfg: pastDate(20), exp: futureDate(450), qty: 35 }, // Fresh active batch
        ],
      },
    ];

    const createdMeds = [];
    for (const item of sampleMedicines) {
      const { batches, ...medFields } = item;
      const discountPercent = Math.max(
        0,
        Math.round(((medFields.mrp - medFields.sellingPrice) / medFields.mrp) * 100)
      );
      const med = await Medicine.create({
        ...medFields,
        discountPercent,
        image: makeMedSvgDataUri(
          medFields.brandName,
          medFields.prescriptionRequired ? '#0877C9' : '#16A36A',
          medFields.prescriptionRequired ? 'Rx' : 'OTC'
        ),
        availableStock: 0,
      });

      for (const b of batches) {
        await MedicineBatch.create({
          medicine: med._id,
          batchNumber: b.batchNumber,
          manufacturingDate: b.mfg,
          expiryDate: b.exp,
          quantityReceived: b.qty,
          quantityAvailable: b.qty,
          purchasePrice: Number((medFields.sellingPrice * 0.72).toFixed(2)),
          mrp: medFields.mrp,
          sellingPrice: medFields.sellingPrice,
          supplier: supplier._id,
          status: new Date(b.exp) <= new Date() ? 'EXPIRED' : 'ACTIVE',
        });
      }
      await syncMedicineFromBatches(med._id);
      createdMeds.push(med);
    }

    await Purchase.create({
      purchaseNumber: 'PUR-2026-0001',
      supplier: supplier._id,
      items: createdMeds.slice(0, 4).map((m) => ({
        medicine: m._id,
        medicineName: m.name,
        batchNumber: m.batchNumber,
        manufacturingDate: m.manufacturingDate,
        expiryDate: m.expiryDate,
        quantity: 50,
        unitCost: Number((m.sellingPrice * 0.72).toFixed(2)),
        mrp: m.mrp,
        sellingPrice: m.sellingPrice,
        totalCost: Number((m.sellingPrice * 0.72 * 50).toFixed(2)),
      })),
      totalAmount: 42500,
      amountPaid: 42500,
      paymentStatus: 'PAID',
      invoiceRef: 'MPW-INV-8821',
      purchaseDate: pastDate(20),
      notes: 'Initial quarterly pharmacy restock',
      createdBy: admin._id,
    });

    await Notification.create({
      targetRole: 'ADMIN',
      type: 'SYSTEM',
      title: 'MedCare Store Ready',
      message: 'Initial pharmacy catalog, FEFO batches, and expired-batch safeguards initialized.',
      link: '/admin/inventory',
      isRead: false,
    });
  }
}

module.exports = { seedDefaultsIfEmpty, makeMedSvgDataUri };
