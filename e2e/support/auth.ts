import type { BrowserContext } from "@playwright/test";
import { encode } from "next-auth/jwt";
import { E2E_AUTH_SECRET, E2E_USER } from "./constants";

const COOKIE_NAME = "authjs.session-token";

type TestUser = { id: string; name: string; email: string; username: string };

// Signs the browser in as a seeded test user by writing the same JWT
// cookie Auth.js would write after a real GitHub or Google sign-in.
export async function signInAsTestUser(context: BrowserContext, user: TestUser = E2E_USER) {
  const token = await encode({
    secret: E2E_AUTH_SECRET,
    salt: COOKIE_NAME,
    token: {
      sub: user.id,
      name: user.name,
      email: user.email,
      username: user.username,
    },
  });

  await context.addCookies([
    {
      name: COOKIE_NAME,
      value: token,
      domain: "localhost",
      path: "/",
      httpOnly: true,
      sameSite: "Lax",
    },
  ]);
}
