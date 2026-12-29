import nodemailer from 'nodemailer';

export type Mail = { to: string; subject: string; text: string; attachments?: { filename: string; content: Buffer }[] };
export type Mailer = { send(mail: Mail): Promise<string> };

/** Any SMTP service. Nothing is emailed unless SMTP_HOST, SMTP_USER, SMTP_PASS and MAIL_FROM are all set. */
export function createMailer(env = process.env): Mailer | undefined {
  const { SMTP_HOST: host, SMTP_USER: user, SMTP_PASS: pass, MAIL_FROM: from } = env;
  if (!host || !user || !pass || !from) return undefined;
  const port = Number(env.SMTP_PORT || 465);
  const transport = nodemailer.createTransport({ host, port, secure: port === 465, requireTLS: true, auth: { user, pass },
    connectionTimeout: 10_000, greetingTimeout: 10_000, socketTimeout: 20_000 });
  return { send: async mail => (await transport.sendMail({ from, ...mail })).messageId };
}
