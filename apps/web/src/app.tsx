import { Router } from "@solidjs/router";
import { FileRoutes } from "@solidjs/start/router";
import { MetaProvider, Meta, Title } from "@solidjs/meta";
import { Suspense } from "solid-js";
import { AppShell } from "@/components/shell/app-shell";
import "./app.css";

export default function App() {
  return (
    <Router
      root={(props) => (
        <MetaProvider>
          <Title>Umaney | 家計簿</Title>
          <Meta
            name="description"
            content="収入と支出をすっきり見える化する家計簿アプリ"
          />
          <AppShell>
            <Suspense>{props.children}</Suspense>
          </AppShell>
        </MetaProvider>
      )}
    >
      <FileRoutes />
    </Router>
  );
}
