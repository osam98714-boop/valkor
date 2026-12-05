import { createHmac, timingSafeEqual } from "node:crypto";

type TelegramReply = { chatId: number; text: string };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function isTelegramWebhookSecretValid(expected: string, received: string | undefined): boolean {
  if (!expected || !received || expected.length > 256 || received.length > 256) return false;
  if (!/^[A-Za-z0-9_-]+$/.test(expected) || !/^[A-Za-z0-9_-]+$/.test(received)) return false;

  const expectedBytes = Buffer.from(expected);
  const receivedBytes = Buffer.from(received);
  return expectedBytes.length === receivedBytes.length && timingSafeEqual(expectedBytes, receivedBytes);
}

/** Keep the webhook secret derived from the private bot token so only one secret needs configuration. */
export function deriveTelegramWebhookSecret(botToken: string): string {
  if (!botToken) return "";
  return createHmac("sha256", "ValkorTelegramWebhookV1").update(botToken).digest("base64url");
}

export function getTelegramReply(update: unknown): TelegramReply | null {
  if (!isRecord(update) || !isRecord(update.message)) return null;

  const message = update.message;
  if (!isRecord(message.chat) || typeof message.text !== "string") return null;

  const chatId = message.chat.id;
  if (typeof chatId !== "number" || !Number.isSafeInteger(chatId)) return null;

  const command = message.text.trim().split(/\s+/, 1)[0]?.split("@", 1)[0]?.toLowerCase();
  if (command !== "/start" && command !== "/help") return null;

  const languageCode = isRecord(message.from) ? message.from.language_code : undefined;
  const isArabic = typeof languageCode === "string" && languageCode.toLowerCase().startsWith("ar");

  if (command === "/start") {
    return {
      chatId,
      text: isArabic
        ? "مرحبًا بك في Valkor 👋\nهذه أول نسخة من بوت المتجر. أرسل /help لمعرفة المزيد."
        : "Welcome to Valkor 👋\nThis is the first version of the store bot. Send /help to learn more.",
    };
  }

  return {
    chatId,
    text: isArabic
      ? "بوت Valkor قيد التجهيز. سنضيف متابعة الطلبات وبقية الخدمات خطوة بخطوة."
      : "The Valkor bot is being set up. Order tracking and other services will be added step by step.",
  };
}
