import { cookies } from "next/headers";
import { randomBytes } from "crypto";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import type { User } from "@prisma/client";

const GUEST_COOKIE = "geothinker_guest_id";
const ONE_YEAR = 60 * 60 * 24 * 365;

export type ResolvedUser = { user: User; isGuest: boolean };

export async function getCurrentUser(): Promise<ResolvedUser | null> {
  const session = await auth();
  if (session?.user?.email) {
    const user = await prisma.user.findUnique({ where: { email: session.user.email } });
    if (user) return { user, isGuest: false };
  }
  const guestId = cookies().get(GUEST_COOKIE)?.value;
  if (!guestId) return null;
  const user = await prisma.user.findUnique({ where: { guestId } });
  return user ? { user, isGuest: true } : null;
}

export async function getOrCreateUser(): Promise<ResolvedUser> {
  const session = await auth();
  if (session?.user?.email) {
    const email = session.user.email;
    let user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      user = await prisma.user.create({
        data: {
          email,
          name: session.user.name ?? null,
          image: session.user.image ?? null,
        },
      });
    }
    return { user, isGuest: false };
  }

  const store = cookies();
  let guestId = store.get(GUEST_COOKIE)?.value;
  let user: User | null = null;

  if (guestId) {
    user = await prisma.user.findUnique({ where: { guestId } });
  }

  if (!user) {
    guestId = randomBytes(16).toString("hex");
    user = await prisma.user.create({ data: { guestId } });
    store.set(GUEST_COOKIE, guestId, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      maxAge: ONE_YEAR,
      path: "/",
    });
  }

  return { user, isGuest: true };
}

export function displayName(user: User): string {
  if (user.name) return user.name;
  if (user.email) return user.email.split("@")[0];
  return `Guest #${user.id.slice(-4).toUpperCase()}`;
}
