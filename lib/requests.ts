import { db } from "@/db/db";
import {
  roles,
  timeOffCategories,
  timeOffRequests,
  timeOffStatuses,
  userRoles,
  users,
  type TimeOffRequest,
} from "@/db/schema";
import { and, asc, desc, eq, gte } from "drizzle-orm";

const PENDING_STATUS_SLUG = "pending";
const APPROVED_STATUS_SLUG = "approved";
const DENIED_STATUS_SLUG = "denied";

export type CreatePendingRequestInput = {
  userId: string;
  categoryId: string;
  startDate: string;
  endDate: string;
  reason?: string | null;
};

export const getTimeOffCategories = async () =>
  db
    .select()
    .from(timeOffCategories)
    .orderBy(asc(timeOffCategories.name));

const getStatusIdBySlug = async (slug: string) => {
  const [status] = await db
    .select({ id: timeOffStatuses.id })
    .from(timeOffStatuses)
    .where(eq(timeOffStatuses.slug, slug))
    .limit(1);

  if (!status) {
    throw new Error(`Missing time off status for slug "${slug}".`);
  }

  return status.id;
};

export const createPendingRequest = async (
  input: CreatePendingRequestInput,
): Promise<TimeOffRequest> => {
  const { userId, categoryId, startDate, endDate } = input;

  if (new Date(startDate) > new Date(endDate)) {
    throw new Error("Start date cannot be after end date.");
  }

  const pendingStatusId = await getStatusIdBySlug(PENDING_STATUS_SLUG);

  const [request] = await db
    .insert(timeOffRequests)
    .values({
      userId,
      categoryId,
      statusId: pendingStatusId,
      startDate,
      endDate,
      reason: input.reason ?? null,
    })
    .returning();

  return request;
};

const buildUserDisplayName = (
  firstName: string | null,
  lastName: string | null,
  fallback: string,
) => {
  const parts = [firstName, lastName].filter(
    (part): part is string => !!part && part.trim().length > 0,
  );

  return parts.length > 0 ? parts.join(" ") : fallback;
};

export type PendingRequestSummary = {
  id: string;
  requesterId: string;
  requesterName: string;
  requesterEmail: string;
  categoryName: string;
  startDate: string;
  endDate: string;
  submittedAt: Date;
  reason: string | null;
};

export const getPendingRequests = async (): Promise<
  Array<PendingRequestSummary>
> => {
  const rows = await db
    .select({
      id: timeOffRequests.id,
      startDate: timeOffRequests.startDate,
      endDate: timeOffRequests.endDate,
      submittedAt: timeOffRequests.submittedAt,
      reason: timeOffRequests.reason,
      requesterId: users.id,
      requesterFirstName: users.firstName,
      requesterLastName: users.lastName,
      requesterEmail: users.email,
      categoryName: timeOffCategories.name,
    })
    .from(timeOffRequests)
    .innerJoin(users, eq(timeOffRequests.userId, users.id))
    .innerJoin(timeOffCategories, eq(timeOffRequests.categoryId, timeOffCategories.id))
    .innerJoin(timeOffStatuses, eq(timeOffRequests.statusId, timeOffStatuses.id))
    .where(eq(timeOffStatuses.slug, PENDING_STATUS_SLUG))
    .orderBy(desc(timeOffRequests.submittedAt));

  return rows.map((row) => ({
    id: row.id,
    requesterId: row.requesterId,
    requesterName: buildUserDisplayName(
      row.requesterFirstName,
      row.requesterLastName,
      row.requesterEmail,
    ),
    requesterEmail: row.requesterEmail,
    categoryName: row.categoryName,
    startDate: row.startDate,
    endDate: row.endDate,
    submittedAt: row.submittedAt,
    reason: row.reason,
  }));
};

export const userHasPriority = async (
  userId: string,
  minimumPriority: number,
): Promise<boolean> => {
  const [match] = await db
    .select({ priority: roles.priority })
    .from(userRoles)
    .innerJoin(roles, eq(userRoles.roleId, roles.id))
    .where(
      and(
        eq(userRoles.userId, userId),
        gte(roles.priority, minimumPriority),
      ),
    )
    .limit(1);

  return !!match;
};

const ensurePendingRequest = async (requestId: string) => {
  const [request] = await db
    .select({
      id: timeOffRequests.id,
      statusSlug: timeOffStatuses.slug,
    })
    .from(timeOffRequests)
    .innerJoin(timeOffStatuses, eq(timeOffRequests.statusId, timeOffStatuses.id))
    .where(eq(timeOffRequests.id, requestId))
    .limit(1);

  if (!request) {
    throw new Error("Request not found.");
  }

  if (request.statusSlug !== PENDING_STATUS_SLUG) {
    throw new Error("Only pending requests can be updated.");
  }
};

type UpdateRequestStatusInput = {
  requestId: string;
  managerId: string;
  status: "approved" | "denied";
  managerMessage?: string | null;
};

export const updateRequestStatus = async (
  input: UpdateRequestStatusInput,
): Promise<TimeOffRequest> => {
  await ensurePendingRequest(input.requestId);

  const statusId = await getStatusIdBySlug(
    input.status === "approved" ? APPROVED_STATUS_SLUG : DENIED_STATUS_SLUG,
  );

  const [updated] = await db
    .update(timeOffRequests)
    .set({
      statusId,
      managerId: input.managerId,
      managerMessage: input.managerMessage ?? null,
      decisionAt: new Date(),
    })
    .where(eq(timeOffRequests.id, input.requestId))
    .returning();

  if (!updated) {
    throw new Error("Failed to update time off request.");
  }

  return updated;
};
