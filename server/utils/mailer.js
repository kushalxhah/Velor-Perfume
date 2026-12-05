import nodemailer from 'nodemailer';

function createMailTransporter() {
  const user = (process.env.SMTP_USER || process.env.ADMIN_EMAIL || '').trim();
  const rawPass = (process.env.SMTP_PASS || '').replace(/\s+/g, '');

  if (!user || !rawPass) {
    throw new Error('SMTP credentials (SMTP_USER / SMTP_PASS) are not configured on the server.');
  }

  return {
    sender: user,
    transporter: nodemailer.createTransport({
      service: 'gmail',
      auth: {
        user,
        pass: rawPass,
      },
    }),
  };
}

export async function sendOtpEmail({ to, otp, portal = 'user', purpose = 'reset' }) {
  const { sender, transporter } = createMailTransporter();
  const label = portal === 'admin' ? 'Admin Portal' : 'VELOR Account';
  const isSignup = purpose === 'signup';
  const subject = isSignup
    ? `Your VELOR Account Verification OTP: ${otp}`
    : `Your VELOR ${label} Password Reset OTP: ${otp}`;
  const heading = isSignup ? 'Email Verification' : 'Password Reset Verification';
  const description = isSignup
    ? 'Enter the 6-digit verification code below to verify your email and complete your VELOR account setup.'
    : 'Enter the 6-digit verification code below to continue resetting your password.';

  await transporter.sendMail({
    from: `"VELOR Perfumes" <${sender}>`,
    to,
    subject,
    text: `${heading}: Your VELOR verification code is ${otp}. It expires in 10 minutes.`,
    html: `
      <div style="font-family: Georgia, serif; background: #faf7f2; padding: 32px; color: #23201e;">
        <div style="max-width: 480px; margin: 0 auto; background: #ffffff; border: 1px solid rgba(196, 155, 82, 0.35); border-radius: 18px; padding: 28px; text-align: center;">
          <p style="font-size: 11px; letter-spacing: 0.24em; color: #b1863a; margin: 0 0 8px;">VELOR PERFUMES · ${label.toUpperCase()}</p>
          <h2 style="margin: 0 0 12px; font-size: 22px; color: #23201e;">${heading}</h2>
          <p style="font-family: sans-serif; font-size: 14px; color: #5b534c; line-height: 1.6; margin: 0 0 22px;">
            ${description}
          </p>
          <div style="display: inline-block; padding: 14px 28px; border-radius: 12px; background: #faf7f2; border: 1px solid #c49b52; font-family: monospace; font-size: 28px; font-weight: 700; letter-spacing: 0.26em; color: #9f7832;">
            ${otp}
          </div>
          <p style="font-family: sans-serif; font-size: 12px; color: #8c8278; margin: 20px 0 0;">
            This code expires in 10 minutes. If you did not request this, you can safely ignore this email.
          </p>
        </div>
      </div>
    `,
  });
}
