import type {
  Category,
  DashboardOverview,
  Product,
  PublicSettings,
  ReportData,
  Sale,
  ScanResponse,
} from './types';

async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    credentials: 'same-origin',
    headers: {
      'Content-Type': 'application/json',
      ...(options?.headers || {}),
    },
    ...options,
  });

  const text = await res.text();
  const data = text ? JSON.parse(text) : {};
  if (!res.ok) {
    const err = new Error(data.error || `Error HTTP ${res.status}`) as Error & { status?: number };
    err.status = res.status;
    throw err;
  }
  return data as T;
}

export const api = {
  getPublicSettings: () => request<PublicSettings>('/api/settings/public'),
  saveBusinessName: (business_name: string) =>
    request<{ ok: boolean; business_name: string }>('/api/settings/business', {
      method: 'POST',
      body: JSON.stringify({ business_name }),
    }),
  verifyPin: (pin: string) =>
    request<{ ok: boolean }>('/api/auth/verify-pin', {
      method: 'POST',
      body: JSON.stringify({ pin }),
    }),
  logoutOwner: () =>
    request<{ ok: boolean }>('/api/auth/logout', {
      method: 'POST',
    }),
  changePin: (current_pin: string, new_pin: string) =>
    request<{ ok: boolean }>('/api/settings/pin', {
      method: 'POST',
      body: JSON.stringify({ current_pin, new_pin }),
    }),

  getCategories: () => request<Category[]>('/api/categories'),
  createCategory: (body: { name: string; color?: string }) =>
    request<Category>('/api/categories', { method: 'POST', body: JSON.stringify(body) }),
  updateCategory: (id: number, body: { name?: string; color?: string }) =>
    request<Category>(`/api/categories/${id}`, { method: 'PUT', body: JSON.stringify(body) }),
  deleteCategory: (id: number) =>
    request<{ ok: boolean }>(`/api/categories/${id}`, { method: 'DELETE' }),

  getProducts: (params?: { category_id?: number | null; search?: string }) => {
    const qs = new URLSearchParams();
    if (params?.category_id) qs.set('category_id', String(params.category_id));
    if (params?.search) qs.set('search', params.search);
    const q = qs.toString();
    return request<Product[]>(`/api/products${q ? `?${q}` : ''}`);
  },
  createProduct: (body: {
    category_id: number;
    name: string;
    barcode?: string | null;
    cost_price?: number;
    sale_price: number;
  }) => request<Product>('/api/products', { method: 'POST', body: JSON.stringify(body) }),
  updateProduct: (id: number, body: Partial<Product>) =>
    request<Product>(`/api/products/${id}`, { method: 'PUT', body: JSON.stringify(body) }),
  deleteProduct: (id: number) =>
    request<{ ok: boolean }>(`/api/products/${id}`, { method: 'DELETE' }),
  roundPrices: (body: { category_id?: number | null; step: 50 | 100 | 500 | 1000 }) =>
    request<{ ok: boolean; updated_count: number; step: number }>('/api/products/round-prices', {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  scanCode: (code: string) => request<ScanResponse>(`/api/scan?code=${encodeURIComponent(code)}`),

  createSale: (body: {
    items: {
      product_id: number | null;
      product_name: string;
      scanned_code?: string | null;
      quantity: number;
      unit_cost: number;
      unit_price: number;
    }[];
    amount_paid: number;
    payment_method: string;
    rounding_step: 0 | 50 | 100;
    notes?: string;
  }) => request<Sale>('/api/sales', { method: 'POST', body: JSON.stringify(body) }),

  voidSale: (saleId: number) =>
    request<{ ok: boolean; sale: Sale }>(`/api/sales/${saleId}/void`, { method: 'POST' }),

  getDashboardOverview: () => request<DashboardOverview>('/api/dashboard/overview'),
  getReport: (from: string, to: string, salesPage?: number, salesLimit?: number) => {
    const qs = new URLSearchParams({ from, to });
    if (salesPage !== undefined) qs.set('sales_page', String(salesPage));
    if (salesLimit !== undefined) qs.set('sales_limit', String(salesLimit));
    return request<ReportData>(`/api/reports/summary?${qs.toString()}`);
  },
};
