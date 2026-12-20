import { createEffect, createMemo, createSignal } from "solid-js";
import { listCategories } from "@/lib/api/categories";
import type { Category, EntryType } from "@/lib/api/types";
import {
  buildCatInfo,
  buildCatTree,
  buildKMap,
  type StoredCats,
} from "./category-icon";

export type CatInfo = Record<
  string,
  { name: string; parentName: string; type: EntryType }
>;

/** カテゴリをAPIから取得し、ツリー・アイコンマップ・ID参照を提供する */
export function useCategories() {
  const [categories, setCategories] = createSignal<Category[] | null>(null);
  const [error, setError] = createSignal<string | null>(null);

  const refresh = async () => {
    try {
      setCategories(await listCategories());
      setError(null);
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "カテゴリの取得に失敗しました。",
      );
    }
  };

  createEffect(() => {
    void refresh();
  });

  const tree = createMemo<StoredCats | null>(() => {
    const cats = categories();
    return cats ? buildCatTree(cats) : null;
  });
  const kMap = createMemo(() => buildKMap(tree()));
  const catInfo = createMemo<CatInfo>(() => {
    const cats = categories();
    return cats ? buildCatInfo(cats) : {};
  });

  return {
    get categories() {
      return categories();
    },
    get tree() {
      return tree();
    },
    get kMap() {
      return kMap();
    },
    get catInfo() {
      return catInfo();
    },
    get loading() {
      return categories() === null && error() === null;
    },
    get error() {
      return error();
    },
    refresh,
  };
}
