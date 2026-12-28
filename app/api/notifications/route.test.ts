import { beforeEach, describe, expect, it, vi } from "vitest";

const session = vi.hoisted(() => ({ current: null as null | { user: { id: string } } }));
const lib = vi.hoisted(() => ({
  listNotifications: vi.fn(async () => [{ id: "n1" }]),
  countUnread: vi.fn(async () => 1),
  markAllRead: vi.fn(async () => undefined),
}));

vi.mock("@/auth", () => ({ auth: vi.fn(async () => session.current) }));
vi.mock("@/lib/db", () => ({ connectDB: vi.fn(async () => undefined) }));
vi.mock("@/lib/notifications", () => lib);

const { GET } = await import("./route");
const { POST } = await import("./read/route");

const USER = "665f00000000000000000001";

beforeEach(() => {
  session.current = { user: { id: USER } };
  vi.clearAllMocks();
});

describe("GET /api/notifications", () => {
  it("asks a signed-out visitor to sign in", async () => {
    session.current = null;
    expect((await GET()).status).toBe(401);
    expect(lib.listNotifications).not.toHaveBeenCalled();
  });

  it("returns the user's own notifications and unread count, never cached", async () => {
    const response = await GET();

    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(await response.json()).toEqual({ notifications: [{ id: "n1" }], unread: 1 });
    expect(lib.listNotifications).toHaveBeenCalledWith(USER);
  });
});

describe("POST /api/notifications/read", () => {
  it("asks a signed-out visitor to sign in", async () => {
    session.current = null;
    expect((await POST()).status).toBe(401);
    expect(lib.markAllRead).not.toHaveBeenCalled();
  });

  it("marks the user's own notifications read", async () => {
    const response = await POST();

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ unread: 0 });
    expect(lib.markAllRead).toHaveBeenCalledWith(USER);
  });
});
