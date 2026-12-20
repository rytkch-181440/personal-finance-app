import {
  iconFor,
  type StoredCats,
} from "@/components/categories/category-icon";
import type { LucideIcon } from "lucide-solid";
import type { Category, EntryType, MonthlyTotal } from "@/lib/api/types";

const WINDOW_MONTHS = 24;
const BONUS_CATEGORY_NAME = "賞与";
const FIXED_PARENT_NAME = "住居・光熱";

export type AnalysisParent = {
  id: string;
  name: string;
  children: { id: string; name: string }[];
};

export type MonthRow = {
  k: string;
  mi: number;
  short: string;
  label: string;
  cats: number[];
  childMap: Record<string, number>;
  inc: number;
  bonus: number;
  exp: number;
  partial: boolean;
};

export type AnalysisData = {
  months: MonthRow[];
  parents: AnalysisParent[];
};

function pad2(n: number) {
  return String(n).padStart(2, "0");
}

function monthKeyOf(year: number, monthIndex: number) {
  return `${year}-${pad2(monthIndex + 1)}`;
}

function currentMonthKey() {
  const d = new Date();
  return monthKeyOf(d.getFullYear(), d.getMonth());
}

/** 現在月から WINDOW_MONTHS ヶ月分の月キーを古い順に返す */
function monthWindow(): string[] {
  const now = new Date();
  const keys: string[] = [];
  for (let i = WINDOW_MONTHS - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    keys.push(monthKeyOf(d.getFullYear(), d.getMonth()));
  }
  return keys;
}

/**
 * 月次集計APIの結果とカテゴリ一覧から、分析用の月次データを構築する。
 * データがない月も0埋めで WINDOW_MONTHS 分返す。
 */
export function buildAnalysisData(
  totals: MonthlyTotal[],
  categories: Category[],
): AnalysisData {
  const sorted = (a: Category, b: Category) =>
    a.sort_order - b.sort_order || a.name.localeCompare(b.name, "ja");
  const parents: AnalysisParent[] = categories
    .filter((c) => c.type === "expense" && c.parent_id === null)
    .sort(sorted)
    .map((p) => ({
      id: p.id,
      name: p.name,
      children: categories
        .filter((c) => c.parent_id === p.id)
        .sort(sorted)
        .map((c) => ({ id: c.id, name: c.name })),
    }));
  const parentIndex = new Map(parents.map((p, i) => [p.id, i]));
  const catById = new Map(categories.map((c) => [c.id, c]));

  const currentKey = currentMonthKey();
  const rows = new Map<string, MonthRow>();
  monthWindow().forEach((k, mi) => {
    const [y, m] = k.split("-").map(Number);
    rows.set(k, {
      k,
      mi,
      short: `${m}月`,
      label: `${y}年${m}月`,
      cats: parents.map(() => 0),
      childMap: {},
      inc: 0,
      bonus: 0,
      exp: 0,
      partial: k === currentKey,
    });
  });

  for (const t of totals) {
    const ym = t.year_month.slice(0, 7);
    const row = rows.get(ym);
    const cat = catById.get(t.category_id);
    if (!row || !cat) continue;
    if (t.entry_type === "income") {
      row.inc += t.total_amount;
      if (cat.name === BONUS_CATEGORY_NAME) row.bonus += t.total_amount;
    } else {
      const pi = parentIndex.get(cat.parent_id ?? "");
      if (pi === undefined) continue;
      row.cats[pi] += t.total_amount;
      row.childMap[t.category_id] =
        (row.childMap[t.category_id] ?? 0) + t.total_amount;
    }
  }

  const months = [...rows.values()];
  for (const m of months) m.exp = m.cats.reduce((a, v) => a + v, 0);
  return { months, parents };
}

export type ViewModelParams = {
  unit: "month" | "year";
  month: string;
  year: string;
  filter: string;
  kMap: Record<string, string>;
  kStored: StoredCats | null;
  type?: EntryType;
  cat?: string;
  data: AnalysisData;
};

