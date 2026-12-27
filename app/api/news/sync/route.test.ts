import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  syncNews: vi.fn(async () => ({ saved: 4, failed: ["docker-blog"] })),
  revalidatePath: vi.fn(),
}));

vi.mock("@/lib/db", () => ({ connectDB: vi.fn(async () => undefined) }));
vi.mock("@/lib/news/sync", () => ({ syncNews: mocks.syncNews }));
vi.mock("next/cache", () => ({ revalidatePath: mocks.revalidatePath }));

const { POST } = await import("./route");

const SECRET = "test-secret-that-is-long-enough";

const call = (authorization?: string) =>
  POST(new Request("http://localhost/api/news/sync", {
    method: "POST",
    headers: authorization ? { authorization } : {},
  }));

beforeEach(() => {
  vi.stubEnv("NEWS_SYNC_SECRET", SECRET);
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.clearAllMocks();
});

describe("POST /api/news/sync", () => {
  it("refuses a call without the secret", async () => {
    const response = await call();

    expect(response.status).toBe(401);
    expect(mocks.syncNews).not.toHaveBeenCalled();
  });

  it("refuses a wrong secret", async () => {
    expect((await call("Bearer wrong")).status).toBe(401);
    expect((await call(SECRET)).status).toBe(401);
    expect(mocks.syncNews).not.toHaveBeenCalled();
  });

  it("refuses every call when the server has no secret set", async () => {
    vi.stubEnv("NEWS_SYNC_SECRET", "");

    expect((await call("Bearer ")).status).toBe(503);
    expect(mocks.syncNews).not.toHaveBeenCalled();
  });

  it("syncs, refreshes the home page and reports the result", async () => {
    const response = await call(`Bearer ${SECRET}`);

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ saved: 4, failed: ["docker-blog"] });
    expect(mocks.revalidatePath).toHaveBeenCalledWith("/");
  });

  it("does not refresh the home page when nothing was saved", async () => {
    mocks.syncNews.mockResolvedValueOnce({ saved: 0, failed: ["nextjs-blog"] });

    const response = await call(`Bearer ${SECRET}`);

    expect(response.status).toBe(200);
    expect(mocks.revalidatePath).not.toHaveBeenCalled();
  });
});
