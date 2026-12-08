const PDFDocument = require('pdfkit');

function formatCurrency(val) {
  return `INR ${Number(val || 0).toFixed(2)}`;
}

function generateInvoicePdfBuffer({ order, items, settings }) {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: 'A4', margin: 45 });
    const chunks = [];
    doc.on('data', (chunk) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    const storeName = settings?.storeName || 'MedCare Pharmacy & Wellness';
    const storeAddress = settings?.storeAddress || '24, MG Road, Bengaluru 560038';
    const gstNo = settings?.gstNumber || '29AABCM1234F1Z5';
    const dlNo = settings?.drugLicenseNumber || 'KA-BLR-20B-21B-2026-00419';

    // Header
    doc
      .fillColor('#0877C9')
      .fontSize(20)
      .text(storeName, 45, 45)
      .fillColor('#334155')
      .fontSize(9)
      .text(storeAddress, 45, 70)
      .text(`GSTIN: ${gstNo}  |  Drug License: ${dlNo}`, 45, 84)
      .text(`Phone: ${settings?.contactNumber || '+91 80 4123 7890'}  |  Email: ${settings?.emailAddress || 'care@medcare.in'}`, 45, 98);

    doc
      .fillColor('#0F172A')
      .fontSize(16)
      .text('TAX INVOICE', 400, 45, { align: 'right' })
      .fontSize(9)
      .fillColor('#475569')
      .text(`Invoice #: INV-${order.orderNumber}`, 350, 68, { align: 'right' })
      .text(`Order #: ${order.orderNumber}`, 350, 82, { align: 'right' })
      .text(`Date: ${new Date(order.createdAt).toLocaleDateString('en-IN')}`, 350, 96, { align: 'right' });

    doc.moveTo(45, 120).lineTo(550, 120).strokeColor('#CBD5E1').stroke();

    // Billing & Order Meta
    const c = order.customerDetails || {};
    doc
      .fillColor('#0F172A')
      .fontSize(10)
      .text('Billed & Shipped To:', 45, 134)
      .fontSize(9.5)
      .fillColor('#334155')
      .text(c.name || 'Customer', 45, 150)
      .text(`${c.addressLine || ''}`, 45, 164)
      .text(`${c.city || ''}, ${c.state || ''} - ${c.pinCode || ''}`, 45, 178)
      .text(`Mobile: ${c.mobile || ''}  |  Email: ${c.email || ''}`, 45, 192);

    doc
      .fillColor('#0F172A')
      .fontSize(10)
      .text('Payment & Status:', 350, 134, { align: 'right' })
      .fontSize(9.5)
      .fillColor('#334155')
      .text(`Method: ${order.paymentMethod}`, 350, 150, { align: 'right' })
      .text(`Payment: ${order.paymentStatus}`, 350, 164, { align: 'right' })
      .text(`Order Status: ${order.orderStatus}`, 350, 178, { align: 'right' })
      .text(`Rx Status: ${order.prescriptionStatus}`, 350, 192, { align: 'right' });

    // Table Header
    let y = 225;
    doc.rect(45, y, 505, 22).fill('#0877C9');
    doc
      .fillColor('#FFFFFF')
      .fontSize(9)
      .text('#', 52, y + 6)
      .text('Medicine / Batch', 72, y + 6)
      .text('Qty', 280, y + 6, { width: 35, align: 'right' })
      .text('Rate', 325, y + 6, { width: 65, align: 'right' })
      .text('GST', 400, y + 6, { width: 55, align: 'right' })
      .text('Total', 465, y + 6, { width: 78, align: 'right' });

    y += 28;
    doc.fillColor('#0F172A');

    items.forEach((item, index) => {
      if (y > 700) {
        doc.addPage();
        y = 50;
      }
      const batches = (item.batchAllocations || [])
        .map((b) => `${b.batchNumber} (Exp ${String(b.expiryDate).slice(0, 7)})`)
        .join(', ');

      doc
        .fontSize(9)
        .fillColor('#0F172A')
        .text(String(index + 1), 52, y)
        .text(item.medicineName, 72, y, { width: 200 })
        .text(String(item.quantity), 280, y, { width: 35, align: 'right' })
        .text(formatCurrency(item.unitPrice), 325, y, { width: 65, align: 'right' })
        .text(`${item.gstPercent || 12}% (${formatCurrency(item.taxAmount)})`, 390, y, { width: 70, align: 'right' })
        .text(formatCurrency(item.lineTotal), 465, y, { width: 78, align: 'right' });

      if (batches) {
        doc.fontSize(7.5).fillColor('#64748B').text(`Batch: ${batches}`, 72, y + 12, { width: 205 });
        y += 26;
      } else {
        y += 18;
      }
      doc.moveTo(45, y).lineTo(550, y).strokeColor('#E2E8F0').stroke();
      y += 6;
    });

    // Summary Totals
    y += 10;
    const summaryX = 350;
    const drawSummaryRow = (label, value, bold = false) => {
      doc
        .fontSize(bold ? 10.5 : 9.5)
        .fillColor(bold ? '#0877C9' : '#334155')
        .text(label, summaryX, y, { width: 110, align: 'right' })
        .text(value, 465, y, { width: 78, align: 'right' });
      y += bold ? 18 : 15;
    };

    drawSummaryRow('Subtotal:', formatCurrency(order.subtotal));
    drawSummaryRow('Discount Savings:', `- ${formatCurrency(order.discountAmount)}`);
    const halfTax = Number(order.taxAmount || 0) / 2;
    drawSummaryRow('CGST (Included):', formatCurrency(halfTax));
    drawSummaryRow('SGST (Included):', formatCurrency(halfTax));
    drawSummaryRow('Delivery Charges:', formatCurrency(order.deliveryCharge));
    doc.moveTo(360, y).lineTo(545, y).strokeColor('#CBD5E1').stroke();
    y += 6;
    drawSummaryRow('Grand Total:', formatCurrency(order.totalAmount), true);

    // Footer
    doc
      .fontSize(8)
      .fillColor('#64748B')
      .text(
        `Authorized Pharmacist: ${settings?.pharmacistName || 'Dr. Aarav Sharma'}  |  This is a computer-generated GST invoice.`,
        45,
        760,
        { align: 'center', width: 505 }
      );

    doc.end();
  });
}

module.exports = { generateInvoicePdfBuffer };
