import { ScrollView, ScrollViewContent, Text, View } from 'nitro-ui-renderer'
import { useCallback, useEffect, useState } from 'react'
import { deleteTransaction, listTransactions } from '../lib/api/transactions'
import type { Transaction } from '../lib/api/types'
import { ActionButton } from '../components/ui/ActionButton'
import { Pressable } from '../components/ui/Pressable'
import { SectionCard } from '../components/ui/SectionCard'
import { StatusBadge } from '../components/ui/StatusBadge'
import { CatIcon } from '../components/categories/CatIcon'
import { useCategories } from '../components/categories/use-categories'
import { colors } from '../theme'

export function HistoryPage() {
  const { catInfo, kMap, error: catError } = useCategories()
  const [items, setItems] = useState<Transaction[] | null>(null)
  const [error, setError] = useState<string | null>(null)

  const refresh = useCallback(async () => {
    try {
      setItems(await listTransactions({ limit: 200 }))
      setError(null)
    } catch (e) {
      setError(e instanceof Error ? e.message : '履歴の取得に失敗しました。')
    }
  }, [])

  useEffect(() => {
    void refresh()
  }, [refresh])

  const remove = async (id: string) => {
    try {
      await deleteTransaction(id)
      setItems((prev) => (prev ?? []).filter((t) => t.id !== id))
    } catch (e) {
      setError(e instanceof Error ? e.message : '削除に失敗しました。')
    }
  }

  const groups = new Map<string, Transaction[]>()
  for (const t of items ?? []) {
    const key = t.occurred_on
    const list = groups.get(key) ?? []
    list.push(t)
    groups.set(key, list)
  }
  const sortedDates = [...groups.keys()].sort().reverse()

  return (
    <ScrollView layout={{ flex: 1 }} style={{ background: colors.paper50 }}>
      <ScrollViewContent layout={{ padding: 16, gap: 16 }}>
        <ActionButton title="再読み込み" variant="secondary" onPress={() => void refresh()} layout={{ alignSelf: 'flex-end' }} />
        {error ?? catError ? <Text color={colors.red600}>{(error ?? catError) ?? ''}</Text> : null}
        {items === null && !error ? <Text color={colors.ink500}>読み込み中…</Text> : null}
        {items !== null && items.length === 0 ? <Text color={colors.ink500}>履歴はありません。</Text> : null}
        {sortedDates.map((date) => (
          <View key={date} layout={{ gap: 8 }}>
            <Text fontWeight="semibold">{date}</Text>
            {(groups.get(date) ?? []).map((t) => {
              const info = catInfo[t.category_id]
              const name = info?.name ?? t.category_id
              const isExpense = t.entry_type === 'expense'
              return (
                <SectionCard key={t.id} layout={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                  <CatIcon name={name} kMap={kMap} size={22} />
                  <View layout={{ flex: 1, gap: 2 }}>
                    <Text fontWeight="semibold">{name}</Text>
                    <Text fontSize={12} color={colors.ink500}>{info?.parentName ? `${info.parentName} · ` : ''}{t.memo ?? ''}</Text>
                  </View>
                  <StatusBadge label={isExpense ? '支出' : '収入'} tone={isExpense ? 'neutral' : 'success'} />
                  <Text color={isExpense ? colors.ink900 : colors.green600} fontWeight="semibold">
                    {isExpense ? '-' : '+'}¥{t.amount.toLocaleString('ja-JP')}
                  </Text>
                  <Pressable onPress={() => void remove(t.id)} layout={{ padding: 8 }}>
                    <Text color={colors.red600}>削除</Text>
                  </Pressable>
                </SectionCard>
              )
            })}
          </View>
        ))}
      </ScrollViewContent>
    </ScrollView>
  )
}
