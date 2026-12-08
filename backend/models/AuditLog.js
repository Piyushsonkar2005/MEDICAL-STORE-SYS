const { createModel } = require('./modelFactory');

const AuditLog = createModel('AuditLog', {
  actor: { type: 'ObjectId', ref: 'User', default: null },
  actorEmail: { type: String, default: '' },
  actorRole: { type: String, default: '' },
  action: { type: String, required: true },
  entity: { type: String, required: true },
  entityId: { type: String, default: '' },
  details: { type: Object, default: {} },
  ipAddress: { type: String, default: '' },
});

module.exports = AuditLog;
