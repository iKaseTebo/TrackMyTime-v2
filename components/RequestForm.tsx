import { currentUser } from "@clerk/nextjs/server";
import { revalidatePath } from "next/cache";
import {
  createPendingRequest,
  getPendingRequests,
  getTimeOffCategories,
  updateRequestStatus,
  userHasPriority,
} from "@/lib/requests";
import { getUserByClerkId } from "@/lib/users";

export async function RequestForm() {
  const clerkUser = await currentUser();

  if (!clerkUser) {
    return (
      <section className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-lg font-semibold text-slate-900">
          Submit a time off request
        </h2>
        <p className="mt-2 text-sm text-slate-600">
          Sign in to submit a new request.
        </p>
      </section>
    );
  }

  const dbUser = await getUserByClerkId(clerkUser.id);

  if (!dbUser) {
    throw new Error("Authenticated user was not found in the database.");
  }

  const categories = await getTimeOffCategories();
  const userId = dbUser.id;
  const hasCategories = categories.length > 0;
  const MIN_MANAGER_PRIORITY = 25;
  const canViewRequests = await userHasPriority(userId, MIN_MANAGER_PRIORITY);
  const pendingRequests = canViewRequests ? await getPendingRequests() : [];

  async function submitRequest(formData: FormData) {
    "use server";

    const categoryId = formData.get("categoryId");
    const startDate = formData.get("startDate");
    const endDate = formData.get("endDate");
    const reason = formData.get("reason");

    if (typeof categoryId !== "string" || categoryId.length === 0) {
      throw new Error("A time off category is required.");
    }

    if (typeof startDate !== "string" || startDate.length === 0) {
      throw new Error("A start date is required.");
    }

    if (typeof endDate !== "string" || endDate.length === 0) {
      throw new Error("An end date is required.");
    }

    await createPendingRequest({
      userId,
      categoryId,
      startDate,
      endDate,
      reason:
        typeof reason === "string" && reason.trim().length > 0
          ? reason.trim()
          : null,
    });

    revalidatePath("/");
  }

  async function handleManagerAction(formData: FormData) {
    "use server";

    const requestId = formData.get("requestId");
    const action = formData.get("action");
    const managerMessage = formData.get("managerMessage");

    if (typeof requestId !== "string" || requestId.length === 0) {
      throw new Error("A request identifier is required.");
    }

    if (action !== "approve" && action !== "deny") {
      throw new Error("Invalid manager action.");
    }

    const hasAccess = await userHasPriority(userId, MIN_MANAGER_PRIORITY);

    if (!hasAccess) {
      throw new Error("You are not authorized to manage time off requests.");
    }

    const message =
      typeof managerMessage === "string" && managerMessage.trim().length > 0
        ? managerMessage.trim()
        : null;

    await updateRequestStatus({
      requestId,
      managerId: userId,
      status: action === "approve" ? "approved" : "denied",
      managerMessage: message,
    });

    revalidatePath("/");
  }

  return (
    <section className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
      <h2 className="text-lg font-semibold text-slate-900">
        Submit a time off request
      </h2>
      <p className="mt-2 text-sm text-slate-600">
        All new requests are tracked under Pending until reviewed.
      </p>

      <form action={submitRequest} className="mt-6 space-y-6">
        <div>
          <label
            htmlFor="categoryId"
            className="block text-sm font-medium text-slate-700"
          >
            Category
          </label>
          <select
            id="categoryId"
            name="categoryId"
            className="mt-1 block w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm shadow-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
            defaultValue={hasCategories ? categories[0].id : ""}
            disabled={!hasCategories}
            required
          >
            {hasCategories ? (
              categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))
            ) : (
              <option value="">No categories available</option>
            )}
          </select>
          {!hasCategories && (
            <p className="mt-2 text-sm text-amber-600">
              Add time off categories to enable request submissions.
            </p>
          )}
        </div>

        <div className="grid gap-6 sm:grid-cols-2">
          <div>
            <label
              htmlFor="startDate"
              className="block text-sm font-medium text-slate-700"
            >
              Start date
            </label>
            <input
              id="startDate"
              name="startDate"
              type="date"
              className="mt-1 block w-full rounded-md border border-slate-300 px-3 py-2 text-sm shadow-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
              required
            />
          </div>

          <div>
            <label
              htmlFor="endDate"
              className="block text-sm font-medium text-slate-700"
            >
              End date
            </label>
            <input
              id="endDate"
              name="endDate"
              type="date"
              className="mt-1 block w-full rounded-md border border-slate-300 px-3 py-2 text-sm shadow-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
              required
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="reason"
            className="block text-sm font-medium text-slate-700"
          >
            Reason (optional)
          </label>
          <textarea
            id="reason"
            name="reason"
            rows={4}
            className="mt-1 block w-full rounded-md border border-slate-300 px-3 py-2 text-sm shadow-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
            placeholder="Share any details you'd like your manager to know."
          />
        </div>

        <button
          type="submit"
          className="inline-flex w-full items-center justify-center rounded-md bg-blue-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-blue-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-500 sm:w-auto"
          disabled={!hasCategories}
        >
          Submit request
        </button>
      </form>

      {canViewRequests && (
        <section className="mt-8 border-t border-slate-100 pt-6">
          <h3 className="text-base font-semibold text-slate-900">
            Pending requests
          </h3>
          <p className="mt-1 text-sm text-slate-600">
            Managers (priority {MIN_MANAGER_PRIORITY}+ ) can review all pending submissions.
          </p>

          {pendingRequests.length === 0 ? (
            <p className="mt-4 text-sm text-slate-500">
              There are no pending requests at the moment.
            </p>
          ) : (
            <ul className="mt-4 space-y-4">
              {pendingRequests.map((request) => (
                <li
                  key={request.id}
                  className="rounded-md border border-slate-200 p-4 shadow-sm"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="text-sm font-medium text-slate-900">
                        {request.requesterName}
                      </p>
                      <p className="text-xs text-slate-500">
                        {request.requesterEmail}
                      </p>
                    </div>
                    <p className="text-xs uppercase tracking-wide text-blue-600">
                      {request.categoryName}
                    </p>
                  </div>
                  <div className="mt-3 grid gap-4 text-sm text-slate-600 sm:grid-cols-3">
                    <p>
                      <span className="block text-xs font-semibold uppercase text-slate-500">
                        Dates
                      </span>
                      {new Date(request.startDate).toLocaleDateString()} –{" "}
                      {new Date(request.endDate).toLocaleDateString()}
                    </p>
                    <p>
                      <span className="block text-xs font-semibold uppercase text-slate-500">
                        Submitted
                      </span>
                      {new Date(request.submittedAt).toLocaleString()}
                    </p>
                    <p>
                      <span className="block text-xs font-semibold uppercase text-slate-500">
                        Reason
                      </span>
                      {request.reason ? request.reason : "—"}
                    </p>
                  </div>

                  <form
                    action={handleManagerAction}
                    className="mt-4 space-y-3 rounded-md border border-slate-200 p-3"
                  >
                    <input type="hidden" name="requestId" value={request.id} />
                    <div>
                      <label
                        htmlFor={`managerMessage-${request.id}`}
                        className="block text-xs font-semibold uppercase text-slate-500"
                      >
                        Manager message
                      </label>
                      <textarea
                        id={`managerMessage-${request.id}`}
                        name="managerMessage"
                        rows={3}
                        className="mt-1 block w-full rounded-md border border-slate-300 px-3 py-2 text-sm shadow-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
                        placeholder="Share feedback or next steps for the employee."
                      />
                    </div>

                    <div className="flex flex-wrap items-center gap-3">
                      <button
                        type="submit"
                        name="action"
                        value="approve"
                        className="inline-flex items-center justify-center rounded-md bg-green-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-green-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-500"
                      >
                        Approve
                      </button>
                      <button
                        type="submit"
                        name="action"
                        value="deny"
                        className="inline-flex items-center justify-center rounded-md bg-red-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-red-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-500"
                      >
                        Deny
                      </button>
                    </div>
                  </form>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}
    </section>
  );
}
