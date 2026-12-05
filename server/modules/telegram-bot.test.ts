import { describe, expect, it } from "vitest";
import { deriveTelegramWebhookSecret, getTelegramReply, isTelegramWebhookSecretValid } from "./telegram-bot-core";

describe("Valkor Telegram bot starter commands", () => {
  it("answers /start in Arabic and English", () => {
    expect(
      getTelegramReply({ message: { text: "/start", chat: { id: 42 }, from: { language_code: "ar" } } }),
    ).toEqual({
      chatId: 42,
      text: "مرحبًا بك في Valkor 👋\nهذه أول نسخة من بوت المتجر. أرسل /help لمعرفة المزيد.",
    });

    expect(
      getTelegramReply({ message: { text: "/start@ValkorBot", chat: { id: 42 }, from: { language_code: "en" } } }),
    ).toEqual({
      chatId: 42,
      text: "Welcome to Valkor 👋\nThis is the first version of the store bot. Send /help to learn more.",
    });
  });

  it("answers /help and ignores unrelated or malformed updates", () => {
    expect(getTelegramReply({ message: { text: "/help", chat: { id: 12 }, from: { language_code: "ar-SA" } } })?.text)
      .toContain("قيد التجهيز");
    expect(getTelegramReply({ message: { text: "hello", chat: { id: 12 } } })).toBeNull();
    expect(getTelegramReply({ message: { text: "/start", chat: { id: "12" } } })).toBeNull();
  });

  it("checks the private webhook secret", () => {
    const secret = deriveTelegramWebhookSecret("123456:TEST_ONLY_TOKEN");
    expect(isTelegramWebhookSecretValid(secret, secret)).toBe(true);
    expect(isTelegramWebhookSecretValid(secret, "wrong_secret-123")).toBe(false);
    expect(isTelegramWebhookSecretValid(secret, undefined)).toBe(false);
  });
});
