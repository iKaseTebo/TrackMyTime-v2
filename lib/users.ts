import type { User as ClerkUser } from "@clerk/nextjs/server";
import { db } from "@/db/db";
import {
  users,
  type NewUser,
  type User as DbUser,
} from "@/db/schema";
import { eq } from "drizzle-orm";

const selectUserByClerkId = (clerkUserId: string) =>
  db
    .select()
    .from(users)
    .where(eq(users.clerkUserId, clerkUserId));

const mapClerkUserToNewUser = (clerkUser: ClerkUser): NewUser => {
  const email =
    clerkUser.primaryEmailAddress?.emailAddress ??
    clerkUser.emailAddresses[0]?.emailAddress ??
    null;

  if (!email) {
    throw new Error("Clerk user is missing an email address.");
  }

  return {
    clerkUserId: clerkUser.id,
    email,
    firstName: clerkUser.firstName ?? null,
    lastName: clerkUser.lastName ?? null,
    imageUrl: clerkUser.imageUrl ?? null,
    phoneNumber:
      clerkUser.primaryPhoneNumber?.phoneNumber ??
      clerkUser.phoneNumbers[0]?.phoneNumber ??
      null,
  };
};

export const getUserByClerkId = async (
  clerkUserId: string,
): Promise<DbUser | null> => {
  const [user] = await selectUserByClerkId(clerkUserId);
  return user ?? null;
};

export const ensureUserFromClerk = async (
  clerkUser: ClerkUser,
): Promise<DbUser> => {
  const existing = await getUserByClerkId(clerkUser.id);

  if (existing) {
    return existing;
  }

  const newUser = mapClerkUserToNewUser(clerkUser);
  const [created] = await db.insert(users).values(newUser).returning();
  return created;
};
