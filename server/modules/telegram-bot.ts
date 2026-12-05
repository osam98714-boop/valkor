import express, { type Express } from "express";
import { ENV } from "../_core/env";
import { deriveTelegramWebhookSecret, getTelegramReply, isTelegramWebhookSecretValid } from "./telegram-bot-core";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function registerTelegramBotRoutes(app: Express): void {
  app.post("/api/telegram/webhook", express.json({ limit: "64kb" }), async (req, res) => {
    const botToken = ENV.telegramBotToken;
    if (!botToken) return res.status(503).json({ ok: false });

    if (!isTelegramWebhookSecretValid(deriveTelegramWebhookSecret(botToken), req.get("X-Telegram-Bot-Api-Secret-Token"))) {
      return res.status(401).json({ ok: false });
    }

    const reply = getTelegramReply(req.body);
    if (!reply) return res.status(200).json({ ok: true });

    try {
      const telegramResponse = await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ chat_id: reply.chatId, text: reply.text }),
        signal: AbortSignal.timeout(10_000),
      });
      const result: unknown = await telegramResponse.json();
      if (!telegramResponse.ok || !isRecord(result) || result.ok !== true) {
        return res.status(502).json({ ok: false });
      }
      return res.status(200).json({ ok: true });
    } catch {
      // Do not log the Bot API URL because it contains the private bot token.
      return res.status(502).json({ ok: false });
    }
  });
}
