import nodemailer from 'nodemailer';
import NodeCache from 'node-cache';

// OTPs expire after 10 minutes (600 seconds)
export const otpCache = new NodeCache({ stdTTL: 600 });

let transporter;

const getTransporter = () => {
  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST || 'smtp.gmail.com',
      port: Number(process.env.SMTP_PORT) || 587,
      secure: process.env.SMTP_SECURE === 'true', // true for 465, false for other ports
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });
  }
  return transporter;
};

export const generateOTP = () => Math.floor(100000 + Math.random() * 900000).toString();

// key prefix helps separate different purposes (registration vs password-reset)
export const setOTP = (email, purpose, code) => {
  otpCache.set(`${purpose}:${email.toLowerCase()}`, code);
};

export const getOTP = (email, purpose) => {
  return otpCache.get(`${purpose}:${email.toLowerCase()}`);
};

export const clearOTP = (email, purpose) => {
  otpCache.del(`${purpose}:${email.toLowerCase()}`);
};

export const sendOTPEmail = async (email, code, purpose = 'verify') => {
  const subject =
    purpose === 'reset'
      ? 'RightKnow - Password Reset Code'
      : 'RightKnow - Email Verification Code';

  const heading =
    purpose === 'reset' ? 'Reset your password' : 'Verify your email address';

  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 480px; margin: 0 auto; padding: 24px; border: 1px solid #e4e8f2; border-radius: 12px;">
      <h2 style="color: #343d5a;">${heading}</h2>
      <p style="color: #5a6478; font-size: 14px;">Use the verification code below to continue. This code will expire in 10 minutes.</p>
      <div style="text-align: center; margin: 24px 0;">
        <span style="display: inline-block; font-size: 28px; font-weight: 700; letter-spacing: 6px; color: #2f9368; background: #f0fdf4; padding: 12px 24px; border-radius: 8px;">${code}</span>
      </div>
      <p style="color: #9aa3b8; font-size: 12px;">If you did not request this, you can safely ignore this email.</p>
    </div>
  `;

  await getTransporter().sendMail({
    from: process.env.SMTP_FROM || process.env.SMTP_USER,
    to: email,
    subject,
    html,
  });
};
