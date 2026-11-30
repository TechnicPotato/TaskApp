import { afterEach, describe, expect, it } from "vitest";
import { categoryStore } from "@/lib/categories/store";
import { GET, POST } from "./route";

const createdCategoryIds: string[] = [];

async function createTestCategory(name = "Route test category") {
  const result = await categoryStore.create({ name });
  if (!result.success) {
    throw new Error("Could not create the test category.");
  }

  createdCategoryIds.push(result.category.id);
  return result.category;
}

// Accept strings as well as objects so later tests can send malformed JSON.
function makePostRequest(body: Record<string, unknown> | string) {
  return new Request("http://localhost/api/categories", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}

afterEach(async () => {
  await Promise.all(
    createdCategoryIds.splice(0).map((id) => categoryStore.delete(id)),
  );
});

describe("GET /api/categories", () => {
  it("returns categories as JSON", async () => {
    const category = await createTestCategory();

    const response = await GET();

    expect(response.status).toBe(200);
    expect(await response.json()).toContainEqual(category);
  });
});

describe("POST /api/categories", () => {
  it("creates category with trimmed name from valid input", async () => {
    const request = makePostRequest({
      name: "  Work  ",
    });

    const response = await POST(request);

    expect(response.status).toBe(201);
    const category = await response.json();
    createdCategoryIds.push(category.id);
    expect(category).toMatchObject({
      name: "Work",
    });
  });

  it.each([
    {
      description: "reserved name, ignoring case and surrounding whitespace",
      payload: { name: "  unCATEGORISED  " },
      expectedIssue: {
        path: "name",
        message: '"Uncategorised" is reserved for tasks without a category.',
      },
    },
    {
      description: "blank name",
      payload: { name: "   " },
      expectedIssue: {
        path: "name",
        message: "Category name is required.",
      },
    },
    {
      description: "name over 50 characters",
      payload: { name: "c".repeat(51) },
      expectedIssue: {
        path: "name",
        message: "Category name must be 50 characters or fewer.",
      },
    },
    {
      description: "name containing a forward slash",
      payload: { name: "Work/Personal" },
      expectedIssue: {
        path: "name",
        message: "Forward slashes (/) are not allowed.",
      },
    },
    {
      description: "non-string name",
      payload: { name: 42 },
      expectedIssue: {
        path: "name",
        message: "Invalid input: expected string, received number",
      },
    },
  ])("returns 400 for $description", async ({ payload, expectedIssue }) => {
    const categoriesBefore = await categoryStore.list();

    const response = await POST(makePostRequest(payload));

    expect(response.status).toBe(400);
    const body = await response.json();
    expect(body.issues).toContainEqual(expectedIssue);
    expect(body.error).toEqual("Invalid category input.");
    expect(await categoryStore.list()).toEqual(categoriesBefore);
  });

  it.each([
    { description: "an unclosed object", body: '{"name": "Test category"' },
    { description: "plain text", body: "not json" },
    { description: "an empty body", body: "" },
  ])("returns 400 when the body is $description", async ({ body }) => {
    const categoriesBefore = await categoryStore.list();

    const response = await POST(makePostRequest(body));

    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({
      error: "Request body must be valid JSON.",
    });
    expect(await categoryStore.list()).toEqual(categoriesBefore);
  });

  it("returns 409 when the name is already taken, ignoring case", async () => {
    await createTestCategory("Chores");
    const categories = await categoryStore.list();
    const duplicateNameRequest = makePostRequest({
      name: "  CHOres",
    });

    const response = await POST(duplicateNameRequest);

    expect(response.status).toBe(409);
    expect(await response.json()).toEqual({
      error: "A category with that name already exists.",
    });
    expect(await categoryStore.list()).toEqual(categories);
  });
});
