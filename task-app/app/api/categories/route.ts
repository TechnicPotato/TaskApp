import { createCategoryInputSchema } from "@/lib/categories/schemas";
import { categoryStore } from "@/lib/categories/store";
import { parseJsonBody } from "@/lib/http";

export async function GET() {
  const categories = await categoryStore.list();
  return Response.json(categories);
}

export async function POST(request: Request) {
  const parsed = await parseJsonBody(
    request,
    createCategoryInputSchema,
    "Invalid category input.",
  );
  if (!parsed.success) return parsed.response;

  const result = await categoryStore.create(parsed.data);

  if (!result.success) {
    return Response.json(
      { error: "A category with that name already exists." },
      { status: 409 },
    );
  }
  return Response.json(result.category, { status: 201 });
}
