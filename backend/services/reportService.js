const PDFDocument = require('pdfkit');
const ExcelJS = require('exceljs');
const Order = require('../models/Order');
const Medicine = require('../models/Medicine');
const MedicineBatch = require('../models/MedicineBatch');
const Purchase = require('../models/Purchase');
const User = require('../models/User');

function getPeriodStart(type) {
  const now = new Date();
  if (type === 'daily-sales') {
    const d = new Date(now);
    d.setHours(0, 0, 0, 0);
    return d;
  }
  if (type === 'weekly-sales') {
    const d = new Date(now);
    d.setDate(d.getDate() - 7);
    return d;
  }
  if (type === 'monthly-sales') {
    const d = new Date(now.getFullYear(), now.getMonth(), 1);
    return d;
  }
  if (type === 'yearly-sales') {
    return new Date(now.getFullYear(), 0, 1);
  }
  return null;
}

async function buildReportData(type) {
  const orders = await Order.find({}).sort({ createdAt: -1 });
  const medicines = await Medicine.find({}).populate('category', 'name');
  const batches = await MedicineBatch.find({}).populate('medicine', 'name brandName');
  const purchases = await Purchase.find({}).populate('supplier', 'name');
  const customers = await User.find({ role: 'CUSTOMER' }).select('-passwordHash');

  const validOrders = orders.filter((o) => !['Cancelled', 'Refunded'].includes(o.orderStatus));

  if (['daily-sales', 'weekly-sales', 'monthly-sales', 'yearly-sales'].includes(type)) {
    const start = getPeriodStart(type);
    const filtered = validOrders.filter((o) => new Date(o.createdAt) >= start);
    const totalRevenue = filtered.reduce((s, o) => s + Number(o.totalAmount || 0), 0);
    const totalTax = filtered.reduce((s, o) => s + Number(o.taxAmount || 0), 0);
    return {
      title: `${type.replace('-', ' ').toUpperCase()} REPORT`,
      summary: {
        ordersCount: filtered.length,
        totalRevenue: Number(totalRevenue.toFixed(2)),
        totalGst: Number(totalTax.toFixed(2)),
        periodStart: start.toISOString().slice(0, 10),
      },
      columns: ['Order #', 'Date', 'Customer', 'Payment', 'Status', 'GST (INR)', 'Total (INR)'],
      rows: filtered.map((o) => [
        o.orderNumber,
        String(o.createdAt).slice(0, 10),
        o.customerDetails?.name || 'Customer',
        `${o.paymentMethod} (${o.paymentStatus})`,
        o.orderStatus,
        Number(o.taxAmount || 0).toFixed(2),
        Number(o.totalAmount || 0).toFixed(2),
      ]),
    };
  }

  if (type === 'inventory') {
    return {
      title: 'INVENTORY STATUS REPORT',
      summary: {
        totalMedicines: medicines.length,
        lowStock: medicines.filter((m) => m.availableStock > 0 && m.availableStock <= (m.minStockLevel || 10)).length,
        outOfStock: medicines.filter((m) => m.availableStock === 0).length,
        totalUnits: medicines.reduce((s, m) => s + Number(m.availableStock || 0), 0),
      },
      columns: ['Medicine', 'Brand', 'Category', 'Batch', 'Expiry', 'Stock', 'Min Level', 'Price (INR)'],
      rows: medicines.map((m) => [
        m.name,
        m.brandName,
        m.category?.name || 'General',
        m.batchNumber,
        String(m.expiryDate).slice(0, 10),
        m.availableStock,
        m.minStockLevel,
        Number(m.sellingPrice || 0).toFixed(2),
      ]),
    };
  }

  if (type === 'expiry') {
    const now = new Date();
    const in90Days = new Date(now.getTime() + 90 * 24 * 60 * 60 * 1000);
    const relevant = batches
      .filter((b) => new Date(b.expiryDate) <= in90Days)
      .sort((a, b) => new Date(a.expiryDate) - new Date(b.expiryDate));
    return {
      title: 'EXPIRY & NEAR-EXPIRY REPORT (90 DAYS)',
      summary: {
        flaggedBatches: relevant.length,
        alreadyExpired: relevant.filter((b) => new Date(b.expiryDate) <= now).length,
        unitsAtRisk: relevant.reduce((s, b) => s + Number(b.quantityAvailable || 0), 0),
      },
      columns: ['Medicine', 'Batch #', 'Mfg Date', 'Expiry Date', 'Avail Qty', 'Status'],
      rows: relevant.map((b) => [
        b.medicine?.name || 'Medicine',
        b.batchNumber,
        String(b.manufacturingDate).slice(0, 10),
        String(b.expiryDate).slice(0, 10),
        b.quantityAvailable,
        new Date(b.expiryDate) <= now ? 'EXPIRED' : 'EXPIRING SOON',
      ]),
    };
  }

  if (type === 'purchase') {
    const totalSpend = purchases.reduce((s, p) => s + Number(p.totalAmount || 0), 0);
    return {
      title: 'SUPPLIER PURCHASE REPORT',
      summary: {
        totalPurchases: purchases.length,
        totalSpend: Number(totalSpend.toFixed(2)),
      },
      columns: ['Purchase #', 'Date', 'Supplier', 'Items', 'Paid (INR)', 'Total (INR)', 'Status'],
      rows: purchases.map((p) => [
        p.purchaseNumber,
        String(p.purchaseDate).slice(0, 10),
        p.supplier?.name || 'Supplier',
        (p.items || []).length,
        Number(p.amountPaid || 0).toFixed(2),
        Number(p.totalAmount || 0).toFixed(2),
        p.paymentStatus,
      ]),
    };
  }

  if (type === 'customer') {
    return {
      title: 'CUSTOMER ANALYTICS REPORT',
      summary: {
        totalCustomers: customers.length,
        activeCustomers: customers.filter((c) => !c.isBlocked).length,
        blockedCustomers: customers.filter((c) => c.isBlocked).length,
      },
      columns: ['Name', 'Email', 'Phone', 'Status', 'Orders', 'Total Spent (INR)'],
      rows: customers.map((c) => {
        const custOrders = validOrders.filter((o) => String(o.user) === String(c._id));
        const spent = custOrders.reduce((s, o) => s + Number(o.totalAmount || 0), 0);
        return [
          c.name,
          c.email,
          c.phone,
          c.isBlocked ? 'Blocked' : 'Active',
          custOrders.length,
          spent.toFixed(2),
        ];
      }),
    };
  }

  // profit-revenue default
  const grossRevenue = validOrders.reduce((s, o) => s + Number(o.totalAmount || 0), 0);
  const purchaseSpend = purchases.reduce((s, p) => s + Number(p.totalAmount || 0), 0);
  const totalGst = validOrders.reduce((s, o) => s + Number(o.taxAmount || 0), 0);
  const netEstimated = grossRevenue - totalGst - purchaseSpend;
  return {
    title: 'PROFIT & REVENUE REPORT',
    summary: {
      grossRevenue: Number(grossRevenue.toFixed(2)),
      totalGstCollected: Number(totalGst.toFixed(2)),
      supplierPurchases: Number(purchaseSpend.toFixed(2)),
      netOperatingMargin: Number(netEstimated.toFixed(2)),
    },
    columns: ['Metric', 'Value (INR)'],
    rows: [
      ['Gross Order Revenue', grossRevenue.toFixed(2)],
      ['Total GST Collected', totalGst.toFixed(2)],
      ['Total Supplier Purchases', purchaseSpend.toFixed(2)],
      ['Net Operating Cashflow', netEstimated.toFixed(2)],
      ['Total Valid Orders', String(validOrders.length)],
    ],
  };
}

