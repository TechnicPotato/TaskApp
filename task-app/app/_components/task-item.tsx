import type { Task } from "@/lib/tasks/types";
import { DeleteTaskButton } from "./delete-task-button";
import { TaskCheckbox } from "./task-checkbox";

type TaskItemProps = {
  task: Task;
  // Resolved by the parent, which already has the categories.
  categoryName: string;
};

export function TaskItem({ task, categoryName }: TaskItemProps) {
  return (
    <li className="flex gap-2">
      <TaskCheckbox id={task.id} done={task.done} title={task.title} />
      <span className={task.done ? "line-through text-gray-500" : undefined}>
        {task.title}
      </span>
      <span className="text-gray-500">{categoryName}</span>
      {task.dueDate && <span>due {task.dueDate}</span>}
      <DeleteTaskButton id={task.id} title={task.title} />
    </li>
  );
}
