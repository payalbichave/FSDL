const nodemailer = require('nodemailer');

// For development/hackathon: use Ethereal (fake SMTP) if no real config
let transporter;

async function getTransporter() {
  if (transporter) return transporter;

  if (process.env.SMTP_HOST) {
    // Production config
    transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: parseInt(process.env.SMTP_PORT) || 587,
      secure: process.env.SMTP_SECURE === 'true',
      auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
    });
  } else {
    // Hackathon fallback: Ethereal fake email (no real sending)
    const testAccount = await nodemailer.createTestAccount();
    transporter = nodemailer.createTransport({
      host: 'smtp.ethereal.email',
      port: 587,
      secure: false,
      auth: { user: testAccount.user, pass: testAccount.pass },
    });
    console.log(`[Email] Using Ethereal test account: ${testAccount.user}`);
  }

  return transporter;
}

/**
 * Send an email
 */
async function sendEmail({ to, subject, html }) {
  const t = await getTransporter();
  const info = await t.sendMail({
    from: process.env.SMTP_FROM || '"Campus Connect" <noreply@campusconnect.fcrit.ac.in>',
    to,
    subject,
    html,
  });

  // Log preview URL for Ethereal (dev only)
  const previewUrl = nodemailer.getTestMessageUrl(info);
  if (previewUrl) console.log(`[Email] Preview: ${previewUrl}`);

  return info;
}

/**
 * Send OTP email
 */
async function sendOTP(email, otp, name) {
  return sendEmail({
    to: email,
    subject: 'Campus Connect - Email Verification OTP',
    html: `
      <div style="font-family:Inter,sans-serif;max-width:420px;margin:0 auto;padding:30px;background:#fff;border-radius:12px;border:1px solid #eee">
        <div style="text-align:center;margin-bottom:20px">
          <h2 style="color:#A73121;font-family:'Playfair Display',serif;margin:0">Campus Connect</h2>
          <p style="color:#888;font-size:13px">FCRIT Academic Portal</p>
        </div>
        <p style="color:#333;font-size:14px">Hi <strong>${name}</strong>,</p>
        <p style="color:#555;font-size:14px">Your verification code is:</p>
        <div style="text-align:center;margin:24px 0">
          <span style="font-size:32px;font-weight:700;letter-spacing:8px;color:#A73121;background:#fdf2f2;padding:12px 24px;border-radius:8px">${otp}</span>
        </div>
        <p style="color:#888;font-size:12px;text-align:center">This code expires in 10 minutes. Do not share it with anyone.</p>
      </div>
    `,
  });
}

/**
 * Send password reset email
 */
async function sendPasswordReset(email, resetToken, name) {
  const resetUrl = `${process.env.CLIENT_URL || 'http://localhost:3000'}/reset-password?token=${resetToken}`;
  return sendEmail({
    to: email,
    subject: 'Campus Connect - Password Reset',
    html: `
      <div style="font-family:Inter,sans-serif;max-width:420px;margin:0 auto;padding:30px;background:#fff;border-radius:12px;border:1px solid #eee">
        <div style="text-align:center;margin-bottom:20px">
          <h2 style="color:#A73121;font-family:'Playfair Display',serif;margin:0">Campus Connect</h2>
        </div>
        <p style="color:#333;font-size:14px">Hi <strong>${name}</strong>,</p>
        <p style="color:#555;font-size:14px">Click below to reset your password:</p>
        <div style="text-align:center;margin:24px 0">
          <a href="${resetUrl}" style="background:#A73121;color:#fff;padding:12px 28px;border-radius:8px;text-decoration:none;font-weight:500;font-size:14px;display:inline-block">Reset Password</a>
        </div>
        <p style="color:#888;font-size:12px;text-align:center">This link expires in 1 hour. If you didn't request this, ignore this email.</p>
      </div>
    `,
  });
}

module.exports = { sendEmail, sendOTP, sendPasswordReset };
