import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  writeNextInsights: vi.fn(async () => ({ status: "saved", storyId: "6b329f492ee0d33ea195f731" })),
  revalidatePath: vi.fn(),
}));

vi.mock("@/lib/db", () => ({ connectDB: vi.fn(async () => undefined) }));
vi.mock("@/lib/news/write-insights", () => ({ writeNextInsights: mocks.writeNextInsights }));
vi.mock("next/cache", () => ({ revalidatePath: mocks.revalidatePath }));

const { POST } = await import("./route");

const SECRET = "test-secret-that-is-long-enough";

const call = (authorization?: string) =>
  POST(new Request("http://localhost/api/news/insights", {
    method: "POST",
    headers: authorization ? { authorization } : {},
  }));

beforeEach(() => {
  vi.stubEnv("NEWS_SYNC_SECRET", SECRET);
  vi.stubEnv("ANTHROPIC_API_KEY", "sk-ant-test");
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.clearAllMocks();
});

describe("POST /api/news/insights", () => {
  it("refuses a call without the right secret", async () => {
    expect((await call()).status).toBe(401);
    expect((await call("Bearer wrong")).status).toBe(401);
    expect(mocks.writeNextInsights).not.toHaveBeenCalled();
  });

  it("is off when the server has no Anthropic key", async () => {
    vi.stubEnv("ANTHROPIC_API_KEY", "");

    expect((await call(`Bearer ${SECRET}`)).status).toBe(503);
    expect(mocks.writeNextInsights).not.toHaveBeenCalled();
  });

  it("writes one story's notes and refreshes its page", async () => {
    const response = await call(`Bearer ${SECRET}`);

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ status: "saved", storyId: "6b329f492ee0d33ea195f731" });
    expect(mocks.revalidatePath).toHaveBeenCalledWith("/news/6b329f492ee0d33ea195f731");
  });

  it("reports when there is nothing to do", async () => {
    mocks.writeNextInsights.mockResolvedValueOnce({ status: "idle" } as never);

    const response = await call(`Bearer ${SECRET}`);

    expect(await response.json()).toEqual({ status: "idle" });
    expect(mocks.revalidatePath).not.toHaveBeenCalled();
  });

  it("answers 502 when the call to Claude failed", async () => {
    mocks.writeNextInsights.mockRejectedValueOnce(new Error("overloaded"));

    const response = await call(`Bearer ${SECRET}`);

    expect(response.status).toBe(502);
  });
});
