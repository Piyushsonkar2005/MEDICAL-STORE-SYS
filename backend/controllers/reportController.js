const {
  buildReportData,
  generateReportPdfBuffer,
  generateReportExcelBuffer,
} = require('../services/reportService');

const ALLOWED_TYPES = [
  'daily-sales',
  'weekly-sales',
  'monthly-sales',
  'yearly-sales',
  'inventory',
  'expiry',
  'purchase',
  'customer',
  'profit-revenue',
];

exports.getReport = async (req, res, next) => {
  try {
    const type = req.params.type;
    if (!ALLOWED_TYPES.includes(type)) {
      return res.status(400).json({
        success: false,
        message: `Unsupported report type. Choose from: ${ALLOWED_TYPES.join(', ')}`,
      });
    }

    const format = String(req.query.format || 'json').toLowerCase();
    const report = await buildReportData(type);

    if (format === 'pdf') {
      const pdfBuf = await generateReportPdfBuffer(report);
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename="MedCare-${type}-report.pdf"`);
      return res.send(pdfBuf);
    }

    if (format === 'excel' || format === 'xlsx') {
      const xlsxBuf = await generateReportExcelBuffer(report);
      res.setHeader(
        'Content-Type',
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
      );
      res.setHeader('Content-Disposition', `attachment; filename="MedCare-${type}-report.xlsx"`);
      return res.send(Buffer.from(xlsxBuf));
    }

    res.json({ success: true, type, report });
  } catch (err) {
    next(err);
  }
};
