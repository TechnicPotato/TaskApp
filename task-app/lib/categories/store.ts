import "server-only";

import { Firestore } from "@google-cloud/firestore";
import type { CategoryStore } from "./types";
import { createInMemoryCategoryStore } from "./in-memory-category-store";
import { createFirestoreCategoryStore } from "./firestore-category-store";

const globalForCategoryStore = globalThis as unknown as {
  categoryStore?: CategoryStore;
};

function createCategoryStore(): CategoryStore {
  // Same env as TASK_STORE to ensure both tasks and categories share a backend
  const categoryStoreType = process.env.TASK_STORE;
  switch (categoryStoreType) {
    case "memory":
    case undefined:
      console.info("Using category store: memory");
      return createInMemoryCategoryStore();
    case "firestore":
      console.info("Using category store: firestore");
      return createFirestoreCategoryStore(new Firestore());
    default:
      throw new Error(
        `Invalid TASK_STORE value "${categoryStoreType}": expected "memory" or "firestore"`,
      );
  }
}

export const categoryStore = (globalForCategoryStore.categoryStore ??=
  createCategoryStore());
