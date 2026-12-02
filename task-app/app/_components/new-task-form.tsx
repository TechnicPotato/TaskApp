import { connection } from "next/server";
import { AddTaskForm } from "./add-task-form";
import { categoryStore } from "@/lib/categories/store";

export async function NewTaskForm() {
  await connection();
  const categories = await categoryStore.list();
  return <AddTaskForm categories={categories} />;
}
