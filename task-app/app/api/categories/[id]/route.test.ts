import { afterEach, describe, it, expect } from "vitest";
import { categoryStore } from "@/lib/categories/store";
import { DELETE, PATCH } from "./route";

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
function makePatchRequest(id: string, body: Record<string, unknown> | string) {
  return new Request(`http://localhost/api/categories/${id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}

function makeDeleteRequest(id: string) {
  return new Request(`http://localhost/api/categories/${id}`, {
    method: "DELETE",
  });
}

// Next route handlers receive dynamic params asynchronously.
function makeRouteContext(id: string) {
  return { params: Promise.resolve({ id }) };
}

afterEach(async () => {
  await Promise.all(
    createdCategoryIds.splice(0).map((id) => categoryStore.delete(id)),
  );
});

describe("PATCH /api/categories/[id]", () => {
  it("renames an existing category", async () => {
    const category = await createTestCategory("Work");
    const patch = makePatchRequest(category.id, { name: "Coding" });

    const response = await PATCH(patch, makeRouteContext(category.id));

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      id: category.id,
      name: "Coding",
    });
    expect(await categoryStore.get(category.id)).toEqual({
      id: category.id,
      name: "Coding",
    });
  });

  it("trims the new name", async () => {
    const category = await createTestCategory("Work");

    const response = await PATCH(
      makePatchRequest(category.id, { name: "  Coding  " }),
      makeRouteContext(category.id),
    );

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ id: category.id, name: "Coding" });
    expect(await categoryStore.get(category.id)).toEqual({
      id: category.id,
      name: "Coding",
    });
  });

  it.each([
    {
      description: "a blank name",
      name: "   ",
      issueMessage: "Category name is required.",
    },
    {
      description: "a name over 50 characters",
      name: "c".repeat(51),
      issueMessage: "Category name must be 50 characters or fewer.",
    },
    {
      description: "a name containing a forward slash",
      name: "Work/Personal",
      issueMessage: "Forward slashes (/) are not allowed.",
    },
    {
      description: "the reserved name",
      name: "Uncategorised",
      issueMessage:
        '\"Uncategorised\" is reserved for tasks without a category.',
    },
  ])("returns 400 for $description", async ({ name, issueMessage }) => {
    const category = await createTestCategory("Work");

    const response = await PATCH(
      makePatchRequest(category.id, { name }),
      makeRouteContext(category.id),
    );

    expect(response.status).toBe(400);
    expect(await response.json()).toMatchObject({
      issues: [{ path: "name", message: issueMessage }],
    });
    expect(await categoryStore.get(category.id)).toEqual(category);
  });

  it("returns 400 for malformed JSON", async () => {
    const category = await createTestCategory("Work");

    const response = await PATCH(
      makePatchRequest(category.id, "{invalid json"),
      makeRouteContext(category.id),
    );

    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({
      error: "Request body must be valid JSON.",
    });
    expect(await categoryStore.get(category.id)).toEqual(category);
  });

  it("returns 409 when the new name is already taken", async () => {
    const category = await createTestCategory("Work");
    const otherCategory = await createTestCategory("Coding");

    const response = await PATCH(
      makePatchRequest(category.id, { name: otherCategory.name }),
      makeRouteContext(category.id),
    );

    expect(response.status).toBe(409);
    expect(await response.json()).toEqual({
      error: "A category with that name already exists.",
    });
    expect(await categoryStore.get(category.id)).toEqual(category);
    expect(await categoryStore.get(otherCategory.id)).toEqual(otherCategory);
  });

  it("returns 404 when the category does not exist", async () => {
    const id = "missing-category-id";

    const response = await PATCH(
      makePatchRequest(id, { name: "Coding" }),
      makeRouteContext(id),
    );

    expect(response.status).toBe(404);
    expect(await response.json()).toEqual({ error: "Category not found." });
  });
});

describe("DELETE /api/categories/[id]", () => {
  it("deletes an existing category", async () => {
    const category = await createTestCategory("Work");

    const response = await DELETE(
      makeDeleteRequest(category.id),
      makeRouteContext(category.id),
    );

    expect(response.status).toBe(204);
    expect(await categoryStore.get(category.id)).toBeNull();
  });

  it("returns 404 when the category does not exist", async () => {
    const id = "missing-category-id";

    const response = await DELETE(makeDeleteRequest(id), makeRouteContext(id));

    expect(response.status).toBe(404);
    expect(await response.json()).toEqual({ error: "Category not found." });
  });
});
