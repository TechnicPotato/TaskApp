import { renameCategoryInputSchema } from "@/lib/categories/schemas";
import { categoryStore } from "@/lib/categories/store";
import { parseJsonBody } from "@/lib/http";

export async function PATCH(
  request: Request,
  { params }: RouteContext<"/api/categories/[id]">,
) {
  const { id } = await params;
  const parsed = await parseJsonBody(
    request,
    renameCategoryInputSchema,
    "Invalid category update.",
  );
  if (!parsed.success) return parsed.response;

  const result = await categoryStore.rename(id, parsed.data.name);
  if (result.success) {
    return Response.json(result.category);
  }

  switch (result.reason) {
    case "name-taken":
      return Response.json(
        { error: "A category with that name already exists." },
        { status: 409 },
      );
    case "not-found":
      return Response.json({ error: "Category not found." }, { status: 404 });
    default: {
      // Fails to compile if the store gains a reason this switch doesn't handle.
      const unhandled: never = result.reason;
      throw new Error(`Unhandled rename failure: ${String(unhandled)}`);
    }
  }
}

export async function DELETE(
  _request: Request,
  { params }: RouteContext<"/api/categories/[id]">,
) {
  const { id } = await params;
  const deleted = await categoryStore.delete(id);

  if (!deleted) {
    return Response.json({ error: "Category not found." }, { status: 404 });
  }
  return new Response(null, { status: 204 });
}
