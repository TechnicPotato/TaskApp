import { afterEach, describe, expect, it } from "vitest";
import { categoryStore } from "@/lib/categories/store";
import { taskStore } from "@/lib/tasks/store";
import { GET, POST } from "./route";

const createdTaskIds: string[] = [];
const createdCategoryIds: string[] = [];

async function createTestTask() {
  const task = await taskStore.create({
    title: "Collection route test task",
    categoryId: null,
    dueDate: null,
  });
  createdTaskIds.push(task.id);
  return task;
}

async function createTestCategory(name: string) {
  const result = await categoryStore.create({ name });
  if (!result.success) {
    throw new Error(`Could not create the test category "${name}".`);
  }
  createdCategoryIds.push(result.category.id);
  return result.category;
}

// String format to allow for malformed JSON to be tested.
function makePostRequest(body: Record<string, unknown> | string) {
  return new Request("http://localhost/api/tasks", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}

afterEach(async () => {
  await Promise.all([
    ...createdTaskIds.splice(0).map((id) => taskStore.delete(id)),
    ...createdCategoryIds.splice(0).map((id) => categoryStore.delete(id)),
  ]);
});

describe("GET /api/tasks", () => {
  it("returns the tasks as JSON", async () => {
    const task = await createTestTask();

    const response = await GET();

    expect(response.status).toBe(200);
    expect(await response.json()).toContainEqual(task);
  });
});

describe("POST /api/tasks", () => {
  it("defaults dueDate and categoryId to null when missing", async () => {
    const request = makePostRequest({
      title: "Plan the week",
    });

    const response = await POST(request);
    const task = await response.json();
    createdTaskIds.push(task.id);

    expect(response.status).toBe(201);
    expect(task).toMatchObject({
      title: "Plan the week",
      categoryId: null,
      done: false,
      dueDate: null,
    });
  });

  it("creates a task with trimmed title from valid input", async () => {
    const request = makePostRequest({
      title: "  Plan the week  ",
      dueDate: "2026-11-01",
    });

    const response = await POST(request);
    const task = await response.json();
    createdTaskIds.push(task.id);

    expect(response.status).toBe(201);
    expect(task).toMatchObject({
      title: "Plan the week",
      categoryId: null,
      done: false,
      dueDate: "2026-11-01",
    });
  });

  it("creates a task in an existing category", async () => {
    const category = await createTestCategory("Work");

    const response = await POST(
      makePostRequest({ title: "Write the report", categoryId: category.id }),
    );
    const task = await response.json();
    createdTaskIds.push(task.id);

    expect(response.status).toBe(201);
    expect(task).toMatchObject({
      title: "Write the report",
      categoryId: category.id,
    });
  });

  it("returns 400 for an unknown category", async () => {
    const tasksBefore = await taskStore.list();

    const response = await POST(
      makePostRequest({
        title: "Write the report",
        categoryId: "missing-category-id",
      }),
    );

    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ error: "Category not found." });
    expect(await taskStore.list()).toEqual(tasksBefore);
  });

  it.each([
    {
      description: "blank title",
      payload: { title: "  " },
      expectedIssue: { path: "title", message: "Title is required." },
    },
    {
      description: "title over 200 characters",
      payload: { title: "t".repeat(201) },
      expectedIssue: {
        path: "title",
        message: "Title must be 200 characters or fewer.",
      },
    },
    {
      description: "empty category ID",
      payload: { title: "Test task", categoryId: "" },
      expectedIssue: {
        path: "categoryId",
        message: "Category ID must not be empty.",
      },
    },
    {
      description: "impossible date",
      payload: { title: "Test task", dueDate: "2026-02-30" },
      expectedIssue: {
        path: "dueDate",
        message: "Due date must be a real date in YYYY-MM-DD format.",
      },
    },
    {
      description: "bad date format",
      payload: { title: "Test task", dueDate: "01/11/2026" },
      expectedIssue: {
        path: "dueDate",
        message: "Due date must be a real date in YYYY-MM-DD format.",
      },
    },
  ])("returns 400 for $description", async ({ payload, expectedIssue }) => {
    const tasksBefore = await taskStore.list();

    const response = await POST(makePostRequest(payload));

    expect(response.status).toBe(400);
    const body = await response.json();
    expect(body.issues).toContainEqual(expectedIssue);
    expect(await taskStore.list()).toEqual(tasksBefore);
  });

  it.each([
    { description: "an unclosed object", body: '{"title": "Test task"' },
    { description: "plain text", body: "not json" },
    { description: "an empty body", body: "" },
  ])("returns 400 when the body is $description", async ({ body }) => {
    const tasksBefore = await taskStore.list();

    const response = await POST(makePostRequest(body));

    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({
      error: "Request body must be valid JSON.",
    });
    expect(await taskStore.list()).toEqual(tasksBefore);
  });
});
