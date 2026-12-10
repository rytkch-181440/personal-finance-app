import { ScrollView, ScrollViewContent, Text, View } from 'nitro-ui-renderer'
import { useNavigation } from 'nitro-ui-navigation'
import { useMemo, useState } from 'react'
import { createTransaction } from '../lib/api/transactions'
import type { EntryType } from '../lib/api/types'
import { ActionButton } from '../components/ui/ActionButton'
import { FormInput } from '../components/ui/FormInput'
import { Pressable } from '../components/ui/Pressable'
import { SelectableTag } from '../components/ui/SelectableTag'
import { CatIcon } from '../components/categories/CatIcon'
import { useCategories } from '../components/categories/use-categories'
import { colors } from '../theme'

function today(): string {
  const d = new Date()
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}

export function EntryPage() {
  const navigation = useNavigation()
  const { tree, kMap, error: catError } = useCategories()
  const [type, setType] = useState<EntryType>('expense')
  const [categoryId, setCategoryId] = useState<string | null>(null)
  const [amount, setAmount] = useState('')
  const [occurredOn, setOccurredOn] = useState(today())
  const [memo, setMemo] = useState('')
  const [message, setMessage] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const leaves = useMemo(() => {
    const list: { id: string; name: string }[] = []
    for (const p of tree?.[type] ?? []) {
      if (p.children && p.children.length > 0) {
        for (const c of p.children) if (c.id) list.push({ id: c.id, name: c.name })
      } else if (p.id) {
        list.push({ id: p.id, name: p.name })
      }
    }
    return list
  }, [tree, type])

  const submit = async () => {
    if (!categoryId || !amount) {
      setMessage('カテゴリと金額を入力してください。')
      return
    }
    setBusy(true)
    setMessage(null)
    try {
      await createTransaction({
        category_id: categoryId,
        occurred_on: occurredOn,
        entry_type: type,
        amount: Number(amount),
        memo: memo || null,
        source: 'manual',
      })
      setMessage('記録しました。')
      setAmount('')
      setMemo('')
    } catch (e) {
      setMessage(e instanceof Error ? e.message : '保存に失敗しました。')
    } finally {
      setBusy(false)
    }
  }

  return (
    <ScrollView layout={{ flex: 1 }} style={{ background: colors.paper50 }}>
      <ScrollViewContent layout={{ padding: 16, gap: 16 }}>
        <View layout={{ flexDirection: 'row', justifyContent: 'flex-end' }}>
          <Pressable onPress={() => (navigation.navigate as (name: string) => void)('Categories')} layout={{ padding: 8 }}>
            <Text color={colors.blue600}>カテゴリ設定</Text>
          </Pressable>
        </View>
        <View layout={{ flexDirection: 'row', gap: 8 }}>
          <SelectableTag label="支出" selected={type === 'expense'} onPress={() => { setType('expense'); setCategoryId(null) }} />
          <SelectableTag label="収入" selected={type === 'income'} onPress={() => { setType('income'); setCategoryId(null) }} />
        </View>
        {catError ? <Text color={colors.red600}>{catError}</Text> : null}
        <View layout={{ gap: 8 }}>
          <Text fontWeight="semibold">カテゴリ</Text>
          <View layout={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {leaves.map((c) => (
              <Pressable
                key={c.id}
                onPress={() => setCategoryId(c.id)}
                layout={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 8, paddingHorizontal: 12 }}
                style={{ background: categoryId === c.id ? colors.blue600 : colors.paper100, cornerRadius: 999 }}
              >
                <CatIcon name={c.name} kMap={kMap} size={16} />
                <Text color={categoryId === c.id ? colors.paper0 : colors.ink900} fontWeight={categoryId === c.id ? 'semibold' : 'regular'}>{c.name}</Text>
              </Pressable>
            ))}
          </View>
        </View>
        <FormInput label="金額" placeholder="0" onTextChanged={(c) => setAmount(c.text.replace(/[^0-9]/g, ''))} />
        <FormInput label="日付" defaultValue={occurredOn} onTextChanged={(c) => setOccurredOn(c.text)} />
        <FormInput label="メモ" placeholder="任意" onTextChanged={(c) => setMemo(c.text)} />
        {message ? <Text color={message === '記録しました。' ? colors.green600 : colors.red600}>{message}</Text> : null}
        <ActionButton title={busy ? '保存中…' : type === 'expense' ? '支出を記録する' : '収入を記録する'} onPress={() => void submit()} disabled={busy} />
      </ScrollViewContent>
    </ScrollView>
  )
}
