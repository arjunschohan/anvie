import { getAppEnv } from "@/lib/env";

export class MessagingBlockedError extends Error {
  constructor(reason: string) {
    super(`Messaging blocked: ${reason}`);
    this.name = "MessagingBlockedError";
  }
}

/**
 * Rule 7: never send SMS / WhatsApp / email to real members from development
 * or staging. EVERY function that sends a message to a member must call this
 * first. Sending is allowed only when APP_ENV=production AND
 * MESSAGING_ENABLED=true. Login OTPs to the person who just typed their own
 * number are the one exception and are handled by the OTP provider (Phase 2).
 */
export function assertMessagingAllowed(env: NodeJS.ProcessEnv = process.env): void {
  const appEnv = getAppEnv(env);
  if (appEnv !== "production") {
    throw new MessagingBlockedError(`APP_ENV is "${appEnv}", not "production"`);
  }
  if (env.MESSAGING_ENABLED !== "true") {
    throw new MessagingBlockedError('MESSAGING_ENABLED is not "true"');
  }
}