export function computeViewModel(p: ViewModelParams) {
  const { unit, month, year, filter, kMap, kStored, data } = p;
  const type = p.type ?? "expense";
  const cat = p.cat ?? "";
  const MONTHS = data.months;
  const N = MONTHS.length;
  const CATS = data.parents.map((x) => x.name);
  const yen = (n: number) => "¥" + Math.round(n).toLocaleString("ja-JP");
  const signed = (n: number) => (n < 0 ? "−" : "+") + yen(Math.abs(n));

  const isMonth = unit === "month";
  let idx = MONTHS.findIndex((m) => m.k === month);
  if (idx < 0) idx = N - 1;
  let from: number;
  let to: number;
  if (isMonth) {
    from = idx;
    to = idx;
  } else {
    from = MONTHS.findIndex((m) => m.k.startsWith(year + "-"));
    if (from < 0) from = 0;
    to = Math.min(N - 1, from + 11);
  }
  const cur = agg(MONTHS, from, to);
  const nMonths = to - from + 1;
  const periodLabel = isMonth
    ? MONTHS[idx].label
    : year +
      "年" +
      (to - from + 1 < 12 ? "（" + (to - from + 1) + "ヶ月分）" : "");
  const fi = CATS.indexOf(filter);
  const catMode = fi >= 0;

  /* トレンドチャート */
  const tf = isMonth ? Math.max(0, idx - 5) : from;
  const rows = MONTHS.slice(tf, to + 1);
  const vals = rows.map((m) => (catMode ? m.cats[fi] : Math.max(m.inc, m.exp)));
  const maxV = Math.max(...vals, 1) || 1;
  const H = 160;
  const bars = rows.map((m) => ({
    label: m.short,
    weight: isMonth && m.mi === idx ? 700 : 500,
    incW: catMode ? 0 : 16,
    incH: catMode ? 0 : Math.round((m.inc / maxV) * H * 10) / 10,
    expH: Math.round(((catMode ? m.cats[fi] : m.exp) / maxV) * H * 10) / 10,
  }));
  const chartAria =
    (catMode ? filter + "の月別支出。" : "収入と支出の月別推移。") +
    rows
      .map(
        (m) =>
          m.short +
          (catMode
            ? " " + yen(m.cats[fi])
            : " 収入" + yen(m.inc) + " 支出" + yen(m.exp)),
      )
      .join("、") +
    "。";
  let chartNote = rows.some((m) => m.partial)
    ? "最新月は集計途中のデータです。"
    : "";
  if (catMode) {
    const avgC = rows.reduce((a, m) => a + m.cats[fi], 0) / rows.length;
    chartNote =
      (chartNote ? chartNote + " " : "") +
      "表示期間の月平均は" +
      yen(avgC) +
      "です。";
  }

  /* 内訳円グラフ */
  const PAL = [
    "var(--blue-600)",
    "var(--coral-500)",
    "var(--teal-600)",
    "var(--amber-500)",
    "var(--ink-300)",
  ];
  let parts: { label: string; v: number }[];
  let pieBase = cur.exp;
  let pieTitle = "支出の内訳";
  let pieCenterLabel = "支出合計";
  let pieCenterValue = yen(cur.exp);
  if (!catMode) {
    const order = CATS.map((c, ci) => ({ label: c, v: cur.cats[ci] })).sort(
      (a, b) => b.v - a.v,
    );
    const top = order.slice(0, 4);
    const rest = order.slice(4).reduce((a, x) => a + x.v, 0);
    parts = top.concat([
      { label: "その他 " + (order.length - 4) + "カテゴリ", v: rest },
    ]);
  } else {
    const total = cur.cats[fi];
    pieBase = total;
    pieTitle = filter + "の小分類";
    pieCenterLabel = filter;
    pieCenterValue = yen(total);
    const children = data.parents[fi]?.children ?? [];
    parts = children.map((c) => ({
      label: c.name,
      v: MONTHS.slice(from, to + 1).reduce(
        (a, m) => a + (m.childMap[c.id] ?? 0),
        0,
      ),
    }));
  }
  let g = 0;
  const stops: string[] = [];
  parts.forEach((p, i) => {
    const w = pieBase ? (p.v / pieBase) * 100 : 0;
    stops.push(
      PAL[i % PAL.length] +
        " " +
        g.toFixed(2) +
        "% " +
        (g + w).toFixed(2) +
        "%",
    );
    g += w;
  });
  const pieGradient = parts.length
    ? "conic-gradient(" + stops.join(", ") + ")"
    : "var(--surface-sunken)";
  const slices = parts.map((p, i) => ({
    label: p.label,
    color: PAL[i % PAL.length],
    amount: yen(p.v),
    pct: (pieBase ? (p.v / pieBase) * 100 : 0).toFixed(1) + "%",
  }));

  /* AIインサイト */
  const fixedIdx = CATS.indexOf(FIXED_PARENT_NAME);
  const VAR = CATS.map((_, i) => i).filter((i) => i !== fixedIdx);
  const argmax = (arr: number[], idxs: number[]) =>
    idxs.reduce<number | null>(
      (b, i) => (b === null || arr[i] > arr[b] ? i : b),
      null,
    );
  const paras: string[] = [];
  if (isMonth) {
    const m = MONTHS[idx];
    const others = MONTHS.filter((x) => !x.partial && x.mi !== idx);
    const denom = others.length || 1;
    const avg = (ci: number) =>
      others.reduce((a, x) => a + x.cats[ci], 0) / denom;
    const avgShare = (ci: number) =>
      (others.reduce((a, x) => a + x.cats[ci] / (x.exp || 1), 0) / denom) * 100;
    if (catMode) {
      if (!m.partial) {
        const a = avg(fi);
        const r = a ? ((m.cats[fi] - a) / a) * 100 : 0;
        paras.push(
          filter +
            "の支出は" +
            yen(m.cats[fi]) +
            "で、他の月の平均（" +
            yen(a) +
            "）より" +
            Math.abs(Math.round(r)) +
            "%" +
            (r >= 0 ? "多い" : "少ない") +
            "です。",
        );
      } else {
        const sh = (m.cats[fi] / (m.exp || 1)) * 100;
        paras.push(
          filter +
            "は支出の" +
            sh.toFixed(1) +
            "%を占めています（他の月の平均は" +
            avgShare(fi).toFixed(1) +
            "%）。",
        );
      }
    }
    if (!m.partial) {
      let best: { ci: number; d: number; r: number } | null = null;
      let low: { ci: number; d: number; r: number } | null = null;
      VAR.forEach((ci) => {
        const d = m.cats[ci] - avg(ci);
        const r = avg(ci) ? d / avg(ci) : 0;
        if (!best || d > best.d) best = { ci, d, r };
        if (!low || d < low.d) low = { ci, d, r };
      });
      const b = best!;
      const l = low!;
      if (b.d >= 3000 && b.r >= 0.15) {
        let t =
          m.short +
          "は" +
          CATS[b.ci] +
          "の支出が他の月に比べて多く、平均より" +
          yen(b.d) +
          "（" +
          Math.round(b.r * 100) +
          "%）上回っています。";
        if (l.r <= -0.2 && l.d <= -2000 && l.ci !== b.ci)
          t +=
            "一方で、" +
            CATS[l.ci] +
            "は平均より" +
            yen(-l.d) +
            "少なく抑えられています。";
        paras.push(t);
      } else {
        paras.push(
          m.short +
            "は、どのカテゴリも他の月と同じくらいの支出で、落ち着いた月でした。",
        );
      }
    } else {
      let best: { ci: number; d: number } | null = null;
      VAR.forEach((ci) => {
        const d = (m.cats[ci] / (m.exp || 1)) * 100 - avgShare(ci);
        if (!best || d > best.d) best = { ci, d };
      });
      const b = best!;
      if (b.d >= 2) {
        paras.push(
          m.short +
            "は集計途中ですが、" +
            CATS[b.ci] +
            "が支出の" +
            ((m.cats[b.ci] / (m.exp || 1)) * 100).toFixed(1) +
            "%を占め、他の月の平均" +
            avgShare(b.ci).toFixed(1) +
            "%より高めです。",
        );
      } else {
        paras.push(
          m.short +
            "は集計途中で、カテゴリごとのバランスは他の月とほぼ同じ傾向です。",
        );
      }
    }
    const topAll = argmax(
      m.cats,
      CATS.map((c, i) => i),
    ) as number;
    const pc = Math.round((m.cats[topAll] / (m.exp || 1)) * 100);
    paras.push(
      topAll === fixedIdx
        ? CATS[topAll] +
            "が支出の" +
            pc +
            "%を占めていますが、固定費なのでいつもどおりです。"
        : CATS[topAll] + "が支出の" + pc + "%を占める月でした。",
    );
    if (m.bonus > 0) {
      const vt = argmax(m.cats, VAR) as number;
      paras.push(
        m.short +
          "は賞与（" +
          yen(m.bonus) +
          "）が入りました。" +
          CATS[vt] +
          "の支出が大きめですが、自分へのご褒美として奮発したのなら、いい使い方だと思います！",
      );
    }
    const prev = MONTHS[idx - 1];
    if (prev && !prev.partial) {
      const r1 = ((m.inc - m.exp) / (m.inc || 1)) * 100;
      const r0 = ((prev.inc - prev.exp) / (prev.inc || 1)) * 100;
      paras.push(
        (m.partial ? "集計途中の" : "") +
          "貯蓄率は" +
          r1.toFixed(1) +
          "%で、前月（" +
          r0.toFixed(1) +
          "%）より" +
          (r1 >= r0 ? "高く" : "低く") +
          "なっています。",
      );
    }
  } else {
    const rowsY = MONTHS.slice(from, to + 1);
    if (catMode) {
      const tot = cur.cats[fi];
      let t =
        filter +
        "は" +
        year +
        "年で" +
        yen(tot) +
        "（支出の" +
        Math.round((tot / (cur.exp || 1)) * 100) +
        "%）、月平均は" +
        yen(tot / nMonths) +
        "です。";
      if (from >= 12) {
        const pr = agg(MONTHS, from - 12, to - 12);
        const r = pr.cats[fi] ? ((tot - pr.cats[fi]) / pr.cats[fi]) * 100 : 0;
        t +=
          "前年の同じ期間より" +
          Math.abs(Math.round(r)) +
          "%" +
          (r >= 0 ? "増えています。" : "減っています。");
      }
      paras.push(t);
    }
    if (from >= 12) {
      const pr = agg(MONTHS, from - 12, to - 12);
      let up: { ci: number; d: number } | null = null;
      let dn: { ci: number; d: number } | null = null;
      VAR.forEach((ci) => {
        const d = cur.cats[ci] - pr.cats[ci];
        if (!up || d > up.d) up = { ci, d };
        if (!dn || d < dn.d) dn = { ci, d };
      });
      const u = up!;
      const dnn = dn!;
      const tr = (cur.exp / (pr.exp || 1) - 1) * 100;
      paras.push(
        "支出全体は前年の同じ期間より" +
          Math.abs(Math.round(tr)) +
          "%" +
          (tr >= 0 ? "増えました" : "減りました") +
          "。" +
          CATS[u.ci] +
          "が" +
          yen(u.d) +
          "増え、" +
          CATS[dnn.ci] +
          "が" +
          yen(-dnn.d) +
          "減っています。",
      );
    }
    const done = rowsY.filter((m) => !m.partial);
    const mx = done.reduce((b, m) => (!b || m.exp > b.exp ? m : b), done[0]);
    if (mx) {
      const mxTop = argmax(mx.cats, VAR) as number;
      paras.push(
        "支出が最も多かったのは" +
          mx.short +
          "（" +
          yen(mx.exp) +
          "）で、" +
          CATS[mxTop] +
          "が目立ちました。" +
          (mx.bonus > 0
            ? "賞与が入った月なので、ご褒美の支出と考えれば納得です。"
            : ""),
      );
    }
    const bm = rowsY.filter((m) => m.bonus > 0);
    if (bm.length) {
      paras.push(
        "賞与は" +
          bm.map((m) => m.short).join("・") +
          "に入り、合計" +
          yen(bm.reduce((a, m) => a + m.bonus, 0)) +
          "でした。",
      );
    }
    const bs = done.reduce(
      (b, m) =>
        !b || (m.inc - m.exp) / (m.inc || 1) > (b.inc - b.exp) / (b.inc || 1)
          ? m
          : b,
      done[0],
    );
    if (bs) {
      paras.push(
        "貯蓄率が最も高かったのは" +
          bs.short +
          "（" +
          (((bs.inc - bs.exp) / (bs.inc || 1)) * 100).toFixed(1) +
          "%）。期間の貯蓄率は" +
          (((cur.inc - cur.exp) / (cur.inc || 1)) * 100).toFixed(1) +
          "%です。",
      );
    }
  }
  const insights = paras.slice(0, 4);

  /* コントロール */
  const monthOptions = MONTHS.map((m) => ({
    label: m.label + (m.partial ? "（集計途中）" : ""),
    value: m.k,
  }));
  const years = [...new Set(MONTHS.map((m) => m.k.slice(0, 4)))];
  const yearOptions = years.map((y) => ({ label: y + "年", value: y }));

  /* 先月との差（大分類ごとの支出増減 上位3件） */
  const showDiff = isMonth && idx > 0;
  const diffs = showDiff
    ? CATS.map((c, ci) => ({
        label: c,
        d: MONTHS[idx].cats[ci] - MONTHS[idx - 1].cats[ci],
      }))
        .filter((x) => x.d !== 0)
        .sort((a, b) => Math.abs(b.d) - Math.abs(a.d))
        .slice(0, 3)
        .map((x) => ({
          label: x.label,
          amount: signed(x.d),
          tone: (x.d < 0 ? "success" : "warning") as "success" | "warning",
        }))
    : [];

  const expenseCats = CATS;
  const incomeCats = ["給与", "副収入", "お小遣い", "その他"];
  const qlist = kStored
    ? kStored[type].map((p) => p.name)
    : type === "expense"
      ? expenseCats
      : incomeCats;

  return {
    isMonth,
    cur,
    periodLabel,
    nMonths,
    fi,
    catMode,
    monthOptions,
    yearOptions,
    bars,
    chartAria,
    chartNote,
    expLegend: catMode ? filter : "支出",
    showIncLegend: !catMode,
    chartTitle: catMode
      ? filter + "の月別支出"
      : isMonth
        ? "6か月の収入と支出"
        : "月別の収入と支出",
    pieTitle,
    pieGradient,
    pieCenterLabel,
    pieCenterValue,
    slices,
    insights,
    incLabel: periodLabel + "の収入",
    expLabel: periodLabel + "の支出",
    netLabel:
      "収支 · 貯蓄率 " +
      (((cur.inc - cur.exp) / (cur.inc || 1)) * 100).toFixed(1) +
      "%",
    incTotal: yen(cur.inc),
    expTotal: yen(cur.exp),
    netTotal: signed(cur.inc - cur.exp),
    filterTags: [
      { label: "全体", selected: !catMode, icon: null as LucideIcon | null },
      ...CATS.map((c) => ({
        label: c,
        selected: filter === c,
        icon: iconFor(c, kMap),
      })),
    ],
    showDiff,
    diffs,
    quickTabs: [
      { label: "支出", value: "expense" },
      { label: "収入", value: "income" },
    ],
    quickCats: qlist.map((c) => ({
      label: c,
      selected:
        cat === c ||
        (cat === "" && c === (type === "expense" ? "食費" : "給与")),
      Icon: iconFor(c, kMap),
    })),
    saveLabel: type === "expense" ? "支出を記録する" : "収入を記録する",
  };
}

function agg(months: MonthRow[], from: number, to: number) {
  const r = {
    cats: months[0]?.cats.map(() => 0) ?? [],
    inc: 0,
    exp: 0,
    bonus: 0,
    n: 0,
  };
  for (let i = from; i <= to; i++) {
    const m = months[i];
    if (!m) continue;
    m.cats.forEach((v, ci) => {
      r.cats[ci] += v;
    });
    r.inc += m.inc;
    r.exp += m.exp;
    r.bonus += m.bonus;
    r.n++;
  }
  return r;
}

export type ViewModel = ReturnType<typeof computeViewModel>;
