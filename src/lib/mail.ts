import "server-only";
import nodemailer, { type Transporter } from "nodemailer";
import { env } from "./env";

let transporter: Transporter | undefined;

export const mailEnabled = () => Boolean(env().SMTP_URL);
/** Sin SMTP, en desarrollo el enlace se muestra en la consola para poder probar el flujo. */
export const mailAvailable = () => mailEnabled() || process.env.NODE_ENV !== "production";

const escapeHtml = (text: string) =>
  text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");

const IGNORE = "Si no lo has pedido tú, ignora este mensaje.";

export async function sendMail(to: string, subject: string, body: string, link: { label: string; url: string }, { lines = [], footer = IGNORE }: { lines?: string[]; footer?: string } = {}) {
  if (!mailEnabled()) {
    if (process.env.NODE_ENV !== "production") console.info(`\n[correo de desarrollo] ${subject}\n${link.url}\n`);
    return;
  }
  transporter ??= nodemailer.createTransport(env().SMTP_URL, { disableFileAccess: true, disableUrlAccess: true });
  await transporter.sendMail({
    from: env().MAIL_FROM,
    to,
    subject,
    text: [body, lines.map((line) => `- ${line}`).join("\n"), `${link.label}: ${link.url}`, footer].filter(Boolean).join("\n\n"),
    html: `<div style="font-family:system-ui,sans-serif;max-width:480px;margin:auto;padding:24px;color:#1e293b">
<h1 style="font-size:20px">${escapeHtml(subject)}</h1><p>${escapeHtml(body)}</p>${lines.length ? `<ul style="padding-left:20px;line-height:1.7">${lines.map((line) => `<li>${escapeHtml(line)}</li>`).join("")}</ul>` : ""}
<p style="margin:28px 0"><a href="${escapeHtml(link.url)}" style="background:#4f46e5;color:#fff;padding:12px 20px;border-radius:8px;text-decoration:none">${escapeHtml(link.label)}</a></p>
<p style="color:#64748b;font-size:13px">${escapeHtml(footer)}</p></div>`,
  });
}
