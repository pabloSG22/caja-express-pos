export interface Category {
  id: number;
  name: string;
  color: string;
  sort_order: number;
  created_at: string;
  product_count: number;
}

export interface Product {
  id: number;
  category_id: number;
  category_name: string;
  category_color: string;
  name: string;
  barcode: string | null;
  cost_price: number;
  sale_price: number;
  profit: number;
  active: number;
  created_at: string;
  updated_at: string;
}

export type ScanResponse =
  | { matchType: 'product'; product: Product }
  | { matchType: 'not_found'; code: string };

export interface CartItem {
  key: string;
  product_id: number | null;
  name: string;
  category_name: string;
  scanned_code?: string | null;
  quantity: number;
  unit_cost: number;
  unit_price: number;
}

export interface SaleItem {
  id: number;
  sale_id: number;
  product_id: number | null;
  product_name: string;
  category_name: string;
  scanned_code: string | null;
  quantity: number;
  unit_cost: number;
  unit_price: number;
  subtotal: number;
  cost_total: number;
  profit_total: number;
}

export interface Sale {
  id: number;
  sale_date: string;
  created_at: string;
  total_amount: number;
  raw_total: number;
  rounding_adjustment: number;
  total_cost: number;
  total_profit: number;
  amount_paid: number;
  change_given: number;
  payment_method: string;
  notes: string;
  voided: number;
  voided_at: string | null;
  items: SaleItem[];
}

export interface ProductReportRow {
  product_id: number;
  product_name: string;
  category_name: string;
  units_sold: number;
  revenue: number;
  cost_total: number;
  profit: number;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  total_pages: number;
}

export interface ReportData {
  period: { from: string; to: string };
  kpis: {
    sales_count: number;
    units_sold: number;
    total_revenue: number;
    total_rounding: number;
    total_cost: number;
    total_profit: number;
    profit_margin_pct: number;
    by_payment_method: { method: string; count: number; total: number }[];
  };
  by_product: ProductReportRow[];
  sales: Sale[];
  sales_pagination?: PaginationMeta;
}

export interface DashboardDailyPoint {
  date: string;
  label: string;
  revenue: number;
  cost: number;
  profit: number;
  sales_count: number;
}

export interface DashboardOverview {
  business_name: string;
  today: {
    sales_count: number;
    units_sold: number;
    total_revenue: number;
    cash_in_box: number;
    total_cost: number;
    total_profit: number;
  };
  month: {
    sales_count: number;
    total_revenue: number;
    total_cost: number;
    total_profit: number;
  };
  catalog: {
    total_categories: number;
    total_products: number;
    zero_price_count: number;
  };
  daily_series: DashboardDailyPoint[];
}

export interface PublicSettings {
  business_name: string;
  has_pin: boolean;
  default_pin_active: boolean;
  is_owner?: boolean;
  backups_count: number;
  last_backup: string | null;
}
