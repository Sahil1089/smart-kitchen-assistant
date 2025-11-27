const nodemailer = require('nodemailer');

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: process.env.SMTP_PORT || 587,
  secure: false,
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS
  }
});

async function sendExpiryEmail(to, grocery, daysLeft) {
  const subject = `Expiry alert: ${grocery.name} — ${daysLeft} day(s) left`;
  const text = `Your item "${grocery.name}" will expire in ${daysLeft} day(s) on ${new Date(grocery.expiryDate).toLocaleDateString()}.\n\nRegards,\nSmart Kitchen`;
  await transporter.sendMail({ from: process.env.FROM_EMAIL, to, subject, text });
}

module.exports = { sendExpiryEmail };
