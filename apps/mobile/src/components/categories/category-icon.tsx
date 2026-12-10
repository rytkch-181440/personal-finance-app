import type { ImageLoader } from 'nitro-ui-renderer/hybrids'
import banknote from '../../assets/icons/categories/banknote.svg'
import book from '../../assets/icons/categories/book.svg'
import car from '../../assets/icons/categories/car.svg'
import cart from '../../assets/icons/categories/cart.svg'
import coffee from '../../assets/icons/categories/coffee.svg'
import dots from '../../assets/icons/categories/dots.svg'
import game from '../../assets/icons/categories/game.svg'
import gift from '../../assets/icons/categories/gift.svg'
import heart from '../../assets/icons/categories/heart.svg'
import horse from '../../assets/icons/categories/horse.svg'
import house from '../../assets/icons/categories/house.svg'
import paw from '../../assets/icons/categories/paw.svg'
import phone from '../../assets/icons/categories/phone.svg'
import shirt from '../../assets/icons/categories/shirt.svg'
import tag from '../../assets/icons/categories/tag.svg'
import utensils from '../../assets/icons/categories/utensils.svg'
import wallet from '../../assets/icons/categories/wallet.svg'
import zap from '../../assets/icons/categories/zap.svg'
import type { Category, EntryType } from '../../lib/api/types'

export const ICONS: Record<string, ImageLoader> = {
  tag, utensils, cart, car, house, zap, phone, game, shirt, heart,
  coffee, book, gift, wallet, banknote, paw, horse, dots,
}

export const ICON_LABELS: Record<string, string> = {
  tag: 'タグ', utensils: '食事', cart: '買い物', car: '乗り物', house: '住まい',
  zap: '電気', phone: 'スマホ', game: 'ゲーム', shirt: '衣類', heart: '健康',
  coffee: 'カフェ', book: '本', gift: 'ギフト', wallet: '財布', banknote: 'お金',
  paw: 'ペット', horse: '馬', dots: 'その他',
}

export const ICON_IDS = Object.keys(ICONS)

export const KN: Record<string, string> = {
  食費: 'utensils', 日用品: 'cart', 交通: 'car', '住居・光熱': 'house',
  通信: 'phone', 娯楽: 'game', '衣服・美容': 'shirt', 医療: 'heart', その他: 'dots',
  給与: 'banknote', 副収入: 'wallet', お小遣い: 'gift', 食料品: 'cart',
  外食: 'utensils', カフェ: 'coffee', '惣菜・弁当': 'utensils', タクシー: 'car',
  家賃: 'house', 電気: 'zap', スマホ: 'phone', 本: 'book', ゲーム: 'game',
  衣類: 'shirt', 通院: 'heart', 本給: 'banknote', 賞与: 'gift',
}

export type CatChild = { id?: string; name: string; icon?: string }
export type CatParent = { id?: string; name: string; icon?: string; children?: CatChild[] }
export type StoredCats = { expense: CatParent[]; income: CatParent[] }

export function buildCatTree(categories: Category[]): StoredCats {
  const tree: StoredCats = { expense: [], income: [] }
  const byType = (t: EntryType) =>
    categories
      .filter((c) => c.type === t)
      .sort((a, b) => a.sort_order - b.sort_order || a.name.localeCompare(b.name, 'ja'))
  for (const t of ['expense', 'income'] as const) {
    const items = byType(t)
    tree[t] = items
      .filter((c) => c.parent_id === null)
      .map((p) => ({
        id: p.id,
        name: p.name,
        icon: p.icon ?? undefined,
        children: items
          .filter((c) => c.parent_id === p.id)
          .map((c) => ({ id: c.id, name: c.name, icon: c.icon ?? undefined })),
      }))
  }
  return tree
}

export function buildCatInfo(
  categories: Category[],
): Record<string, { name: string; parentName: string; type: EntryType }> {
  const byId = new Map(categories.map((c) => [c.id, c]))
  const info: Record<string, { name: string; parentName: string; type: EntryType }> = {}
  for (const c of categories) {
    const parent = c.parent_id ? byId.get(c.parent_id) : undefined
    info[c.id] = { name: c.name, parentName: parent?.name ?? '', type: c.type }
  }
  return info
}

export function buildKMap(tree: StoredCats | null): Record<string, string> {
  const map: Record<string, string> = {}
  if (tree)
    (['expense', 'income'] as const).forEach((k) =>
      tree[k].forEach((p) => {
        if (p.icon) map[p.name] = p.icon
        ;(p.children ?? []).forEach((c) => {
          if (c.icon) map[c.name] = c.icon
        })
      }),
    )
  return map
}

export function iconKeyFor(name: string, kMap: Record<string, string>): string {
  return kMap[name] ?? KN[name] ?? (name.startsWith('その他') ? 'dots' : 'tag')
}

export function iconFor(name: string, kMap: Record<string, string>): ImageLoader {
  return ICONS[iconKeyFor(name, kMap)] ?? tag
}
