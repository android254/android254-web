import { describe, expect, it } from "vitest";
import { readConfig } from "~/core/config.server";
import { createSupabase } from "~/core/supabase.server";

describe("config", () => {
  it("treats empty and missing values as not configured", () => {
    expect(readConfig({ SUPABASE_URL: "http://localhost", PLAY_STORE_URL: " " })).toEqual({
      supabase: null,
      playStoreUrl: null,
    });
  });

  it("creates a Supabase client only when both values are set", () => {
    const request = new Request("http://localhost/");
    const config = readConfig({ SUPABASE_URL: "http://localhost", SUPABASE_PUBLISHABLE_KEY: "k" });
    expect(createSupabase(request, config).client.auth).toBeDefined();
    expect(() => createSupabase(request, readConfig({}))).toThrow(/configured/);
  });
});
