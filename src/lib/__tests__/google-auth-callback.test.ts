import { beforeEach, describe, expect, it, vi } from "vitest";
import { GET } from "@/app/(auth)/auth/callback/route";

const { exchange, upsert, signOut } = vi.hoisted(() => ({
  exchange: vi.fn(),
  upsert: vi.fn(),
  signOut: vi.fn(),
}));

vi.mock("@/lib/supabase/server", async importOriginal => ({
  ...await importOriginal<typeof import("@/lib/supabase/server")>(),
  createSupabaseServerClient: async () => ({
    auth: { exchangeCodeForSession: exchange, signOut },
    from: (table: string) => {
      expect(table).toBe("Profile");
      return { upsert };
    },
  }),
}));

describe("Google callback", () => {
  const callback = "https://compass.example/auth/callback";
  beforeEach(() => {
    vi.resetAllMocks();
    exchange.mockResolvedValue({
      error: null,
      data: { user: {
        id: "google-user",
        email: "student@example.test",
        identities: [{ provider: "google", identity_data: {
          full_name: "Test Student",
          picture: "https://example.test/avatar.png",
        } }],
      } },
    });
    upsert.mockResolvedValue({ error: null });
  });

  it("initializes the profile without overwriting an existing row and returns to a protected page", async () => {
    const response = await GET(new Request(callback + "?code=auth-code&flow=google&next=%2Ftoday"));

    expect(exchange).toHaveBeenCalledWith("auth-code");
    expect(upsert).toHaveBeenCalledWith({
      user_id: "google-user",
      email: "student@example.test",
      name: "Test Student",
      avatar_url: "https://example.test/avatar.png",
    }, { onConflict: "user_id", ignoreDuplicates: true });
    expect(response.headers.get("location")).toBe("https://compass.example/today");
    expect(response.headers.get("cache-control")).toBe("private, no-store");
  });

  it("defaults to the dashboard and rejects an external destination", async () => {
    const response = await GET(new Request(callback + "?code=auth-code&flow=google&next=%2F%2Felsewhere.example"));
    expect(response.headers.get("location")).toBe("https://compass.example/dashboard");
  });

  it("returns to the form if the profile cannot be saved", async () => {
    upsert.mockRejectedValue(new Error("Network failure"));
    const response = await GET(new Request(callback + "?code=auth-code&flow=google&next=%2Ftoday"));
    expect(signOut).toHaveBeenCalledWith({ scope: "local" });
    expect(response.headers.get("location")).toBe("https://compass.example/auth/sign-in?error=google_profile&callbackUrl=%2Ftoday");
  });

  it("preserves email confirmation for an account with a linked Google identity", async () => {
    const response = await GET(new Request(callback + "?code=email-code&next=%2Ftoday"));
    expect(upsert).not.toHaveBeenCalled();
    expect(response.headers.get("location")).toBe("https://compass.example/today");
  });
});
