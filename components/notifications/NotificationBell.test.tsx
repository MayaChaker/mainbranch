// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, render, screen } from "@testing-library/react";
import { NotificationBell, NOTIFICATIONS_READ_EVENT } from "./NotificationBell";

const auth = vi.hoisted(() => ({ status: "authenticated" }));
vi.mock("next-auth/react", () => ({ useSession: () => ({ status: auth.status }) }));
vi.mock("next/navigation", () => ({ usePathname: () => "/" }));

const fetchMock = vi.fn();

beforeEach(() => {
  auth.status = "authenticated";
  fetchMock.mockReset();
  vi.stubGlobal("fetch", fetchMock);
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const unread = (count: number) =>
  fetchMock.mockResolvedValue(new Response(JSON.stringify({ notifications: [], unread: count }), { status: 200 }));

describe("NotificationBell", () => {
  it("is not shown to signed-out visitors", () => {
    auth.status = "unauthenticated";
    render(<NotificationBell />);

    expect(screen.queryByRole("link")).toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("links to the notifications page and shows the unread count", async () => {
    unread(3);
    render(<NotificationBell />);

    const bell = await screen.findByRole("link", { name: "Notifications, 3 unread" });
    expect(bell.getAttribute("href")).toBe("/notifications");
    expect(bell.textContent).toContain("3");
  });

  it("shows 9+ for many and no number for none", async () => {
    unread(12);
    render(<NotificationBell />);
    expect((await screen.findByRole("link", { name: "Notifications, 12 unread" })).textContent).toContain("9+");
    cleanup();

    unread(0);
    render(<NotificationBell />);
    expect((await screen.findByRole("link", { name: "Notifications" })).textContent).toBe("");
  });

  it("clears the count when the notifications page marks them read", async () => {
    unread(2);
    render(<NotificationBell />);
    await screen.findByRole("link", { name: "Notifications, 2 unread" });

    act(() => {
      window.dispatchEvent(new Event(NOTIFICATIONS_READ_EVENT));
    });

    expect(screen.getByRole("link", { name: "Notifications" })).toBeTruthy();
  });

  it("ignores a count that comes back after the notifications were marked read", async () => {
    let answer: (response: Response) => void = () => {};
    fetchMock.mockReturnValue(new Promise<Response>((resolve) => (answer = resolve)));
    render(<NotificationBell />);

    // The page marks everything read before the old count arrives.
    act(() => {
      window.dispatchEvent(new Event(NOTIFICATIONS_READ_EVENT));
    });
    await act(async () => {
      answer(new Response(JSON.stringify({ notifications: [], unread: 1 }), { status: 200 }));
    });

    expect(screen.getByRole("link", { name: "Notifications" })).toBeTruthy();
  });
});
