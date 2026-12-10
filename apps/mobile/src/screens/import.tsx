import { ScrollView, ScrollViewContent, Text, View } from 'nitro-ui-renderer'
import { useMemo, useState } from 'react'
import { createTransaction } from '../lib/api/transactions'
import type { EntryType } from '../lib/api/types'
import { ActionButton } from '../components/ui/ActionButton'
import { LabeledCheckbox } from '../components/ui/LabeledCheckbox'
import { Pressable } from '../components/ui/Pressable'
import { SectionCard } from '../components/ui/SectionCard'
import { StatusBadge } from '../components/ui/StatusBadge'
import { UnderlineTabs } from '../components/ui/UnderlineTabs'
import { CatIcon } from '../components/categories/CatIcon'
import { useCategories } from '../components/categories/use-categories'
import { colors } from '../theme'

const yen = (n: number) => '¥' + n.toLocaleString('ja-JP')

type Kind = 'auto' | 'check' | 'dup'
type Row = { store: string; date: string; amt: number; cat: string; kind: Kind; checked: boolean }

const ROWS: Row[] = [
  { store: '○○スーパー 駅前店', date: '11/21', amt: 4320, cat: '食費', kind: 'auto', checked: true },
  { store: '□□鉄道 ICチャージ', date: '11/20', amt: 3000, cat: '交通', kind: 'auto', checked: true },
  { store: '動画配信サービス', date: '11/19', amt: 1490, cat: '娯楽', kind: 'auto', checked: true },
  { store: '△△ドラッグ 中央店', date: '11/18', amt: 1860, cat: '日用品', kind: 'auto', checked: true },
  { store: '××ショップ オンライン', date: '11/15', amt: 6980, cat: '', kind: 'check', checked: true },
  { store: '△△サービス', date: '11/09', amt: 2480, cat: '', kind: 'check', checked: true },
  { store: '○○スーパー 駅前店', date: '11/12', amt: 4320, cat: '食費', kind: 'dup', checked: false },
]

const META: Record<Kind, { status: string; tone: 'success' | 'warning' | 'danger' }> = {
  auto: { status: '自動分類', tone: 'success' },
  check: { status: '要確認', tone: 'warning' },
  dup: { status: '重複の可能性', tone: 'danger' },
}

const STEPS = ['ファイル選択', '内容確認', '完了']

export function ImportPage() {
  const { tree, kMap, categories } = useCategories()
  const [filter, setFilter] = useState('all')
  const [rows, setRows] = useState<Row[]>(ROWS)
  const [message, setMessage] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const catIdByName = useMemo(() => {
    const map = new Map<string, string>()
    for (const c of categories ?? []) map.set(c.name, c.id)
    return map
  }, [categories])

  const cycleCategory = (index: number) => {
    const names = (tree?.expense ?? []).map((p) => p.name)
    if (names.length === 0) return
    setRows((prev) =>
      prev.map((r, i) => {
        if (i !== index) return r
        const cur = names.indexOf(r.cat)
        return { ...r, cat: names[(cur + 1) % names.length] }
      }),
    )
  }

  const visible = rows.filter((r) => filter === 'all' || r.kind === filter)
  const checkedCount = rows.filter((r) => r.checked).length

  const doImport = async () => {
    setBusy(true)
    setMessage(null)
    let ok = 0
    let skipped = 0
    for (const r of rows.filter((x) => x.checked)) {
      const catId = catIdByName.get(r.cat)
      if (!catId) {
        skipped++
        continue
      }
      const [m, d] = r.date.split('/')
      try {
        await createTransaction({
          category_id: catId,
          occurred_on: `2026-${String(Number(m)).padStart(2, '0')}-${String(Number(d)).padStart(2, '0')}`,
          entry_type: 'expense' as EntryType,
          amount: r.amt,
          memo: r.store,
          source: 'csv',
        })
        ok++
      } catch {
        skipped++
      }
    }
    setMessage(`${ok}件を取り込みました${skipped ? `（${skipped}件スキップ）` : ''}。`)
    setBusy(false)
  }

  return (
    <ScrollView layout={{ flex: 1 }} style={{ background: colors.paper50 }}>
      <ScrollViewContent layout={{ padding: 16, gap: 16 }}>
        <View layout={{ gap: 8 }}>
          <Text fontSize={24} fontWeight="bold">カード明細を取り込む</Text>
          <View layout={{ flexDirection: 'row', gap: 16 }}>
            {STEPS.map((s, i) => (
              <Text key={s} fontSize={12} color={i === 1 ? colors.blue600 : colors.ink500} fontWeight={i === 1 ? 'bold' : 'regular'}>
                ({String(i + 1).padStart(2, '0')}) {s}
              </Text>
            ))}
          </View>
        </View>
        <UnderlineTabs
          tabs={[
            { key: 'all', label: `すべて ${rows.length}` },
            { key: 'check', label: `要確認 ${rows.filter((r) => r.kind === 'check').length}` },
            { key: 'dup', label: `重複の可能性 ${rows.filter((r) => r.kind === 'dup').length}` },
          ]}
          value={filter}
          onChange={setFilter}
        />
        <SectionCard layout={{ gap: 0, padding: 0 }}>
          {visible.map((r) => {
            const i = rows.indexOf(r)
            const m = META[r.kind]
            return (
              <View key={i} layout={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 10 }}>
                <LabeledCheckbox
                  label={r.store}
                  checked={r.checked}
                  onPress={() => setRows((prev) => prev.map((x, j) => (j === i ? { ...x, checked: !x.checked } : x)))}
                  layout={{ flex: 1 }}
                />
                <Text fontSize={12} color={colors.ink500}>{r.date}</Text>
                <Pressable onPress={() => cycleCategory(i)} layout={{ minWidth: 72 }}>
                  <View layout={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                    {r.cat ? <CatIcon name={r.cat} kMap={kMap} size={14} /> : null}
                    <Text fontSize={12} color={r.cat ? colors.ink900 : colors.red600} numberOfLines={1}>{r.cat || '未分類'}</Text>
                  </View>
                </Pressable>
                <StatusBadge label={m.status} tone={m.tone} />
                <Text fontWeight="semibold">{yen(r.amt)}</Text>
              </View>
            )
          })}
        </SectionCard>
        <Text fontSize={12} color={colors.ink500}>カテゴリをタップすると変更できます。チェックを入れた明細だけを取り込みます。</Text>
        <SectionCard layout={{ gap: 8 }}>
          <Text fontWeight="semibold">取り込みの概要</Text>
          <Text>{`${checkedCount}件を取り込みます`}</Text>
          {message ? <Text color={colors.green600}>{message}</Text> : null}
          <ActionButton title={busy ? '取り込み中…' : `${checkedCount}件を取り込む`} onPress={() => void doImport()} disabled={busy || checkedCount === 0} />
        </SectionCard>
      </ScrollViewContent>
    </ScrollView>
  )
}
