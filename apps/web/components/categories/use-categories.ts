"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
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
  const [categories, setCategories] = useState<Category[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      setCategories(await listCategories());
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "カテゴリの取得に失敗しました。");
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const tree = useMemo<StoredCats | null>(
    () => (categories ? buildCatTree(categories) : null),
    [categories]
  );
  const kMap = useMemo(() => buildKMap(tree), [tree]);
  const catInfo = useMemo<CatInfo>(
    () => (categories ? buildCatInfo(categories) : {}),
    [categories]
  );

  return {
    categories,
    tree,
    kMap,
    catInfo,
    loading: categories === null && error === null,
    error,
    refresh,
  };
}
