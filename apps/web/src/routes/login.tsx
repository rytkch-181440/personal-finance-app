import { useNavigate } from "@solidjs/router";
import { createSignal } from "solid-js";
import { SectionCard } from "@/components/ui/SectionCard";
import { ActionButton } from "@/components/ui/ActionButton";
import { FormInput } from "@/components/ui/FormInput";
import { ApiError, login } from "@/lib/api/client";

export default function LoginPage() {
  const navigate = useNavigate();
  const [email, setEmail] = createSignal("");
  const [password, setPassword] = createSignal("");
  const [error, setError] = createSignal<string | null>(null);
  const [busy, setBusy] = createSignal(false);

  const submit = async (e: SubmitEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await login(email(), password());
      navigate("/", { replace: true });
    } catch (err) {
      setError(
        err instanceof ApiError && err.status === 401
          ? "メールアドレスまたはパスワードが正しくありません。"
          : "ログインに失敗しました。時間をおいて再度お試しください。",
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <main class="flex min-h-dvh w-full items-center justify-center bg-page px-6">
      <SectionCard eyebrow="SIGN IN" title="ログイン" class="w-full max-w-sm">
        <form onSubmit={submit} class="mt-4 flex flex-col gap-4">
          <FormInput
            label="メールアドレス"
            type="email"
            required
            autocomplete="email"
            value={email()}
            onInput={(e) => setEmail(e.currentTarget.value)}
          />
          <FormInput
            label="パスワード"
            type="password"
            required
            autocomplete="current-password"
            value={password()}
            onInput={(e) => setPassword(e.currentTarget.value)}
          />
          {error() && <p class="text-sm text-danger">{error()}</p>}
          <ActionButton
            variant="primary"
            size="lg"
            type="submit"
            disabled={busy()}
          >
            {busy() ? "ログイン中…" : "ログイン"}
          </ActionButton>
        </form>
      </SectionCard>
    </main>
  );
}
