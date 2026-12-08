const Prescription = require('../models/Prescription');
const Order = require('../models/Order');
const Notification = require('../models/Notification');
const User = require('../models/User');
const { storeUploadedFile } = require('../services/cloudinaryService');
const { sendEmail } = require('../services/emailService');
const { logAudit } = require('../services/auditService');

exports.uploadPrescription = async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'Please upload a prescription image or PDF.' });
    }
    const { patientName, doctorName = '', notes = '', orderId = null } = req.body;
    if (!patientName) {
      return res.status(400).json({ success: false, message: 'Patient name is required.' });
    }

    const fileUrl = await storeUploadedFile(req.file, 'prescriptions');

    // Never auto-approve prescriptions; always start as PENDING pharmacist verification
    const rx = await Prescription.create({
      user: req.user._id,
      order: orderId || null,
      patientName: String(patientName).trim(),
      doctorName: String(doctorName).trim(),
      fileUrl,
      fileName: req.file.originalname,
      mimeType: req.file.mimetype,
      notes,
      status: 'PENDING',
    });

    if (orderId) {
      await Order.findByIdAndUpdate(orderId, {
        prescription: rx._id,
        prescriptionStatus: 'PENDING',
      });
    }

    await Notification.create({
      targetRole: 'ADMIN',
      type: 'PRESCRIPTION',
      title: 'New Prescription Awaiting Verification',
      message: `${req.user.name} uploaded a prescription for patient ${rx.patientName}.`,
      link: '/admin/prescriptions',
    });

    res.status(201).json({
      success: true,
      message: 'Prescription uploaded and queued for pharmacist verification.',
      prescription: rx,
    });
  } catch (err) {
    next(err);
  }
};

exports.listPrescriptions = async (req, res, next) => {
  try {
    const filter = req.user.role === 'ADMIN' ? {} : { user: String(req.user._id) };
    if (req.query.status) filter.status = req.query.status;
    const prescriptions = await Prescription.find(filter)
      .populate('user', 'name email phone')
      .populate('verifiedBy', 'name')
      .sort({ createdAt: -1 });
    res.json({ success: true, prescriptions });
  } catch (err) {
    next(err);
  }
};

exports.verifyPrescriptionStatus = async (req, res, next) => {
  try {
    const { status, rejectionReason = '' } = req.body;
    if (!['APPROVED', 'REJECTED'].includes(status)) {
      return res.status(400).json({ success: false, message: 'Status must be APPROVED or REJECTED.' });
    }
    if (status === 'REJECTED' && !String(rejectionReason).trim()) {
      return res.status(400).json({ success: false, message: 'Please provide a rejection reason for the patient.' });
    }

    const existing = await Prescription.findById(req.params.id);
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Prescription not found.' });
    }

    const updated = await Prescription.findByIdAndUpdate(
      existing._id,
      {
        status,
        rejectionReason: status === 'REJECTED' ? rejectionReason : '',
        verifiedBy: req.user._id,
        verifiedAt: new Date().toISOString(),
      },
      { new: true }
    );

    // Sync any orders referencing this prescription
    const linkedOrders = await Order.find({ prescription: String(existing._id) });
    for (const order of linkedOrders) {
      await Order.findByIdAndUpdate(order._id, { prescriptionStatus: status });
    }

    const customer = await User.findById(existing.user);
    if (customer) {
      await Notification.create({
        user: customer._id,
        targetRole: 'CUSTOMER',
        type: 'PRESCRIPTION',
        title: `Prescription ${status}`,
        message:
          status === 'APPROVED'
            ? `Your prescription for ${existing.patientName} was verified by our pharmacist.`
            : `Your prescription was rejected: ${rejectionReason}`,
        link: '/prescriptions',
      });
      await sendEmail({
        to: customer.email,
        subject: `MedCare Prescription ${status}`,
        html: `<p>Hi ${customer.name},</p><p>Your prescription for <b>${existing.patientName}</b> has been marked as <b>${status}</b>.</p>${
          rejectionReason ? `<p>Reason: ${rejectionReason}</p>` : ''
        }`,
      });
    }

    await logAudit({
      req,
      action: `PRESCRIPTION_${status}`,
      entity: 'Prescription',
      entityId: existing._id,
      details: { patientName: existing.patientName, rejectionReason },
    });

    res.json({ success: true, message: `Prescription ${status.toLowerCase()}.`, prescription: updated });
  } catch (err) {
    next(err);
  }
};
