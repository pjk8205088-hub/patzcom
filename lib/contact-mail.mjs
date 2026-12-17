import nodemailer from 'nodemailer';

// Customer-facing address and the private mailbox that receives website inquiries
// are intentionally separate. The latter must never be rendered in storefront UI.
const publicAddress = process.env.PATZCOM_PUBLIC_EMAIL || 'sales@patzcom.com';
const destination = process.env.PATZCOM_CONTACT_NOTIFY_TO || process.env.PATZCOM_ORDER_NOTIFY_TO || 'partscombined@gmail.com';

function messageSubject(createdAt) {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Seoul',
    year: 'numeric', month: 'long', day: 'numeric',
    hour: 'numeric', minute: '2-digit', hour12: true,
  }).formatToParts(new Date(createdAt || Date.now()));
  const value = (type) => parts.find((part) => part.type === type)?.value;
  return `New customer message on ${value('month')} ${value('day')}, ${value('year')} at ${value('hour')}:${value('minute')} ${value('dayPeriod').toLowerCase()}`;
}

function messageSubject(createdAt) {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Seoul',
    year: 'numeric', month: 'long', day: 'numeric',
    hour: 'numeric', minute: '2-digit', hour12: true,
  }).formatToParts(new Date(createdAt || Date.now()));
  const value = (type) => parts.find((part) => part.type === type)?.value;
  return `New customer message on ${value('month')} ${value('day')}, ${value('year')} at ${value('hour')}:${value('minute')} ${value('dayPeriod').toLowerCase()}`;
}

function configured() {
  if (process.env.RESEND_API_KEY) return Boolean(process.env.CONTACT_FROM_EMAIL);
  return Boolean(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS);
}

export async function sendContactMessage(message) {
  const content = {
    subject: messageSubject(message.created_at),
    text: `Name: ${message.name}\nEmail: ${message.email}\nVehicle: ${message.vehicle || '-'}\n\n${message.message}`,
  };
  const replyTo = message.email || publicAddress;
  if (process.env.RESEND_API_KEY) {
    if (!configured()) throw new Error('CONTACT_FROM_EMAIL is required for Resend.');
    const headers = {
      Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
      'Content-Type': 'application/json',
    };
    if (message.id) headers['Idempotency-Key'] = `contact/${message.id}`;
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers,
      signal: AbortSignal.timeout(10000),
      body: JSON.stringify({
        ...content, from: process.env.CONTACT_FROM_EMAIL, to: [destination], reply_to: replyTo,
      }),
    });
    if (!response.ok || !(await response.json()).id) {
      throw new Error(`Resend did not confirm delivery request (HTTP ${response.status}).`);
    }
    return;
  }
  if (!configured()) throw new Error('SMTP is not configured. Set SMTP_HOST, SMTP_USER, and SMTP_PASS in Railway.');
  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT || 587),
    secure: String(process.env.SMTP_SECURE || '').toLowerCase() === 'true',
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
  });
  await transporter.sendMail({
    from: process.env.SMTP_FROM || process.env.SMTP_USER,
    to: destination,
    replyTo,
    ...content,
  });
}

export function contactMailConfigured() { return configured(); }
