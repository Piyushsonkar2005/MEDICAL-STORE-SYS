const AuditLog = require('../models/AuditLog');

async function logAudit({ req, actor, action, entity, entityId = '', details = {} }) {
  try {
    const user = actor || (req && req.user) || null;
    await AuditLog.create({
      actor: user ? user._id : null,
      actorEmail: user ? user.email : '',
      actorRole: user ? user.role : '',
      action,
      entity,
      entityId: entityId ? String(entityId) : '',
      details,
      ipAddress: req ? req.ip || req.headers['x-forwarded-for'] || '' : '',
    });
  } catch (err) {
    console.error('[AuditLog] Failed to record audit log:', err.message);
  }
}

module.exports = { logAudit };
