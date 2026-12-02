import { TaskList } from "./_components/task-list";
import { Suspense } from "react";
import { NewTaskForm } from "./_components/new-task-form";

export default function Home() {
  return (
    <main>
      <h1>Tasks</h1>
      <Suspense fallback={<p>Loading form...</p>}>
        <NewTaskForm />
      </Suspense>
      <Suspense fallback={<p>Loading tasks...</p>}>
        <TaskList />
      </Suspense>
    </main>
  );
}
