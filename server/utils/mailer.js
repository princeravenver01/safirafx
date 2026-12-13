const path = require('path');
const fs = require('fs');
const nodemailer = require('nodemailer');

function getTransporter(overridePort = null, overrideHost = null) {
  const port = overridePort || Number(process.env.SMTP_PORT || 465);
  const secure = overridePort ? overridePort === 465 : process.env.SMTP_SECURE !== 'false';
  const host = overrideHost || process.env.SMTP_HOST || 'smtp.hostinger.com';
  return nodemailer.createTransport({
    host,
    port,
    secure,
    connectionTimeout: 8000,
    greetingTimeout: 8000,
    socketTimeout: 10000,
    tls: {
      rejectUnauthorized: false,
    },
    auth: {
      user: process.env.SMTP_USER || 'noreply@vipholdings.vip',
      pass: process.env.SMTP_PASS || 'VIPHolding2026!',
    },
  });
}

function buildOtpEmailHtml({ fullName, otpCode, purpose = 'Security Verification' }) {
  const safeName = String(fullName || 'Valued Member')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
  const safePurpose = String(purpose || 'Security Verification')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
  const digits = String(otpCode || '').split('');

  const digitCells = digits
    .map(
      (d) => `
      <td style="padding: 0 5px;">
        <div style="width: 46px; height: 56px; line-height: 56px; text-align: center; border-radius: 12px; background: #0d0e12; border: 1.5px solid rgba(212, 175, 55, 0.55); color: #f5d77f; font-family: 'Plus Jakarta Sans', 'Segoe UI', monospace; font-size: 26px; font-weight: 800; letter-spacing: 0;">
          ${d}
        </div>
      </td>`
    )
    .join('');

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>SafiraFX — ${safePurpose}</title>
</head>
<body style="margin: 0; padding: 0; background-color: #090a0d; font-family: 'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #F5F5F7;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color: #090a0d; padding: 36px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width: 560px; background: #121318; border: 1px solid rgba(212, 175, 55, 0.35); border-radius: 22px; overflow: hidden; box-shadow: 0 24px 60px rgba(0, 0, 0, 0.65);">
          <!-- Top Metallic Gold Accent Bar -->
          <tr>
            <td style="height: 4px; background: linear-gradient(90deg, #8c6a14 0%, #f5d77f 50%, #d4af37 100%);"></td>
          </tr>

          <!-- Brand Header -->
          <tr>
            <td style="padding: 26px 32px 20px; border-bottom: 1px solid rgba(192, 198, 208, 0.1);">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
                <tr>
                  <td>
                    <img src="cid:safirafx-logo" alt="SafiraFX" style="height: 64px; width: auto; display: block;" />
                  </td>
                  <td align="right">
                    <span style="display: inline-block; padding: 5px 12px; border-radius: 999px; background: rgba(212, 175, 55, 0.14); border: 1px solid rgba(212, 175, 55, 0.38); color: #f5d77f; font-size: 11px; font-weight: 700; letter-spacing: 0.06em; text-transform: uppercase;">
                      ${safePurpose}
                    </span>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Body Content -->
          <tr>
            <td style="padding: 30px 32px 24px;">
              <p style="margin: 0 0 10px; font-size: 14px; color: #94A3B8;">
                Hello, <strong style="color: #F8FAFC;">${safeName}</strong>
              </p>
              <h1 style="margin: 0 0 12px; font-size: 22px; font-weight: 800; color: #F8FAFC; letter-spacing: -0.02em;">
                Your One-Time Verification Code
              </h1>
              <p style="margin: 0 0 24px; font-size: 14px; line-height: 1.6; color: #CBD5E1;">
                Use the 6-digit security code below to authorize your <strong style="color: #AFFE04;">${safePurpose}</strong> request on SafiraFX.
              </p>

              <!-- OTP Box -->
              <div style="padding: 22px 16px; border-radius: 16px; background: #101A2C; border: 1px solid rgba(175, 254, 4, 0.22); text-align: center; margin-bottom: 22px;">
                <table role="presentation" cellspacing="0" cellpadding="0" border="0" align="center">
                  <tr>
                    ${digitCells}
                  </tr>
                </table>
                <div style="margin-top: 14px; font-size: 12px; color: #94A3B8;">
                  This code expires in <strong style="color: #AFFE04;">15 minutes</strong>.
                </div>
              </div>

              <!-- Security Notice -->
              <div style="padding: 14px 16px; border-radius: 12px; background: rgba(248, 113, 113, 0.07); border: 1px solid rgba(248, 113, 113, 0.2); font-size: 12.5px; line-height: 1.55; color: #CBD5E1;">
                <strong style="color: #FCA5A5;">Security Notice:</strong> SafiraFX staff will never ask you for this verification code. If you did not initiate this request, please ignore this email and review your account security settings immediately.
              </div>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="padding: 18px 32px 26px; border-top: 1px solid rgba(255, 255, 255, 0.06); text-align: center;">
              <p style="margin: 0 0 4px; font-size: 12px; color: #64748B;">
                SafiraFX • Quantitative Asset &amp; Yield Architecture
              </p>
              <p style="margin: 0; font-size: 11px; color: #475569;">
                Automated security message from noreply@vipholdings.vip — please do not reply.
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

async function sendOtpEmail({ to, fullName, otpCode, purpose = 'Security Verification' }) {
  const smtpUser = (process.env.SMTP_USER || 'noreply@vipholdings.vip').trim();
  const subject = `SafiraFX — ${otpCode} is your ${purpose} code`;
  const logoPath = path.join(__dirname, '..', '..', 'client', 'public', 'logo_W.png');
  const attachments = fs.existsSync(logoPath)
    ? [{ filename: 'safirafx-logo.png', path: logoPath, cid: 'safirafx-logo' }]
    : [];

  const mailOptions = {
    from: { name: 'SafiraFX', address: smtpUser },
    envelope: { from: smtpUser, to },
    to,
    subject,
    text: `Hello ${fullName || 'Member'}, your SafiraFX ${purpose} OTP code is ${otpCode}. It expires in 15 minutes. Never share this code with anyone.`,
    html: buildOtpEmailHtml({ fullName, otpCode, purpose }),
    attachments,
  };

  try {
    return await getTransporter().sendMail(mailOptions);
  } catch (primaryErr) {
    const primaryPort = Number(process.env.SMTP_PORT || 465);
    const fallbackPort = primaryPort === 465 ? 587 : 465;
    console.warn(`Primary SMTP port ${primaryPort} failed (${primaryErr.message}); retrying on port ${fallbackPort}...`);
    return await getTransporter(fallbackPort).sendMail(mailOptions);
  }
}

module.exports = {
  sendOtpEmail,
  buildOtpEmailHtml,
};

