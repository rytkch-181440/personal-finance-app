import {
  Banknote,
  BookOpen,
  Car,
  Coffee,
  Ellipsis,
  Gamepad2,
  Gift,
  HeartPulse,
  House,
  PawPrint,
  Shirt,
  ShoppingCart,
  Smartphone,
  Tag,
  Utensils,
  Wallet,
  Zap,
  type LucideIcon,
} from "lucide-solid";
import { Dynamic } from "solid-js/web";
import { HorseIcon } from "./horse-icon";
import type { Category, EntryType } from "@/lib/api/types";

export const ICONS: Record<string, LucideIcon> = {
  tag: Tag,
  utensils: Utensils,
  cart: ShoppingCart,
  car: Car,
  house: House,
  zap: Zap,
  phone: Smartphone,
  game: Gamepad2,
  shirt: Shirt,
  heart: HeartPulse,
  coffee: Coffee,
  book: BookOpen,
  gift: Gift,
  wallet: Wallet,
  banknote: Banknote,
  paw: PawPrint,
  horse: HorseIcon,
  dots: Ellipsis,
};

export const ICON_LABELS: Record<string, string> = {
  tag: "タグ",
  utensils: "食事",
  cart: "買い物",
  car: "乗り物",
  house: "住まい",
  zap: "電気",
  phone: "スマホ",
  game: "ゲーム",
  shirt: "衣類",
  heart: "健康",
  coffee: "カフェ",
  book: "本",
  gift: "ギフト",
  wallet: "財布",
  banknote: "お金",
  paw: "ペット",
  horse: "馬",
  dots: "その他",
};

export const ICON_IDS = Object.keys(ICONS);

export const KN: Record<string, string> = {
  食費: "utensils",
  日用品: "cart",
  交通: "car",
  "住居・光熱": "house",
  通信: "phone",
  娯楽: "game",
  "衣服・美容": "shirt",
  医療: "heart",
  その他: "dots",
  給与: "banknote",
  副収入: "wallet",
  お小遣い: "gift",
  食料品: "cart",
  外食: "utensils",
  カフェ: "coffee",
  "惣菜・弁当": "utensils",
  タクシー: "car",
  家賃: "house",
  電気: "zap",
  スマホ: "phone",
  本: "book",
  ゲーム: "game",
  衣類: "shirt",
  通院: "heart",
  本給: "banknote",
  賞与: "gift",
};

export type CatChild = { id?: string; name: string; icon?: string };
export type CatParent = {
  id?: string;
  name: string;
  icon?: string;
  children?: CatChild[];
};
export type StoredCats = { expense: CatParent[]; income: CatParent[] };

/** APIのフラットなカテゴリ一覧を 大分類→小分類 のツリーに変換する */
export function buildCatTree(categories: Category[]): StoredCats {
  const tree: StoredCats = { expense: [], income: [] };
  const byType = (t: EntryType) =>
    categories
      .filter((c) => c.type === t)
      .sort(
        (a, b) =>
          a.sort_order - b.sort_order || a.name.localeCompare(b.name, "ja"),
      );

  for (const t of ["expense", "income"] as const) {
    const items = byType(t);
    const parents = items.filter((c) => c.parent_id === null);
    tree[t] = parents.map((p) => ({
      id: p.id,
      name: p.name,
      icon: p.icon ?? undefined,
      children: items
        .filter((c) => c.parent_id === p.id)
        .map((c) => ({ id: c.id, name: c.name, icon: c.icon ?? undefined })),
    }));
  }
  return tree;
}

/** カテゴリID → 表示情報（名前・大分類名・type）のマップを作る */
export function buildCatInfo(
  categories: Category[],
): Record<string, { name: string; parentName: string; type: EntryType }> {
  const byId = new Map(categories.map((c) => [c.id, c]));
  const info: Record<
    string,
    { name: string; parentName: string; type: EntryType }
  > = {};
  for (const c of categories) {
    const parent = c.parent_id ? byId.get(c.parent_id) : undefined;
    info[c.id] = {
      name: c.name,
      parentName: parent?.name ?? "",
      type: c.type,
    };
  }
  return info;
}

/** ツリーから アイコン名→アイコンキー のマップを作る */
export function buildKMap(tree: StoredCats | null): Record<string, string> {
  const map: Record<string, string> = {};
  if (tree)
    (["expense", "income"] as const).forEach((k) =>
      tree[k].forEach((p) => {
        if (p.icon) map[p.name] = p.icon;
        (p.children ?? []).forEach((c) => {
          if (c.icon) map[c.name] = c.icon;
        });
      }),
    );
  return map;
}

export function iconKeyFor(name: string, kMap: Record<string, string>): string {
  return kMap[name] ?? KN[name] ?? (name.startsWith("その他") ? "dots" : "tag");
}

export function iconFor(
  name: string,
  kMap: Record<string, string>,
): LucideIcon {
  return ICONS[iconKeyFor(name, kMap)] ?? Tag;
}

export function CatIcon(props: {
  name: string;
  kMap: Record<string, string>;
  size?: number;
  class?: string;
}) {
  const Icon = () => iconFor(props.name, props.kMap);
  return (
    <Dynamic
      component={Icon()}
      size={props.size ?? 18}
      class={props.class}
      aria-hidden="true"
    />
  );
}
