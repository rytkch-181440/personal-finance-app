export type EntryType = "expense" | "income";

export type Category = {
  id: string;
  user_id: string;
  type: EntryType;
  parent_id: string | null;
  name: string;
  icon: string | null;
  sort_order: number;
  created_at: string;
  updated_at: string;
};

export type Transaction = {
  id: string;
  user_id: string;
  category_id: string;
  occurred_on: string;
  entry_type: EntryType;
  amount: number;
  memo: string | null;
  source: "manual" | "csv";
  created_at: string;
  updated_at: string;
};

export type MonthlyTotal = {
  user_id: string;
  year_month: string;
  category_id: string;
  entry_type: EntryType;
  total_amount: number;
  transaction_count: number;
  updated_at: string;
};
