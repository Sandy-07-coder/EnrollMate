import { Resend } from "resend";

function getResendClient() {
  const key = process.env.RESEND_API_KEY;
  if (!key) return null;
  return new Resend(key);
}

export async function sendVerificationEmail(to, rawToken) {
  const clientUrl = (process.env.CLIENT_URL || "http://localhost:5173").replace(/\/$/, "");
  const link = `${clientUrl}/verify-email?token=${encodeURIComponent(rawToken)}`;
  const resend = getResendClient();

  if (!resend) {
    console.log(`[DEV] Email verification link for ${to}: ${link}`);
    return;
  }

  await resend.emails.send({
    from: process.env.EMAIL_FROM || "EnrollMate <onboarding@resend.dev>",
    to,
    subject: "Confirm your EnrollMate email",
    html: `
      <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; color: #242424; max-width: 480px; margin: 0 auto; padding: 24px;">
        <h2 style="margin: 0 0 12px;">Confirm your email</h2>
        <p style="margin: 0 0 20px; color: #666; line-height: 1.5;">
          Click the button below to verify your email for EnrollMate. This link expires in 24 hours.
        </p>
        <a href="${link}" style="display: inline-block; background: #2563eb; color: #fff; text-decoration: none; padding: 10px 20px; border-radius: 8px; font-weight: 600;">
          Verify Email
        </a>
        <p style="margin: 20px 0 0; font-size: 12px; color: #898989;">
          Or paste this link: ${link}
        </p>
      </div>
    `,
  });
}

export async function sendPasswordResetEmail(to, rawToken) {
  const clientUrl = (process.env.CLIENT_URL || "http://localhost:5173").replace(/\/$/, "");
  const link = `${clientUrl}/reset-password?token=${encodeURIComponent(rawToken)}`;
  const resend = getResendClient();

  if (!resend) {
    console.log(`[DEV] Password reset link for ${to}: ${link}`);
    return;
  }

  await resend.emails.send({
    from: process.env.EMAIL_FROM || "EnrollMate <onboarding@resend.dev>",
    to,
    subject: "Reset your EnrollMate password",
    html: `
      <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; color: #242424; max-width: 480px; margin: 0 auto; padding: 24px;">
        <h2 style="margin: 0 0 12px;">Reset password</h2>
        <p style="margin: 0 0 20px; color: #666; line-height: 1.5;">
          Click below to choose a new password. This link expires in 1 hour.
        </p>
        <a href="${link}" style="display: inline-block; background: #2563eb; color: #fff; text-decoration: none; padding: 10px 20px; border-radius: 8px; font-weight: 600;">
          Reset Password
        </a>
      </div>
    `,
  });
}
