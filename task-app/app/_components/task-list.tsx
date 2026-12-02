import { connection } from "next/server";
import { UNCATEGORISED_LABEL } from "@/lib/categories/constants";
import { categoryStore } from "@/lib/categories/store";
import { taskStore } from "@/lib/tasks/store";
import { TaskItem } from "./task-item";

export async function TaskList() {
  await connection();
  const [tasks, categories] = await Promise.all([
    taskStore.list(),
    categoryStore.list(),
  ]);
  if (tasks.length === 0) {
    return <p>No tasks for now.</p>;
  }

  const categoryNames = new Map(
    categories.map((category) => [category.id, category.name]),
  );
  // null, or an ID whose category no longer exists, shows as Uncategorised.
  function getCategoryName(categoryId: string | null): string {
    if (categoryId === null) {
      return UNCATEGORISED_LABEL;
    }
    return categoryNames.get(categoryId) ?? UNCATEGORISED_LABEL;
  }

  return (
    <ul>
      {tasks.map((task) => (
        <TaskItem
          key={task.id}
          task={task}
          categoryName={getCategoryName(task.categoryId)}
        />
      ))}
    </ul>
  );
}