function generateReportPdfBuffer(report) {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: 'A4', layout: 'landscape', margin: 36 });
    const chunks = [];
    doc.on('data', (c) => chunks.push(c));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    doc.fillColor('#0877C9').fontSize(18).text(`MedCare Pharmacy - ${report.title}`);
    doc
      .fillColor('#475569')
      .fontSize(9)
      .text(`Generated on: ${new Date().toLocaleString('en-IN')}`);
    doc.moveDown(0.5);

    const summaryText = Object.entries(report.summary || {})
      .map(([k, v]) => `${k}: ${v}`)
      .join('   |   ');
    doc.fillColor('#0F172A').fontSize(10).text(summaryText);
    doc.moveDown(1);

    const colWidth = Math.floor(760 / Math.max(1, report.columns.length));
    let y = doc.y;

    doc.rect(36, y, 760, 22).fill('#0877C9');
    doc.fillColor('#FFFFFF').fontSize(8.5);
    report.columns.forEach((col, i) => {
      doc.text(String(col), 42 + i * colWidth, y + 6, { width: colWidth - 8, ellipsis: true });
    });
    y += 26;

    doc.fillColor('#0F172A').fontSize(8);
    for (const row of report.rows) {
      if (y > 530) {
        doc.addPage();
        y = 40;
      }
      row.forEach((cell, i) => {
        doc.text(String(cell ?? ''), 42 + i * colWidth, y, { width: colWidth - 8, ellipsis: true });
      });
      y += 18;
      doc.moveTo(36, y - 3).lineTo(796, y - 3).strokeColor('#E2E8F0').stroke();
    }

    doc.end();
  });
}

async function generateReportExcelBuffer(report) {
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet('Report');
  sheet.addRow([`MedCare Pharmacy - ${report.title}`]);
  sheet.addRow([`Generated: ${new Date().toLocaleString('en-IN')}`]);
  sheet.addRow([]);
  const headerRow = sheet.addRow(report.columns);
  headerRow.font = { bold: true, color: { argb: 'FFFFFFFF' } };
  headerRow.eachCell((cell) => {
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0877C9' } };
  });
  for (const row of report.rows) {
    sheet.addRow(row);
  }
  sheet.columns.forEach((col) => {
    col.width = 20;
  });
  return workbook.xlsx.writeBuffer();
}

module.exports = {
  buildReportData,
  generateReportPdfBuffer,
  generateReportExcelBuffer,
};
