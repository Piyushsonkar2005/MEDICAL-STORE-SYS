const fs = require('fs');
const path = require('path');
const nodemailer = require('nodemailer');
const env = require('../config/env');

let transporter = null;
if (env.SMTP_HOST && env.SMTP_USER && env.SMTP_PASS) {
  transporter = nodemailer.createTransport({
    host: env.SMTP_HOST,
    port: env.SMTP_PORT,
    secure: env.SMTP_PORT === 465,
    auth: { user: env.SMTP_USER, pass: env.SMTP_PASS },
  });
}

async function sendEmail({ to, subject, html, text }) {
  const payload = {
    from: env.SMTP_FROM,
    to,
    subject,
    text: text || html?.replace(/<[^>]+>/g, ' ') || '',
    html,
    sentAt: new Date().toISOString(),
  };

  if (transporter) {
    try {
      const info = await transporter.sendMail(payload);
      return { delivered: true, messageId: info.messageId };
    } catch (err) {
      console.warn('[Email] SMTP failed, logging to local outbox:', err.message);
    }
  }

  const outboxPath = path.join(env.DATA_DIR, 'email_outbox.json');
  let list = [];
  try {
    if (fs.existsSync(outboxPath)) {
      list = JSON.parse(fs.readFileSync(outboxPath, 'utf8') || '[]');
    }
  } catch {
    list = [];
  }
  list.unshift(payload);
  fs.writeFileSync(outboxPath, JSON.stringify(list.slice(0, 100), null, 2), 'utf8');
  return { delivered: false, mode: 'local-outbox' };
}

module.exports = { sendEmail };
