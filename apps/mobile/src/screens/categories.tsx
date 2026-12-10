import { ScrollView, ScrollViewContent, Text, View } from 'nitro-ui-renderer'
import { useState } from 'react'
import { createCategory, deleteCategory } from '../lib/api/categories'
import type { EntryType } from '../lib/api/types'
import { ActionButton } from '../components/ui/ActionButton'
import { FormInput } from '../components/ui/FormInput'
import { Pressable } from '../components/ui/Pressable'
import { SectionCard } from '../components/ui/SectionCard'
import { SelectableTag } from '../components/ui/SelectableTag'
import { CatIcon } from '../components/categories/CatIcon'
import { useCategories } from '../components/categories/use-categories'
import { colors } from '../theme'

export function CategoriesPage() {
  const { tree, kMap, error, refresh } = useCategories()
  const [type, setType] = useState<EntryType>('expense')
  const [name, setName] = useState('')
  const [parentId, setParentId] = useState<string>('')
  const [message, setMessage] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const parents = tree?.[type] ?? []

  const add = async () => {
    if (!name.trim()) {
      setMessage('カテゴリ名を入力してください。')
      return
    }
    setBusy(true)
    setMessage(null)
    try {
      await createCategory({
        type,
        parent_id: parentId || null,
        name: name.trim(),
        sort_order: 0,
      })
      setName('')
      setParentId('')
      setMessage('追加しました。')
      await refresh()
    } catch (e) {
      setMessage(e instanceof Error ? e.message : '追加に失敗しました。')
    } finally {
      setBusy(false)
    }
  }

  const remove = async (id: string) => {
    try {
      await deleteCategory(id)
      await refresh()
    } catch (e) {
      setMessage(e instanceof Error ? e.message : '削除に失敗しました。')
    }
  }

  return (
    <ScrollView layout={{ flex: 1 }} style={{ background: colors.paper50 }}>
      <ScrollViewContent layout={{ padding: 16, gap: 16 }}>
        <Text fontSize={24} fontWeight="bold">カテゴリ設定</Text>
        {error ? <Text color={colors.red600}>{error}</Text> : null}
        <View layout={{ flexDirection: 'row', gap: 8 }}>
          <SelectableTag label="支出" selected={type === 'expense'} onPress={() => setType('expense')} />
          <SelectableTag label="収入" selected={type === 'income'} onPress={() => setType('income')} />
        </View>
        <SectionCard layout={{ gap: 10 }}>
          <Text fontWeight="semibold">カテゴリを追加</Text>
          <ParentPicker parents={parents} value={parentId} onChange={setParentId} />
          <FormInput label="カテゴリ名" placeholder="例: カフェ" onTextChanged={(c) => setName(c.text)} />
          {message ? <Text color={colors.red600}>{message}</Text> : null}
          <ActionButton title={busy ? '追加中…' : '追加'} onPress={() => void add()} disabled={busy} />
        </SectionCard>
        {parents.map((p) => (
          <SectionCard key={p.id ?? p.name} layout={{ gap: 8 }}>
            <View layout={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <CatIcon name={p.name} kMap={kMap} size={20} />
              <Text fontWeight="bold" layout={{ flex: 1 }}>{p.name}</Text>
              {p.id ? (
                <Pressable onPress={() => void remove(p.id!)} layout={{ padding: 6 }}>
                  <Text color={colors.red600} fontSize={12}>削除</Text>
                </Pressable>
              ) : null}
            </View>
            {(p.children ?? []).map((c) => (
              <View key={c.id ?? c.name} layout={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingLeft: 20 }}>
                <CatIcon name={c.name} kMap={kMap} size={16} />
                <Text layout={{ flex: 1 }}>{c.name}</Text>
                {c.id ? (
                  <Pressable onPress={() => void remove(c.id!)} layout={{ padding: 6 }}>
                    <Text color={colors.red600} fontSize={12}>削除</Text>
                  </Pressable>
                ) : null}
              </View>
            ))}
          </SectionCard>
        ))}
      </ScrollViewContent>
    </ScrollView>
  )
}

function ParentPicker({
  parents,
  value,
  onChange,
}: {
  parents: { id?: string; name: string }[]
  value: string
  onChange: (id: string) => void
}) {
  return (
    <View layout={{ gap: 6 }}>
      <Text fontWeight="semibold">追加先の大分類</Text>
      <View layout={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        <SelectableTag label="大分類" selected={value === ''} onPress={() => onChange('')} />
        {parents.map((p) => (
          <SelectableTag key={p.id ?? p.name} label={p.name} selected={value === p.id} onPress={() => onChange(p.id ?? '')} />
        ))}
      </View>
    </View>
  )
}
