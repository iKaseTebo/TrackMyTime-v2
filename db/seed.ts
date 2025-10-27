import "dotenv/config";

import { db } from "@/db/db";
import {
  timeOffCategories,
  timeOffStatuses,
  type NewTimeOffCategory,
  type NewTimeOffStatus,
} from "@/db/schema";
import { sql } from "drizzle-orm";

const defaultStatuses: Array<NewTimeOffStatus> = [
  { name: "Pending", slug: "pending", description: "Awaiting review" },
  { name: "Approved", slug: "approved", description: "Request approved" },
  { name: "Denied", slug: "denied", description: "Request denied" },
  { name: "Canceled", slug: "canceled", description: "Request canceled" },
];

const defaultCategories: Array<NewTimeOffCategory> = [
  { name: "PTO", slug: "pto", description: "Paid time off" },
  { name: "Sick", slug: "sick", description: "Sick leave" },
  { name: "Vacation", slug: "vacation", description: "Vacation leave" },
  { name: "Unpaid", slug: "unpaid", description: "Unpaid leave" },
];

async function seedStatuses() {
  await db
    .insert(timeOffStatuses)
    .values(defaultStatuses)
    .onConflictDoUpdate({
      target: timeOffStatuses.slug,
      set: {
        name: sql`excluded.name`,
        description: sql`excluded.description`,
        updatedAt: sql`now()`,
      },
    });
}

async function seedCategories() {
  await db
    .insert(timeOffCategories)
    .values(defaultCategories)
    .onConflictDoUpdate({
      target: timeOffCategories.slug,
      set: {
        name: sql`excluded.name`,
        description: sql`excluded.description`,
        updatedAt: sql`now()`,
      },
    });
}

async function main() {
  await seedStatuses();
  await seedCategories();
}

main()
  .then(() => {
    console.log("Seed data applied successfully.");
  })
  .catch((error) => {
    console.error("Failed to seed database:", error);
    process.exitCode = 1;
  });
