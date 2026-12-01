import type { Task, TaskStore } from "./types";
import { randomUUID } from "node:crypto";

export function createInMemoryTaskStore(): TaskStore {
  const storage: Map<string, Task> = new Map<string, Task>();

  const taskStore: TaskStore = {
    async create(inputDetails) {
      const newTask: Task = {
        id: randomUUID(),
        title: inputDetails.title,
        done: false,
        categoryId: inputDetails.categoryId,
        dueDate: inputDetails.dueDate,
        createdAt: new Date().toISOString(),
      };
      storage.set(newTask.id, newTask);
      return { ...newTask };
    },

    async delete(id) {
      return storage.delete(id);
    },

    async list() {
      return Array.from(storage.values(), (task) => ({ ...task })).sort(
        (a, b) => Date.parse(a.createdAt) - Date.parse(b.createdAt),
      );
    },

    async setDone(id, done) {
      // Replaces rather than mutates, so caller doesn't hold a reference into storage.
      const task = storage.get(id);
      if (task === undefined) return null;

      const updated = { ...task, done };
      storage.set(id, updated);
      return { ...updated };
    },
  };
  return taskStore;
}
