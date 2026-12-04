export type UserRole = "customer" | "admin";

export type PaymentStatus =
  | "Menunggu Pembayaran"
  | "Menunggu Verifikasi"
  | "Berhasil"
  | "Ditolak";

export type OrderStatus =
  | "Pesanan Dibuat"
  | "Menunggu Pembayaran"
  | "Verifikasi Pembayaran"
  | "Diproses"
  | "Siap Dikirim"
  | "Dalam Pengiriman"
  | "Selesai"
  | "Dibatalkan";

export type ShippingStatus =
  | "Menunggu diproses"
  | "Pesanan diproses"
  | "Siap dikirim"
  | "Dalam pengiriman"
  | "Pesanan diterima";

export interface Profile {
  id: string;
  full_name: string;
  email: string;
  phone: string;
  address: string;
  avatar_url: string;
  role: UserRole;
  created_at: string;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string;
  created_at?: string;
}

export interface Product {
  id: string;
  category_id: string;
  name: string;
  slug: string;
  description: string;
  price: number;
  image_url: string;
  stock: number;
  minimum_stock: number;
  is_active: boolean;
  is_featured: boolean;
  badge?: string;
  created_at: string;
  category?: Category;
  avg_rating?: number;
  review_count?: number;
}

export interface Cart {
  id: string;
  user_id: string;
  created_at: string;
}

export interface CartCustomization {
  sweetness?: string;
  toppings?: string[];
  notes?: string;
}

export interface CartItem {
  id: string;
  cart_id: string;
  product_id: string;
  quantity: number;
  customization?: CartCustomization | null;
  product?: Product;
}

export interface Order {
  id: string;
  order_number: string;
  user_id: string;
  recipient_name: string;
  phone: string;
  province: string;
  city: string;
  district: string;
  postal_code: string;
  shipping_address: string;
  shipping_cost: number;
  subtotal: number;
  total: number;
  payment_status: PaymentStatus;
  order_status: OrderStatus;
  shipping_status: ShippingStatus;
  stock_deducted: boolean;
  notes: string;
  created_at: string;
  order_items?: OrderItem[];
  payments?: Payment[];
  shipments?: Shipment[];
  profiles?: Pick<Profile, "id" | "full_name" | "email" | "phone">;
}

export interface OrderItem {
  id: string;
  order_id: string;
  product_id: string | null;
  product_name: string;
  price: number;
  quantity: number;
  subtotal: number;
  customization?: CartCustomization | null;
}

export interface Payment {
  id: string;
  order_id: string;
  payment_method: string;
  amount: number;
  qr_image_url: string;
  proof_image_url: string;
  payment_status: PaymentStatus;
  rejection_reason?: string;
  gateway_provider?: string;
  gateway_reference?: string;
  verified_by: string | null;
  verified_at: string | null;
  created_at: string;
  order?: Order;
}

export interface Review {
  id: string;
  user_id: string;
  product_id: string;
  order_id: string;
  rating: number;
  comment: string;
  image_url: string;
  is_visible: boolean;
  created_at: string;
  profile?: Pick<Profile, "id" | "full_name" | "avatar_url">;
  product?: Pick<Product, "id" | "name" | "slug" | "image_url">;
}

export interface StockMovement {
  id: string;
  product_id: string;
  admin_id: string | null;
  movement_type: "in" | "out" | "adjustment" | "sale" | "initial";
  quantity: number;
  description: string;
  created_at: string;
  product?: Pick<Product, "id" | "name" | "stock">;
  admin?: Pick<Profile, "id" | "full_name">;
}

export interface ShipmentHistoryEntry {
  status: ShippingStatus;
  timestamp: string;
  note?: string;
}

export interface Shipment {
  id: string;
  order_id: string;
  courier: string;
  tracking_number: string;
  shipping_status: ShippingStatus;
  status_history: ShipmentHistoryEntry[];
  shipped_at: string | null;
  received_at: string | null;
  updated_at?: string;
}

export interface AiConversation {
  id: string;
  user_id: string;
  title: string;
  created_at: string;
}

export interface AiMessage {
  id: string;
  conversation_id: string;
  role: "user" | "assistant" | "system";
  content: string;
  created_at: string;
}

export interface StoreSettings {
  id: string;
  store_name: string;
  whatsapp_number: string;
  qris_image_url: string;
  logo_url: string;
  shipping_cost: number;
  minimum_stock_default: number;
  promo_text: string;
  store_info: string;
  updated_at: string;
}
