import { ScrollView, ScrollViewContent, Text, View } from 'nitro-ui-renderer'
import { useCallback, useEffect, useState } from 'react'
import { listTransactions } from '../lib/api/transactions'
import type { Transaction } from '../lib/api/types'
import { Pressable } from '../components/ui/Pressable'
import { colors } from '../theme'

function monthKey(d: Date): string {
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}`
}

export function CalendarPage() {
  const [cursor, setCursor] = useState(() => {
    const d = new Date()
    return new Date(d.getFullYear(), d.getMonth(), 1)
  })
  const [transactions, setTransactions] = useState<Transaction[]>([])
  const [error, setError] = useState<string | null>(null)

  const key = monthKey(cursor)
  const refresh = useCallback(async () => {
    try {
      const [year, month] = key.split('-').map(Number)
      const mm = String(month).padStart(2, '0')
      const last = new Date(year, month, 0).getDate()
      setTransactions(await listTransactions({ from: `${year}-${mm}-01`, to: `${year}-${mm}-${String(last).padStart(2, '0')}`, limit: 500 }))
      setError(null)
    } catch (e) {
      setError(e instanceof Error ? e.message : '読み込みに失敗しました。')
    }
  }, [key])

  useEffect(() => {
    void refresh()
  }, [refresh])

  const byDay = new Map<number, { expense: number; income: number }>()
  for (const t of transactions) {
    const day = Number(t.occurred_on.slice(8, 10))
    const cur = byDay.get(day) ?? { expense: 0, income: 0 }
    if (t.entry_type === 'expense') cur.expense += t.amount
    else cur.income += t.amount
    byDay.set(day, cur)
  }

  const year = cursor.getFullYear()
  const month = cursor.getMonth()
  const firstWeekday = new Date(year, month, 1).getDay()
  const daysInMonth = new Date(year, month + 1, 0).getDate()
  const cells: (number | null)[] = [
    ...Array.from({ length: firstWeekday }, () => null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ]
  while (cells.length % 7 !== 0) cells.push(null)

  const shift = (delta: number) => setCursor(new Date(year, month + delta, 1))

  return (
    <ScrollView layout={{ flex: 1 }} style={{ background: colors.paper50 }}>
      <ScrollViewContent layout={{ padding: 16, gap: 16 }}>
        <View layout={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <Text fontSize={20} fontWeight="bold">{`${year}年${month + 1}月`}</Text>
          <View layout={{ flexDirection: 'row', gap: 8 }}>
            <NavButton label="‹" onPress={() => shift(-1)} />
            <NavButton label="›" onPress={() => shift(1)} />
          </View>
        </View>
        {error ? <Text color={colors.red600}>{error}</Text> : null}
        <View layout={{ flexDirection: 'row' }}>
          {['日', '月', '火', '水', '木', '金', '土'].map((d) => (
            <Text key={d} layout={{ flex: 1 }} textAlign="center" color={colors.ink500} fontSize={12}>{d}</Text>
          ))}
        </View>
        <View layout={{ flexDirection: 'row', flexWrap: 'wrap' }}>
          {cells.map((day, i) => {
            if (day === null) return <View key={i} layout={{ width: '14.2857%', height: 56 }} />
            const s = byDay.get(day)
            return (
              <View key={i} layout={{ width: '14.2857%', height: 56, padding: 4, gap: 2 }}>
                <Text fontSize={12}>{String(day)}</Text>
                {s ? (
                  <View layout={{ gap: 1 }}>
                    {s.expense > 0 ? <Text fontSize={10} color={colors.red600}>-{s.expense.toLocaleString('ja-JP')}</Text> : null}
                    {s.income > 0 ? <Text fontSize={10} color={colors.green600}>+{s.income.toLocaleString('ja-JP')}</Text> : null}
                  </View>
                ) : null}
              </View>
            )
          })}
        </View>
      </ScrollViewContent>
    </ScrollView>
  )
}

function NavButton({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} layout={{ paddingHorizontal: 14, paddingVertical: 8 }} style={{ background: colors.paper100, cornerRadius: 8 }}>
      <Text fontSize={18}>{label}</Text>
    </Pressable>
  )
}
