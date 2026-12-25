import nodemailer from 'nodemailer';

export interface ServerEmailPayload {
  to: string | string[];
  subject: string;
  text?: string;
  html?: string;
}

export interface ServerEmailResult {
  delivered: boolean;
  emailConfigured: boolean;
  provider: 'smtp' | 'resend' | 'brevo' | null;
  from: string;
  id?: string;
  error?: string;
}

function parseFromHeader(rawFrom: string): { name: string; email: string } {
  const match = rawFrom.match(/^\s*(.+?)\s*<([^>]+)>\s*$/);
  if (match) {
    return {
      name: match[1].replace(/^["']|["']$/g, '').trim() || 'Campora OS',
      email: match[2].trim(),
    };
  }
  return { name: 'Campora OS', email: rawFrom.trim() };
}

export async function sendServerEmail(payload: ServerEmailPayload): Promise<ServerEmailResult> {
  const smtpUser = process.env.SMTP_USER?.trim();
  const smtpPass = process.env.SMTP_PASS?.trim();
  const smtpHost = process.env.SMTP_HOST?.trim() || 'smtp.gmail.com';
  const smtpPort = Number(process.env.SMTP_PORT?.trim() || 465);

  const resendApiKey = process.env.RESEND_API_KEY?.trim();
  const brevoApiKey = process.env.BREVO_API_KEY?.trim();

  const validSmtpEmail = smtpUser && smtpUser.includes('@') ? smtpUser : null;
  const fromAddress =
    process.env.EMAIL_FROM_ADDRESS?.trim() ||
    (validSmtpEmail ? `Campora OS <${validSmtpEmail}>` : 'Campora OS <onboarding@resend.dev>');

  if (
    smtpUser &&
    smtpPass &&
    !smtpUser.includes('your_email') &&
    !smtpPass.includes('your_app_password')
  ) {
    try {
      const transporter = nodemailer.createTransport({
        host: smtpHost,
        port: smtpPort,
        secure: smtpPort === 465,
        auth: {
          user: smtpUser,
          pass: smtpPass,
        },
      });

      const info = await transporter.sendMail({
        from: fromAddress,
        to: Array.isArray(payload.to) ? payload.to.join(', ') : payload.to,
        subject: payload.subject,
        text: payload.text,
        html: payload.html || (payload.text ? `<p>${payload.text}</p>` : undefined),
      });

      return {
        delivered: true,
        emailConfigured: true,
        provider: 'smtp',
        from: fromAddress,
        id: info.messageId,
      };
    } catch (smtpErr: any) {
      console.warn('SMTP email delivery failed:', smtpErr?.message || smtpErr);
      return {
        delivered: false,
        emailConfigured: true,
        provider: 'smtp',
        from: fromAddress,
        error: smtpErr?.message || 'SMTP delivery failed.',
      };
    }
  }

  if (resendApiKey && !resendApiKey.includes('your_resend_api_key_here')) {
    try {
      const response = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${resendApiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: fromAddress,
          to: Array.isArray(payload.to) ? payload.to : [payload.to],
          subject: payload.subject,
          html: payload.html || (payload.text ? `<p>${payload.text}</p>` : undefined),
          text: payload.text,
        }),
      });

      if (!response.ok) {
        const errBody = await response.text();
        console.warn('Email provider returned an error:', errBody);
        return {
          delivered: false,
          emailConfigured: true,
          provider: 'resend',
          from: fromAddress,
          error: errBody,
        };
      }

      const data = await response.json();
      return {
        delivered: true,
        emailConfigured: true,
        provider: 'resend',
        from: fromAddress,
        id: data.id,
      };
    } catch (err: any) {
      console.warn('Resend email delivery failed:', err?.message || err);
      return {
        delivered: false,
        emailConfigured: true,
        provider: 'resend',
        from: fromAddress,
        error: err?.message || 'Resend delivery failed.',
      };
    }
  }

  if (brevoApiKey && !brevoApiKey.includes('your_brevo_api_key_here')) {
    try {
      const sender = parseFromHeader(fromAddress);
      const recipients = (Array.isArray(payload.to) ? payload.to : [payload.to]).map((email) => ({
        email,
      }));
      const response = await fetch('https://api.brevo.com/v3/smtp/email', {
        method: 'POST',
        headers: {
          'api-key': brevoApiKey,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          sender,
          to: recipients,
          subject: payload.subject,
          htmlContent: payload.html || (payload.text ? `<p>${payload.text}</p>` : undefined),
          textContent: payload.text,
        }),
      });

      if (!response.ok) {
        const errBody = await response.text();
        console.warn('Brevo email delivery returned an error:', errBody);
        return {
          delivered: false,
          emailConfigured: true,
          provider: 'brevo',
          from: fromAddress,
          error: errBody,
        };
      }

      const data = await response.json();
      return {
        delivered: true,
        emailConfigured: true,
        provider: 'brevo',
        from: fromAddress,
        id: data.messageId,
      };
    } catch (err: any) {
      console.warn('Brevo email delivery failed:', err?.message || err);
      return {
        delivered: false,
        emailConfigured: true,
        provider: 'brevo',
        from: fromAddress,
        error: err?.message || 'Brevo delivery failed.',
      };
    }
  }

  return {
    delivered: false,
    emailConfigured: false,
    provider: null,
    from: fromAddress,
  };
}
