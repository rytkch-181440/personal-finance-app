import { ScrollView, ScrollViewContent, Text, View } from 'nitro-ui-renderer'
import { useState } from 'react'
import { login } from '../lib/api/client'
import { ActionButton } from '../components/ui/ActionButton'
import { FormInput } from '../components/ui/FormInput'
import { colors } from '../theme'

export function LoginPage({ onSuccess }: { onSuccess: () => void }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const submit = async () => {
    setBusy(true)
    setError(null)
    try {
      await login(email.trim(), password)
      onSuccess()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'ログインに失敗しました。')
    } finally {
      setBusy(false)
    }
  }

  return (
    <ScrollView layout={{ flex: 1 }} style={{ background: colors.paper50 }}>
      <ScrollViewContent layout={{ padding: 24, gap: 16, justifyContent: 'center' }}>
        <Text fontSize={24} fontWeight="bold">うまねー</Text>
        <Text color={colors.ink500}>家計簿にログイン</Text>
        <FormInput label="メールアドレス" placeholder="email@example.com" onTextChanged={(c) => setEmail(c.text)} />
        <FormInput label="パスワード" placeholder="パスワード" onTextChanged={(c) => setPassword(c.text)} />
        {error ? <Text color={colors.red600}>{error}</Text> : null}
        <ActionButton title={busy ? 'ログイン中…' : 'ログイン'} onPress={() => void submit()} disabled={busy} />
      </ScrollViewContent>
    </ScrollView>
  )
}
