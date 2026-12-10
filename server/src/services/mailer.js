import nodemailer from 'nodemailer';
import { env } from '../config/env.js';

let transport;
export async function sendOtpMail(to, name, code) {
  const { host, port, user, pass } = env.smtp;
  if (!user) {
    if (env.nodeEnv === 'production') throw new Error('SMTP is not configured');
    console.log(`[DEV] Verification code for ${to}: ${code}`);
    return;
  }
  transport ||= nodemailer.createTransport({ host, port, secure: port === 465, auth: { user, pass } });
  await transport.sendMail({
    from: `"RoadRescue" <${user}>`,
    to,
    subject: `${code} is your RoadRescue verification code`,
    text: `Hello ${name},\n\nYour verification code is ${code}. It is valid for 10 minutes.\n\nIf you did not create this account, ignore this email.`,
  });
}
