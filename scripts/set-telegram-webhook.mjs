import "dotenv/config";
import { createHmac } from "node:crypto";

const token = process.env.TELEGRAM_BOT_TOKEN?.trim();
const publicUrlValue = process.env.VALKOR_PUBLIC_URL?.trim();

if (!token || !publicUrlValue) {
  console.error("Set TELEGRAM_BOT_TOKEN and VALKOR_PUBLIC_URL in your private environment first.");
  process.exit(1);
}

const secret = createHmac("sha256", "ValkorTelegramWebhookV1").update(token).digest("base64url");

let webhookUrl;
try {
  const publicUrl = new URL(publicUrlValue);
  if (publicUrl.protocol !== "https:" || publicUrl.username || publicUrl.password) throw new Error();
  webhookUrl = new URL("/api/telegram/webhook", publicUrl).toString();
} catch {
  console.error("VALKOR_PUBLIC_URL must be a valid HTTPS address.");
  process.exit(1);
}

try {
  const response = await fetch(`https://api.telegram.org/bot${token}/setWebhook`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      url: webhookUrl,
      secret_token: secret,
      allowed_updates: ["message"],
    }),
    signal: AbortSignal.timeout(10_000),
  });
  const result = await response.json();
  if (!response.ok || result?.ok !== true) {
    console.error("Telegram did not accept the webhook. Check the private token and public address.");
    process.exitCode = 1;
  } else {
    console.log(`Valkor bot webhook is ready at ${webhookUrl}`);
  }
} catch {
  console.error("Could not reach Telegram to set up the webhook. Check the connection and try again.");
  process.exitCode = 1;
}
