const assert = require('assert');
const fs = require('fs');
const path = require('path');
const http = require('http');

process.env.DB_MODE = 'local';
process.env.PORT = '5099';

const { createApp } = require('../server');
const { connectDB } = require('../config/db');
const { seedDefaultsIfEmpty } = require('../services/seedService');
const Medicine = require('../models/Medicine');
const MedicineBatch = require('../models/MedicineBatch');
const Category = require('../models/Category');

async function request(baseUrl, method, urlPath, { token, body, formData } = {}) {
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  let payload;
  if (formData) {
    payload = formData;
  } else if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
    payload = JSON.stringify(body);
  }
  const res = await fetch(`${baseUrl}${urlPath}`, { method, headers, body: payload });
  const contentType = res.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    return { status: res.status, data: await res.json(), headers: res.headers };
  }
  const buf = Buffer.from(await res.arrayBuffer());
  return { status: res.status, buffer: buf, headers: res.headers };
}

async function runTests() {
  await connectDB();
  await seedDefaultsIfEmpty();

  let beforeRequestCalled = false;
  const app = createApp({
    beforeRequest: (_req, _res, next) => {
      beforeRequestCalled = true;
      next();
    },
  });
  const server = await new Promise((resolve) => {
    const s = http.createServer(app);
    s.listen(0, () => resolve(s));
  });
  const port = server.address().port;
  const baseUrl = `http://127.0.0.1:${port}/api`;
  let passed = 0;

  try {
    // 1. Health Check
    const health = await request(baseUrl, 'GET', '/health');
    assert.strictEqual(health.status, 200);
    assert.strictEqual(health.data.success, true);
    assert.strictEqual(beforeRequestCalled, true);
    passed++;

    // 2. Unauthorized admin access blocked
    const unauth = await request(baseUrl, 'GET', '/admin/dashboard');
    assert.strictEqual(unauth.status, 401);
    passed++;

    // 3. Admin Login
    const adminLogin = await request(baseUrl, 'POST', '/auth/login', {
      body: { email: process.env.ADMIN_EMAIL || 'admin@medcare.in', password: process.env.ADMIN_PASSWORD || 'Admin@MedCare2026' },
    });
    assert.strictEqual(adminLogin.status, 200);
    const adminToken = adminLogin.data.token;
    assert.ok(adminToken);
    passed++;

    // 4. Customer Registration & Login
    const uniqueSuffix = Date.now().toString().slice(-6);
    const custReg = await request(baseUrl, 'POST', '/auth/register', {
      body: {
        name: 'Test Customer',
        email: `test_${uniqueSuffix}@example.com`,
        phone: `9876${uniqueSuffix}`,
        password: 'Password@123',
      },
    });
    assert.strictEqual(custReg.status, 201);
    const custToken = custReg.data.token;
    assert.ok(custToken);
    passed++;

    // 5. Customer RBAC denied on admin endpoint
    const custAdminTry = await request(baseUrl, 'GET', '/admin/dashboard', { token: custToken });
    assert.strictEqual(custAdminTry.status, 403);
    passed++;

    // 6. Product Search & Category Filter
    const searchRes = await request(baseUrl, 'GET', '/medicines?search=Dolo');
    assert.strictEqual(searchRes.status, 200);
    assert.ok(searchRes.data.medicines.some((m) => m.name.includes('Dolo')));
    passed++;

    // 7. Admin creates an EXPIRED medicine & verifies customer cannot add/buy it
    const cat = await Category.findOne({ slug: 'tablets' });
    const expiredMedRes = await request(baseUrl, 'POST', '/medicines', {
      token: adminToken,
      body: {
        name: `Expired Test Med ${uniqueSuffix}`,
        genericName: 'Test Salt',
        brandName: 'TestBrand',
        category: cat._id,
        manufacturer: 'Test Labs',
        batchNumber: `EXP-${uniqueSuffix}`,
        manufacturingDate: '2022-01-01',
        expiryDate: '2024-01-01',
        mrp: 100,
        sellingPrice: 80,
        availableStock: 10,
        prescriptionRequired: false,
      },
    });
    assert.strictEqual(expiredMedRes.status, 201);
    const expiredMed = expiredMedRes.data.medicine;
    assert.strictEqual(expiredMed.availableStock, 0); // Expired batch contributes 0 sellable stock!

    const addExpiredToCart = await request(baseUrl, 'POST', '/cart', {
      token: custToken,
      body: { medicineId: expiredMed._id, quantity: 1 },
    });
    assert.strictEqual(addExpiredToCart.status, 400);
    passed++;

    // 8. Clean up temporary expired test med
    await request(baseUrl, 'DELETE', `/medicines/${expiredMed._id}`, { token: adminToken });

    // 9. FEFO Order + Stock Deduction + Oversell Guard + Cancel Stock Restoration
    const dolo = await Medicine.findOne({ name: 'Dolo 650mg Tablet' });
    const initialStock = dolo.availableStock;
    assert.ok(initialStock >= 2);

    // Try overselling
    const oversell = await request(baseUrl, 'POST', '/cart', {
      token: custToken,
      body: { medicineId: dolo._id, quantity: initialStock + 5 },
    });
    assert.strictEqual(oversell.status, 400);

    // Add 2 units to cart
    const addCart = await request(baseUrl, 'POST', '/cart', {
      token: custToken,
      body: { medicineId: dolo._id, quantity: 2 },
    });
    assert.strictEqual(addCart.status, 200);

    // Place COD order
    const orderRes = await request(baseUrl, 'POST', '/orders', {
      token: custToken,
      body: {
        customerDetails: {
          name: 'Test Customer',
          mobile: `9876${uniqueSuffix}`,
          email: `test_${uniqueSuffix}@example.com`,
          addressLine: '12 MG Road',
          city: 'Bengaluru',
          state: 'Karnataka',
          pinCode: '560001',
        },
        paymentMethod: 'COD',
      },
    });
    assert.strictEqual(orderRes.status, 201);
    const order = orderRes.data.order;
    assert.strictEqual(order.stockDeducted, true);

    const afterOrderDolo = await Medicine.findById(dolo._id);
    assert.strictEqual(afterOrderDolo.availableStock, initialStock - 2);
    passed++;

    // 10. Download GST Invoice PDF
    const invoiceRes = await request(baseUrl, 'GET', `/orders/${order._id}/invoice`, { token: custToken });
    assert.strictEqual(invoiceRes.status, 200);
    assert.ok(invoiceRes.buffer.slice(0, 4).toString() === '%PDF');
    passed++;

    // 11. Cancel Order -> Restores Stock
    const cancelRes = await request(baseUrl, 'PUT', `/orders/${order._id}/cancel`, {
      token: custToken,
      body: { reason: 'Automated test cancellation' },
    });
    assert.strictEqual(cancelRes.status, 200);
    const restoredDolo = await Medicine.findById(dolo._id);
    assert.strictEqual(restoredDolo.availableStock, initialStock);
    passed++;

    // 12. Prescription-required medicine dispatch block + pharmacist verification
    const augmentin = await Medicine.findOne({ name: 'Augmentin 625 Duo Tablet' });
    await request(baseUrl, 'POST', '/cart', {
      token: custToken,
      body: { medicineId: augmentin._id, quantity: 1 },
    });

    // Upload real PNG prescription
    const dummyPng = Buffer.from(
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
      'base64'
    );
    const rxForm = new FormData();
    rxForm.append('patientName', 'Test Patient');
    rxForm.append('doctorName', 'Dr. Verma');
    rxForm.append('file', new Blob([dummyPng], { type: 'image/png' }), 'rx.png');

    const rxUpload = await request(baseUrl, 'POST', '/prescriptions', {
      token: custToken,
      formData: rxForm,
    });
    assert.strictEqual(rxUpload.status, 201);
    assert.strictEqual(rxUpload.data.prescription.status, 'PENDING'); // Never auto-approved!

    // Place Razorpay online order (stock must NOT decrease before payment!)
    const preStockAug = (await Medicine.findById(augmentin._id)).availableStock;
    const rxOrderRes = await request(baseUrl, 'POST', '/orders', {
      token: custToken,
      body: {
        customerDetails: {
          name: 'Test Customer',
          mobile: `9876${uniqueSuffix}`,
          email: `test_${uniqueSuffix}@example.com`,
          addressLine: '12 MG Road',
          city: 'Bengaluru',
          state: 'Karnataka',
          pinCode: '560001',
        },
        paymentMethod: 'RAZORPAY',
        prescriptionId: rxUpload.data.prescription._id,
      },
    });
    assert.strictEqual(rxOrderRes.status, 201);
    assert.strictEqual(rxOrderRes.data.order.stockDeducted, false);
    assert.strictEqual((await Medicine.findById(augmentin._id)).availableStock, preStockAug);

    // Complete sandbox HMAC payment verification -> deducts stock, stays Pending for Rx
    const payRes = await request(baseUrl, 'POST', '/payments/sandbox-complete', {
      token: custToken,
      body: { orderId: rxOrderRes.data.order._id },
    });
    assert.strictEqual(payRes.status, 200);
    assert.strictEqual(payRes.data.order.paymentStatus, 'PAID');
    assert.strictEqual(payRes.data.order.orderStatus, 'Pending');
    assert.strictEqual((await Medicine.findById(augmentin._id)).availableStock, preStockAug - 1);

    // Admin tries to ship BEFORE pharmacist verifies Rx -> MUST FAIL
    const blockedShip = await request(baseUrl, 'PUT', `/orders/${rxOrderRes.data.order._id}/status`, {
      token: adminToken,
      body: { orderStatus: 'Shipped' },
    });
    assert.strictEqual(blockedShip.status, 400);

    // Pharmacist approves Rx -> Now Shipped succeeds!
    const approveRx = await request(baseUrl, 'PUT', `/prescriptions/${rxUpload.data.prescription._id}/status`, {
      token: adminToken,
      body: { status: 'APPROVED' },
    });
    assert.strictEqual(approveRx.status, 200);

    const allowedShip = await request(baseUrl, 'PUT', `/orders/${rxOrderRes.data.order._id}/status`, {
      token: adminToken,
      body: { orderStatus: 'Shipped' },
    });
    assert.strictEqual(allowedShip.status, 200);

    // Refund restores stock cleanly
    await request(baseUrl, 'PUT', `/orders/${rxOrderRes.data.order._id}/status`, {
      token: adminToken,
      body: { orderStatus: 'Refunded' },
    });
    assert.strictEqual((await Medicine.findById(augmentin._id)).availableStock, preStockAug);
    passed++;

    // 13. Reports PDF & Excel
    const pdfRep = await request(baseUrl, 'GET', '/reports/inventory?format=pdf', { token: adminToken });
    assert.strictEqual(pdfRep.status, 200);
    assert.ok(pdfRep.buffer.slice(0, 4).toString() === '%PDF');

    const xlsxRep = await request(baseUrl, 'GET', '/reports/monthly-sales?format=excel', { token: adminToken });
    assert.strictEqual(xlsxRep.status, 200);
    assert.ok(xlsxRep.buffer.length > 500);
    passed++;

    console.log(`[TESTS] All ${passed} integration test suites passed!`);
  } finally {
    server.close();
  }
}

runTests()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error('[TESTS] FAILED:', err);
    process.exit(1);
  });
