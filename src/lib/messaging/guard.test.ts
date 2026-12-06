import { describe, expect, it } from "vitest";

import { assertMessagingAllowed, MessagingBlockedError } from "./guard";

const env = (vars: Record<string, string | undefined>) => vars as NodeJS.ProcessEnv;

describe("assertMessagingAllowed (rule 7)", () => {
  it.each([
    [{}],
    [{ APP_ENV: "development", MESSAGING_ENABLED: "true" }],
    [{ APP_ENV: "staging", MESSAGING_ENABLED: "true" }],
    [{ APP_ENV: "Production", MESSAGING_ENABLED: "true" }],
    [{ APP_ENV: "production" }],
    [{ APP_ENV: "production", MESSAGING_ENABLED: "1" }],
  ])("blocks %j", (vars) => {
    expect(() => assertMessagingAllowed(env(vars))).toThrow(MessagingBlockedError);
  });

  it("allows only production with MESSAGING_ENABLED=true", () => {
    expect(() =>
      assertMessagingAllowed(env({ APP_ENV: "production", MESSAGING_ENABLED: "true" })),
    ).not.toThrow();
  });
});
