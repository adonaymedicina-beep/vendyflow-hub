import { render } from "@react-email/components";
import * as React from "react";
import { mkdir, writeFile } from "node:fs/promises";
import { SignupEmail } from "../src/lib/email-templates/signup";
import { RecoveryEmail } from "../src/lib/email-templates/recovery";
import { MagicLinkEmail } from "../src/lib/email-templates/magic-link";
import { InviteEmail } from "../src/lib/email-templates/invite";
import { ReauthenticationEmail } from "../src/lib/email-templates/reauthentication";
import { EmailChangeEmail } from "../src/lib/email-templates/email-change";

const out = "/mnt/documents/email-previews";
await mkdir(out, { recursive: true });

const base = {
  siteName: "Vendy360",
  siteUrl: "https://vendy360.com.br",
  recipient: "joao@minhaloja.com.br",
  confirmationUrl: "https://vendy360.com.br/auth/confirm?token=eyJhbGciOiJIUzI1NiJ9.exemplo.token",
};

const items: Array<[string, React.ReactElement]> = [
  ["signup", React.createElement(SignupEmail, base)],
  ["recovery", React.createElement(RecoveryEmail, base)],
  ["magic-link", React.createElement(MagicLinkEmail, base)],
  ["invite", React.createElement(InviteEmail, { ...base, siteName: "Boutique da Ana" })],
  ["reauthentication", React.createElement(ReauthenticationEmail, { ...base, token: "847291" })],
  [
    "email-change",
    React.createElement(EmailChangeEmail, { ...base, newEmail: "novo@minhaloja.com.br" }),
  ],
];

const index: string[] = [
  '<!doctype html><meta charset="utf-8"><title>Email previews — Vendy360</title>',
  "<style>body{font-family:system-ui;margin:0;background:#f1f5f9}h1{padding:24px}a{display:block;padding:14px 24px;border-top:1px solid #e2e8f0;color:#1A56DB;text-decoration:none;font-weight:600}a:hover{background:#fff}</style>",
  "<h1>Vendy360 — Preview de e-mails de autenticação</h1>",
];

for (const [name, el] of items) {
  const html = await render(el);
  await writeFile(`${out}/${name}.html`, html);
  index.push(`<a href="./${name}.html">${name}.html</a>`);
  console.log("✓", name);
}

await writeFile(`${out}/index.html`, index.join("\n"));
console.log("\nDone →", out);
