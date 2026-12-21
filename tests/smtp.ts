import { createServer, type AddressInfo } from "node:net";

export interface Mail {
  to: string;
  subject: string;
  text: string;
  html: string;
}

const decodeHeader = (value: string) =>
  value.replace(/\?=\s+=\?/g, "?==?").replace(/=\?UTF-8\?([QB])\?([^?]*)\?=/gi, (_, kind: string, data: string) => (kind.toUpperCase() === "B" ? Buffer.from(data, "base64").toString() : quoted(data.replaceAll("_", " "))));
const quoted = (value: string) => Buffer.from(value.replace(/=\r\n/g, "").replace(/=([0-9A-F]{2})/gi, (_, hex: string) => String.fromCharCode(parseInt(hex, 16))), "latin1").toString("utf8");

function parse(raw: string, to: string): Mail {
  const part = (type: string) => {
    const match = new RegExp(`Content-Type: ${type}[^]*?\\r\\n\\r\\n([^]*?)\\r\\n--`, "i").exec(raw);
    if (!match) return "";
    const encoding = /Content-Transfer-Encoding: (\S+)/i.exec(match[0])?.[1].toLowerCase();
    return encoding === "base64" ? Buffer.from(match[1], "base64").toString("utf8") : encoding === "quoted-printable" ? quoted(match[1]) : match[1];
  };
  const subject = /^Subject: ([^]*?)\r\n(?!\s)/im.exec(raw)?.[1].replace(/\r\n\s/g, " ") ?? "";
  return { to, subject: decodeHeader(subject), text: part("text/plain"), html: part("text/html") };
}

/** Servidor de correo mínimo para las pruebas: guarda lo que recibe y no envía nada. */
export async function startSmtp(port = 0) {
  const mails: Mail[] = [];
  const state = { reject: false };
  const server = createServer((socket) => {
    let buffer = "", to = "", inData = false;
    const say = (line: string) => socket.write(`${line}\r\n`);
    socket.on("error", () => {});
    socket.on("data", (chunk) => {
      buffer += chunk.toString("latin1");
      for (;;) {
        const end = buffer.indexOf(inData ? "\r\n.\r\n" : "\r\n");
        if (end < 0) return;
        const line = buffer.slice(0, end);
        buffer = buffer.slice(end + (inData ? 5 : 2));
        if (inData) {
          inData = false;
          mails.push(parse(`${line.replace(/\r\n\.\./g, "\r\n.")}\r\n--`, to));
          say("250 OK");
        } else if (/^EHLO|^HELO/i.test(line)) say("250 pruebas");
        else if (/^RCPT/i.test(line)) {
          to = /<([^>]+)>/.exec(line)![1];
          say(state.reject ? "550 rechazado" : "250 OK");
        } else if (/^DATA/i.test(line)) {
          inData = true;
          say("354 adelante");
        } else if (/^QUIT/i.test(line)) socket.end("221 adios\r\n");
        else say("250 OK");
      }
    });
    say("220 pruebas");
  });
  await new Promise<void>((resolve) => server.listen(port, "127.0.0.1", resolve));
  return { mails, state, url: `smtp://127.0.0.1:${(server.address() as AddressInfo).port}`, close: () => new Promise<void>((resolve) => server.close(() => resolve())) };
}

export const linkIn = (mail: Mail) => /https?:\/\/\S+/.exec(mail.text)![0];
