"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ApiError, login } from "@/lib/api/client";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await login(email, password);
      router.push("/");
    } catch (err) {
      setError(
        err instanceof ApiError && err.status === 401
          ? "メールアドレスまたはパスワードが正しくありません。"
          : "ログインに失敗しました。時間をおいて再度お試しください。"
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="flex min-h-dvh w-full items-center justify-center bg-page px-6">
      <Card eyebrow="SIGN IN" title="ログイン" className="w-full max-w-sm">
        <form onSubmit={submit} className="mt-4 flex flex-col gap-4">
          <Input
            label="メールアドレス"
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          <Input
            label="パスワード"
            type="password"
            required
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          {error && <p className="text-sm text-danger">{error}</p>}
          <Button variant="primary" size="lg" type="submit" disabled={busy}>
            {busy ? "ログイン中…" : "ログイン"}
          </Button>
        </form>
      </Card>
    </main>
  );
}
