import { ScrollView, ScrollViewContent, Text, View } from 'nitro-ui-renderer'
import { useMemo, useState } from 'react'
import { computeViewModel } from '../lib/analysis/analysis-data'
import { useAnalysisData } from '../components/analysis/use-analysis-data'
import { SelectableTag } from '../components/ui/SelectableTag'
import { Pressable } from '../components/ui/Pressable'
import { SectionCard } from '../components/ui/SectionCard'
import { UnderlineTabs } from '../components/ui/UnderlineTabs'
import { colors } from '../theme'

function currentMonthKey() {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
}

export function AnalyticsPage() {
  const [unit, setUnit] = useState<'month' | 'year'>('month')
  const [month, setMonth] = useState(currentMonthKey)
  const [year, setYear] = useState(() => String(new Date().getFullYear()))
  const [filter, setFilter] = useState('all')
  const { data, tree, kMap, loading, error } = useAnalysisData()

  const vm = useMemo(() => {
    if (!data || !tree) return null
    return computeViewModel({ unit, month, year, filter, kMap, kStored: tree, data })
  }, [unit, month, year, filter, kMap, tree, data])

  if (loading || !vm) {
    return (
      <ScrollView layout={{ flex: 1 }} style={{ background: colors.paper50 }}>
        <ScrollViewContent layout={{ padding: 16 }}>
          <Text color={colors.ink500}>{error ?? '読み込み中…'}</Text>
        </ScrollViewContent>
      </ScrollView>
    )
  }

  const maxBar = Math.max(...vm.bars.map((b) => Math.max(b.incH, b.expH)), 1)

  return (
    <ScrollView layout={{ flex: 1 }} style={{ background: colors.paper50 }}>
      <ScrollViewContent layout={{ padding: 16, gap: 16 }}>
        <Text fontSize={24} fontWeight="bold">分析</Text>
        <UnderlineTabs
          tabs={[
            { key: 'month', label: '月' },
            { key: 'year', label: '年' },
          ]}
          value={unit}
          onChange={(v) => setUnit(v as 'month' | 'year')}
        />
        <View layout={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <MonthNavButton
            label="‹"
            onPress={() => {
              if (unit === 'month') {
                const [y, m] = month.split('-').map(Number)
                const d = new Date(y, m - 2, 1)
                setMonth(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`)
              } else {
                setYear(String(Number(year) - 1))
              }
            }}
          />
          <Text fontWeight="semibold">{unit === 'month' ? month : `${year}年`}</Text>
          <MonthNavButton
            label="›"
            onPress={() => {
              if (unit === 'month') {
                const [y, m] = month.split('-').map(Number)
                const d = new Date(y, m, 1)
                setMonth(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`)
              } else {
                setYear(String(Number(year) + 1))
              }
            }}
          />
        </View>
        <View layout={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {vm.filterTags.map((tag) => (
            <SelectableTag
              key={tag.label}
              label={tag.label}
              selected={tag.selected}
              onPress={() => setFilter(tag.label === '全体' ? 'all' : tag.label)}
            />
          ))}
        </View>
        <SectionCard layout={{ gap: 8 }}>
          <Text fontWeight="semibold">{vm.chartTitle}</Text>
          <Text color={colors.ink500} fontSize={12}>{vm.periodLabel}</Text>
          <View layout={{ flexDirection: 'row', alignItems: 'flex-end', gap: 6, height: 160 }}>
            {vm.bars.map((b, i) => (
              <View key={i} layout={{ flex: 1, alignItems: 'center', justifyContent: 'flex-end', gap: 2 }}>
                <View layout={{ width: '60%', height: Math.max(2, (b.expH / maxBar) * 140) }} style={{ background: colors.blue600, cornerRadius: 4 }} />
                <Text fontSize={10} color={colors.ink500}>{b.label}</Text>
              </View>
            ))}
          </View>
        </SectionCard>
        <SectionCard layout={{ gap: 8 }}>
          <Text fontWeight="semibold">{vm.pieTitle}</Text>
          <Text fontSize={28} fontWeight="bold">{vm.pieCenterValue}</Text>
          <Text color={colors.ink500}>{vm.pieCenterLabel}</Text>
          <View layout={{ gap: 6 }}>
            {vm.slices.map((s, i) => (
              <View key={i} layout={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                <View layout={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <View layout={{ width: 10, height: 10 }} style={{ cornerRadius: 5, background: [colors.blue600,colors.coral500,colors.teal600,colors.amber500,colors.ink300][i % 5] }} />
                  <Text>{s.label}</Text>
                </View>
                <Text>{s.amount}（{s.pct}）</Text>
              </View>
            ))}
          </View>
        </SectionCard>
        <SectionCard layout={{ gap: 8 }}>
          <Text fontWeight="semibold">収支サマリー</Text>
          <SummaryRow label={vm.incLabel} value={vm.incTotal} />
          <SummaryRow label={vm.expLabel} value={vm.expTotal} />
          <SummaryRow label={vm.netLabel} value={vm.netTotal} emphasize />
        </SectionCard>
        {vm.insights.length > 0 ? (
          <SectionCard layout={{ gap: 8 }}>
            <Text fontWeight="semibold">インサイト</Text>
            {vm.insights.map((t, i) => (
              <Text key={i} color={colors.ink700}>・{t}</Text>
            ))}
          </SectionCard>
        ) : null}
      </ScrollViewContent>
    </ScrollView>
  )
}

function MonthNavButton({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} layout={{ paddingHorizontal: 14, paddingVertical: 8 }} style={{ background: colors.paper100, cornerRadius: 8 }}>
      <Text fontSize={18}>{label}</Text>
    </Pressable>
  )
}

function SummaryRow({ label, value, emphasize }: { label: string; value: string; emphasize?: boolean }) {
  return (
    <View layout={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
      <Text color={colors.ink500}>{label}</Text>
      <Text fontWeight={emphasize ? 'bold' : 'semibold'} fontSize={emphasize ? 18 : 15}>{value}</Text>
    </View>
  )
}
