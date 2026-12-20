export type Role = 'customer' | 'reseller' | 'staff' | 'admin' | 'owner';

export interface Category {
  id: number;
  name: string;
  slug?: string | null;
  image?: string | null;
  description?: string | null;
}

export interface Brand {
  id: number;
  name: string;
  slug?: string | null;
}

export interface NamedRef {
  name: string;
  slug?: string | null;
}

export interface Product {
  id: number;
  name: string;
  slug: string;
  description?: string | null;
  category_id?: number | null;
  brand_id?: number | null;
  price: number;
  old_price?: number | null;
  wholesale_price?: number | null;
  sku?: string | null;
  stock: number;
  images?: string[] | string | null;
  specs?: Record<string, string | number> | null;
  warranty?: string | null;
  featured?: boolean;
  is_hot?: boolean;
  is_new?: boolean;
  rating?: number | null;
  review_count?: number | null;
  created_at?: string;
  categories?: NamedRef | null;
  brands?: NamedRef | null;
}

export interface ProductListResponse {
  items: Product[];
  total: number;
  page: number;
  pages: number;
}

export interface CartItem {
  id: number;
  name: string;
  slug: string;
  price: number;
  image: string;
  qty: number;
}

export interface OrderItem {
  productId: number;
  name: string;
  price: number;
  qty: number;
}

export interface Order {
  id: number;
  order_number: string;
  user_id?: string | null;
  customer_name: string;
  phone: string;
  email?: string | null;
  items: OrderItem[] | null;
  subtotal: number;
  delivery_fee: number;
  discount: number;
  total: number;
  payment_method: string;
  payment_status: string;
  status: string;
  address?: string | null;
  state?: string | null;
  lga?: string | null;
  delivery_method?: string | null;
  coupon_code?: string | null;
  notes?: string | null;
  created_at: string;
}

export interface Profile {
  id: string;
  email: string;
  name?: string | null;
  phone?: string | null;
  role: Role;
  reseller_approved?: boolean;
  reseller_requested?: boolean;
  created_at?: string;
}

export interface Review {
  id: number;
  product_id: number;
  user_name: string;
  email?: string | null;
  rating: number;
  comment: string;
  verified: boolean;
  approved: boolean;
  created_at: string;
}

export interface Coupon {
  id: number;
  code: string;
  discount_type: string;
  discount_value: number;
  min_order?: number | null;
  expires_at?: string | null;
  active: boolean;
}

export interface HeroSlide {
  id?: number;
  headline: string;
  subtext?: string;
  image: string;
  button_text?: string;
  button_link?: string;
  sort_order?: number;
  active?: boolean;
}

export interface DeliveryZone {
  id: number;
  state: string;
  fee: number;
}

export interface QuoteRequest {
  id: number;
  type: string;
  name: string;
  business?: string | null;
  phone: string;
  email?: string | null;
  items_needed?: string | null;
  quantity?: string | null;
  message?: string | null;
  status: string;
  created_at: string;
}

export interface AdminStats {
  todayOrders: number;
  todayRevenue: number;
  totalRevenue: number;
  totalOrders: number;
  pendingOrders: number;
  totalProducts: number;
  lowStockCount: number;
  newQuotes: number;
  recentOrders: Order[];
  topProducts: { name: string; qty: number }[];
  lowStock: Product[];
}

export interface Address {
  label: string;
  address: string;
  state: string;
}

export function errorMessage(err: unknown, fallback = 'Something went wrong. Please try again.'): string {
  if (err instanceof Error && err.message) return err.message;
  if (typeof err === 'string' && err) return err;
  return fallback;
}
