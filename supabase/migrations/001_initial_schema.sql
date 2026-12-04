-- ==============================================================================
-- SILKY & SIP - Full-Stack E-Commerce Database Schema & RLS Migration
-- PostgreSQL / Supabase Migration
-- ==============================================================================

-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ==============================================================================
-- 1. TABLES
-- ==============================================================================

-- 1.1 Profiles
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL DEFAULT '',
  email TEXT NOT NULL DEFAULT '',
  phone TEXT DEFAULT '',
  address TEXT DEFAULT '',
  avatar_url TEXT DEFAULT '',
  role TEXT NOT NULL DEFAULT 'customer' CHECK (role IN ('customer', 'admin')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 1.2 Categories
CREATE TABLE IF NOT EXISTS public.categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  description TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 1.3 Products
CREATE TABLE IF NOT EXISTS public.products (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  category_id UUID NOT NULL REFERENCES public.categories(id) ON DELETE RESTRICT,
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  description TEXT NOT NULL DEFAULT '',
  price INTEGER NOT NULL CHECK (price >= 0),
  image_url TEXT NOT NULL DEFAULT '',
  stock INTEGER NOT NULL DEFAULT 0 CHECK (stock >= 0),
  minimum_stock INTEGER NOT NULL DEFAULT 5 CHECK (minimum_stock >= 0),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  is_featured BOOLEAN NOT NULL DEFAULT FALSE,
  badge TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_products_category ON public.products(category_id);
CREATE INDEX IF NOT EXISTS idx_products_active_featured ON public.products(is_active, is_featured);

-- 1.4 Carts
CREATE TABLE IF NOT EXISTS public.carts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE REFERENCES public.profiles(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 1.5 Cart Items
CREATE TABLE IF NOT EXISTS public.cart_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  cart_id UUID NOT NULL REFERENCES public.carts(id) ON DELETE CASCADE,
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  quantity INTEGER NOT NULL CHECK (quantity > 0),
  customization JSONB DEFAULT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(cart_id, product_id)
);

CREATE INDEX IF NOT EXISTS idx_cart_items_cart ON public.cart_items(cart_id);

-- 1.6 Orders
CREATE TABLE IF NOT EXISTS public.orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_number TEXT NOT NULL UNIQUE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  recipient_name TEXT NOT NULL,
  phone TEXT NOT NULL,
  province TEXT NOT NULL DEFAULT '',
  city TEXT NOT NULL DEFAULT '',
  district TEXT NOT NULL DEFAULT '',
  postal_code TEXT NOT NULL DEFAULT '',
  shipping_address TEXT NOT NULL,
  shipping_cost INTEGER NOT NULL DEFAULT 0 CHECK (shipping_cost >= 0),
  subtotal INTEGER NOT NULL CHECK (subtotal >= 0),
  total INTEGER NOT NULL CHECK (total >= 0),
  payment_status TEXT NOT NULL DEFAULT 'Menunggu Pembayaran'
    CHECK (payment_status IN ('Menunggu Pembayaran', 'Menunggu Verifikasi', 'Berhasil', 'Ditolak')),
  order_status TEXT NOT NULL DEFAULT 'Menunggu Pembayaran'
    CHECK (order_status IN (
      'Pesanan Dibuat',
      'Menunggu Pembayaran',
      'Verifikasi Pembayaran',
      'Diproses',
      'Siap Dikirim',
      'Dalam Pengiriman',
      'Selesai',
      'Dibatalkan'
    )),
  shipping_status TEXT NOT NULL DEFAULT 'Menunggu diproses'
    CHECK (shipping_status IN (
      'Menunggu diproses',
      'Pesanan diproses',
      'Siap dikirim',
      'Dalam pengiriman',
      'Pesanan diterima'
    )),
  stock_deducted BOOLEAN NOT NULL DEFAULT FALSE,
  notes TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_orders_user ON public.orders(user_id);
CREATE INDEX IF NOT EXISTS idx_orders_created_at ON public.orders(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_orders_status ON public.orders(order_status, payment_status);

-- 1.7 Order Items
CREATE TABLE IF NOT EXISTS public.order_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  product_id UUID REFERENCES public.products(id) ON DELETE SET NULL,
  product_name TEXT NOT NULL,
  price INTEGER NOT NULL CHECK (price >= 0),
  quantity INTEGER NOT NULL CHECK (quantity > 0),
  subtotal INTEGER NOT NULL CHECK (subtotal >= 0),
  customization JSONB DEFAULT NULL
);

CREATE INDEX IF NOT EXISTS idx_order_items_order ON public.order_items(order_id);
CREATE INDEX IF NOT EXISTS idx_order_items_product ON public.order_items(product_id);

-- 1.8 Payments
CREATE TABLE IF NOT EXISTS public.payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL UNIQUE REFERENCES public.orders(id) ON DELETE CASCADE,
  payment_method TEXT NOT NULL DEFAULT 'QRIS',
  amount INTEGER NOT NULL CHECK (amount >= 0),
  qr_image_url TEXT DEFAULT '',
  proof_image_url TEXT DEFAULT '',
  payment_status TEXT NOT NULL DEFAULT 'Menunggu Pembayaran'
    CHECK (payment_status IN ('Menunggu Pembayaran', 'Menunggu Verifikasi', 'Berhasil', 'Ditolak')),
  rejection_reason TEXT DEFAULT '',
  gateway_provider TEXT DEFAULT 'manual_qris',
  gateway_reference TEXT DEFAULT '',
  gateway_payload JSONB DEFAULT NULL,
  verified_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  verified_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_payments_status ON public.payments(payment_status);

-- 1.9 Reviews
CREATE TABLE IF NOT EXISTS public.reviews (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
  comment TEXT NOT NULL DEFAULT '',
  image_url TEXT DEFAULT '',
  is_visible BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(user_id, product_id, order_id)
);

CREATE INDEX IF NOT EXISTS idx_reviews_product ON public.reviews(product_id, is_visible);

-- 1.10 Stock Movements
CREATE TABLE IF NOT EXISTS public.stock_movements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  admin_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  movement_type TEXT NOT NULL CHECK (movement_type IN ('in', 'out', 'adjustment', 'sale', 'initial')),
  quantity INTEGER NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_stock_movements_product ON public.stock_movements(product_id, created_at DESC);

-- 1.11 Shipments
CREATE TABLE IF NOT EXISTS public.shipments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL UNIQUE REFERENCES public.orders(id) ON DELETE CASCADE,
  courier TEXT DEFAULT '',
  tracking_number TEXT DEFAULT '',
  shipping_status TEXT NOT NULL DEFAULT 'Menunggu diproses'
    CHECK (shipping_status IN (
      'Menunggu diproses',
      'Pesanan diproses',
      'Siap dikirim',
      'Dalam pengiriman',
      'Pesanan diterima'
    )),
  status_history JSONB NOT NULL DEFAULT '[]'::jsonb,
  shipped_at TIMESTAMPTZ,
  received_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 1.12 AI Conversations
CREATE TABLE IF NOT EXISTS public.ai_conversations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title TEXT NOT NULL DEFAULT 'Konsultasi Rasa',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_ai_conversations_user ON public.ai_conversations(user_id, created_at DESC);

-- 1.13 AI Messages
CREATE TABLE IF NOT EXISTS public.ai_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id UUID NOT NULL REFERENCES public.ai_conversations(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('user', 'assistant', 'system')),
  content TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_ai_messages_conv ON public.ai_messages(conversation_id, created_at ASC);

-- 1.14 Store Settings
CREATE TABLE IF NOT EXISTS public.store_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  store_name TEXT NOT NULL DEFAULT 'SILKY & SIP',
  whatsapp_number TEXT NOT NULL DEFAULT '',
  qris_image_url TEXT NOT NULL DEFAULT '',
  logo_url TEXT NOT NULL DEFAULT '',
  shipping_cost INTEGER NOT NULL DEFAULT 10000 CHECK (shipping_cost >= 0),
  minimum_stock_default INTEGER NOT NULL DEFAULT 5 CHECK (minimum_stock_default >= 0),
  promo_text TEXT NOT NULL DEFAULT 'Potongan Rp 4.000 untuk Morning Indulgence Bundle & Gratis Ongkir min. belanja Rp 35.000!',
  store_info TEXT NOT NULL DEFAULT 'Perpaduan lembut silky caramel pudding dan kesegaran whipped coffee dalgona artisan.',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ==============================================================================
-- 2. HELPER FUNCTIONS & TRIGGERS
-- ==============================================================================

-- Check if current authenticated user is admin
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND role = 'admin'
  );
$$;

-- Automatically create profile & cart when auth user signs up
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, email, phone, role)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', split_part(COALESCE(NEW.email, ''), '@', 1)),
    COALESCE(NEW.email, ''),
    COALESCE(NEW.raw_user_meta_data->>'phone', ''),
    'customer'
  )
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.carts (user_id)
  VALUES (NEW.id)
  ON CONFLICT (user_id) DO NOTHING;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();

-- Prevent non-admin users from escalating their own role
CREATE OR REPLACE FUNCTION public.prevent_role_escalation()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.role IS DISTINCT FROM OLD.role THEN
    -- Allow if executed from SQL Editor / service role (auth.uid() IS NULL) or by an existing admin
    IF auth.uid() IS NOT NULL AND NOT public.is_admin() THEN
      RAISE EXCEPTION 'Unauthorized: cannot change user role';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_prevent_role_escalation ON public.profiles;
CREATE TRIGGER trg_prevent_role_escalation
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.prevent_role_escalation();

-- ==============================================================================
-- 3. TRANSACTIONAL RPC FUNCTIONS (CHECKOUT & STOCK SAFETY)
-- ==============================================================================

-- 3.1 Atomic Checkout RPC: validates stock, creates order, order_items, payment, shipment, and clears cart
CREATE OR REPLACE FUNCTION public.create_order_from_cart(
  p_recipient_name TEXT,
  p_phone TEXT,
  p_province TEXT,
  p_city TEXT,
  p_district TEXT,
  p_postal_code TEXT,
  p_shipping_address TEXT,
  p_notes TEXT DEFAULT ''
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id UUID := auth.uid();
  v_cart_id UUID;
  v_order_id UUID;
  v_order_number TEXT;
  v_subtotal INTEGER := 0;
  v_shipping_cost INTEGER := 0;
  v_total INTEGER := 0;
  v_qris_url TEXT := '';
  v_item RECORD;
  v_item_count INTEGER := 0;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Autentikasi diperlukan untuk melakukan checkout';
  END IF;

  -- Ensure cart exists
  SELECT id INTO v_cart_id FROM public.carts WHERE user_id = v_user_id;
  IF v_cart_id IS NULL THEN
    RAISE EXCEPTION 'Keranjang tidak ditemukan';
  END IF;

  -- Lock products in cart and validate availability & stock
  FOR v_item IN
    SELECT ci.id AS cart_item_id, ci.product_id, ci.quantity, ci.customization,
           p.name, p.price, p.stock, p.is_active
    FROM public.cart_items ci
    JOIN public.products p ON p.id = ci.product_id
    WHERE ci.cart_id = v_cart_id
    FOR UPDATE OF p
  LOOP
    v_item_count := v_item_count + 1;
    IF NOT v_item.is_active THEN
      RAISE EXCEPTION 'Produk "%" sedang tidak tersedia', v_item.name;
    END IF;
    IF v_item.stock < v_item.quantity THEN
      RAISE EXCEPTION 'Stok "%" tidak mencukupi (tersisa %)', v_item.name, v_item.stock;
    END IF;
    v_subtotal := v_subtotal + (v_item.price * v_item.quantity);
  END LOOP;

  IF v_item_count = 0 THEN
    RAISE EXCEPTION 'Keranjang belanja Anda masih kosong';
  END IF;

  -- Read store settings for shipping cost & QRIS
  SELECT COALESCE(shipping_cost, 10000), COALESCE(qris_image_url, '')
  INTO v_shipping_cost, v_qris_url
  FROM public.store_settings
  ORDER BY updated_at DESC
  LIMIT 1;

  IF v_shipping_cost IS NULL THEN
    v_shipping_cost := 10000;
  END IF;

  -- Free shipping promo for orders >= 35000 (consistent with banner)
  IF v_subtotal >= 35000 THEN
    v_shipping_cost := 0;
  END IF;

  v_total := v_subtotal + v_shipping_cost;
  v_order_number := 'SS-' || TO_CHAR(NOW(), 'YYYYMMDD') || '-' || UPPER(SUBSTRING(REPLACE(gen_random_uuid()::TEXT, '-', ''), 1, 6));

  -- Insert order
  INSERT INTO public.orders (
    order_number, user_id, recipient_name, phone,
    province, city, district, postal_code, shipping_address,
    shipping_cost, subtotal, total,
    payment_status, order_status, shipping_status, notes
  ) VALUES (
    v_order_number, v_user_id, p_recipient_name, p_phone,
    p_province, p_city, p_district, p_postal_code, p_shipping_address,
    v_shipping_cost, v_subtotal, v_total,
    'Menunggu Pembayaran', 'Menunggu Pembayaran', 'Menunggu diproses', COALESCE(p_notes, '')
  )
  RETURNING id INTO v_order_id;

  -- Insert order items
  INSERT INTO public.order_items (order_id, product_id, product_name, price, quantity, subtotal, customization)
  SELECT
    v_order_id,
    ci.product_id,
    p.name,
    p.price,
    ci.quantity,
    p.price * ci.quantity,
    ci.customization
  FROM public.cart_items ci
  JOIN public.products p ON p.id = ci.product_id
  WHERE ci.cart_id = v_cart_id;

  -- Create pending payment record
  INSERT INTO public.payments (
    order_id, payment_method, amount, qr_image_url, payment_status
  ) VALUES (
    v_order_id, 'QRIS', v_total, COALESCE(v_qris_url, ''), 'Menunggu Pembayaran'
  );

  -- Create initial shipment record
  INSERT INTO public.shipments (
    order_id, shipping_status, status_history
  ) VALUES (
    v_order_id,
    'Menunggu diproses',
    jsonb_build_array(
      jsonb_build_object(
        'status', 'Menunggu diproses',
        'timestamp', NOW(),
        'note', 'Pesanan dibuat, menunggu pembayaran'
      )
    )
  );

  -- Clear user's cart
  DELETE FROM public.cart_items WHERE cart_id = v_cart_id;

  RETURN jsonb_build_object(
    'order_id', v_order_id,
    'order_number', v_order_number,
    'subtotal', v_subtotal,
    'shipping_cost', v_shipping_cost,
    'total', v_total
  );
END;
$$;

-- 3.2 Atomic Admin Payment Verification RPC: prevents double stock deduction & negative stock
CREATE OR REPLACE FUNCTION public.verify_order_payment(
  p_order_id UUID,
  p_action TEXT, -- 'approve' | 'reject'
  p_rejection_reason TEXT DEFAULT ''
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_admin_id UUID := auth.uid();
  v_order RECORD;
  v_item RECORD;
  v_product_stock INTEGER;
BEGIN
  IF v_admin_id IS NULL OR NOT public.is_admin() THEN
    RAISE EXCEPTION 'Unauthorized: hanya admin yang dapat memverifikasi pembayaran';
  END IF;

  SELECT * INTO v_order FROM public.orders WHERE id = p_order_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Pesanan tidak ditemukan';
  END IF;

  IF p_action = 'approve' THEN
    IF v_order.payment_status = 'Berhasil' THEN
      RAISE EXCEPTION 'Pembayaran sudah diverifikasi sebelumnya';
    END IF;

    -- Deduct stock atomically ONLY if not already deducted
    IF NOT v_order.stock_deducted THEN
      FOR v_item IN
        SELECT oi.product_id, oi.product_name, oi.quantity
        FROM public.order_items oi
        WHERE oi.order_id = p_order_id
      LOOP
        IF v_item.product_id IS NOT NULL THEN
          SELECT stock INTO v_product_stock
          FROM public.products
          WHERE id = v_item.product_id
          FOR UPDATE;

          IF NOT FOUND THEN
            RAISE EXCEPTION 'Produk "%" tidak ditemukan di katalog', v_item.product_name;
          END IF;

          IF v_product_stock < v_item.quantity THEN
            RAISE EXCEPTION 'Stok produk "%" tidak mencukupi untuk konfirmasi (tersisa %, diminta %)',
              v_item.product_name, v_product_stock, v_item.quantity;
          END IF;

          UPDATE public.products
          SET stock = stock - v_item.quantity
          WHERE id = v_item.product_id;

          INSERT INTO public.stock_movements (product_id, admin_id, movement_type, quantity, description)
          VALUES (
            v_item.product_id,
            v_admin_id,
            'sale',
            -v_item.quantity,
            'Pengurangan stok otomatis dari pesanan ' || v_order.order_number
          );
        END IF;
      END LOOP;
    END IF;

    UPDATE public.orders
    SET payment_status = 'Berhasil',
        order_status = 'Diproses',
        shipping_status = 'Pesanan diproses',
        stock_deducted = TRUE
    WHERE id = p_order_id;

    UPDATE public.payments
    SET payment_status = 'Berhasil',
        rejection_reason = '',
        verified_by = v_admin_id,
        verified_at = NOW()
    WHERE order_id = p_order_id;

    UPDATE public.shipments
    SET shipping_status = 'Pesanan diproses',
        status_history = status_history || jsonb_build_array(
          jsonb_build_object(
            'status', 'Pesanan diproses',
            'timestamp', NOW(),
            'note', 'Pembayaran diverifikasi oleh admin, pesanan sedang disiapkan'
          )
        ),
        updated_at = NOW()
    WHERE order_id = p_order_id;

  ELSIF p_action = 'reject' THEN
    UPDATE public.orders
    SET payment_status = 'Ditolak',
        order_status = 'Menunggu Pembayaran'
    WHERE id = p_order_id;

    UPDATE public.payments
    SET payment_status = 'Ditolak',
        rejection_reason = COALESCE(NULLIF(p_rejection_reason, ''), 'Bukti pembayaran tidak valid'),
        verified_by = v_admin_id,
        verified_at = NOW()
    WHERE order_id = p_order_id;
  ELSE
    RAISE EXCEPTION 'Aksi tidak valid: %', p_action;
  END IF;

  RETURN jsonb_build_object('success', TRUE, 'order_id', p_order_id, 'action', p_action);
END;
$$;

-- 3.3 Atomic Admin Stock Adjustment RPC: prevents negative stock & logs movement
CREATE OR REPLACE FUNCTION public.adjust_product_stock(
  p_product_id UUID,
  p_movement_type TEXT, -- 'in' | 'out' | 'adjustment'
  p_quantity INTEGER,
  p_description TEXT DEFAULT ''
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_admin_id UUID := auth.uid();
  v_current_stock INTEGER;
  v_new_stock INTEGER;
  v_delta INTEGER;
BEGIN
  IF v_admin_id IS NULL OR NOT public.is_admin() THEN
    RAISE EXCEPTION 'Unauthorized: hanya admin yang dapat mengelola stok';
  END IF;

  SELECT stock INTO v_current_stock FROM public.products WHERE id = p_product_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Produk tidak ditemukan';
  END IF;

  IF p_movement_type = 'in' THEN
    IF p_quantity <= 0 THEN RAISE EXCEPTION 'Jumlah penambahan stok harus lebih dari 0'; END IF;
    v_new_stock := v_current_stock + p_quantity;
    v_delta := p_quantity;
  ELSIF p_movement_type = 'out' THEN
    IF p_quantity <= 0 THEN RAISE EXCEPTION 'Jumlah pengurangan stok harus lebih dari 0'; END IF;
    v_new_stock := v_current_stock - p_quantity;
    IF v_new_stock < 0 THEN RAISE EXCEPTION 'Stok tidak boleh menjadi negatif'; END IF;
    v_delta := -p_quantity;
  ELSIF p_movement_type = 'adjustment' THEN
    IF p_quantity < 0 THEN RAISE EXCEPTION 'Stok tidak boleh menjadi negatif'; END IF;
    v_new_stock := p_quantity;
    v_delta := p_quantity - v_current_stock;
  ELSE
    RAISE EXCEPTION 'Tipe pergerakan stok tidak valid';
  END IF;

  UPDATE public.products SET stock = v_new_stock WHERE id = p_product_id;

  INSERT INTO public.stock_movements (product_id, admin_id, movement_type, quantity, description)
  VALUES (
    p_product_id,
    v_admin_id,
    p_movement_type,
    v_delta,
    COALESCE(NULLIF(p_description, ''), 'Penyesuaian stok oleh admin')
  );

  RETURN jsonb_build_object('product_id', p_product_id, 'previous_stock', v_current_stock, 'new_stock', v_new_stock);
END;
$$;

-- ==============================================================================
-- 4. ROW LEVEL SECURITY (RLS) POLICIES
-- ==============================================================================

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.carts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cart_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.stock_movements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.shipments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.store_settings ENABLE ROW LEVEL SECURITY;

-- Profiles
CREATE POLICY "Users can view own profile or admin can view all"
  ON public.profiles FOR SELECT
  USING (auth.uid() = id OR public.is_admin());

CREATE POLICY "Users can update own profile without changing role"
  ON public.profiles FOR UPDATE
  USING (auth.uid() = id OR public.is_admin())
  WITH CHECK (auth.uid() = id OR public.is_admin());

-- Categories (public read, admin manage)
CREATE POLICY "Anyone can view categories"
  ON public.categories FOR SELECT
  USING (TRUE);

CREATE POLICY "Admins can manage categories"
  ON public.categories FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- Products (public read active or admin read all, admin manage)
CREATE POLICY "Public can view active products"
  ON public.products FOR SELECT
  USING (is_active = TRUE OR public.is_admin());

CREATE POLICY "Admins can manage products"
  ON public.products FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- Carts
CREATE POLICY "Users manage own cart"
  ON public.carts FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Cart Items
CREATE POLICY "Users manage own cart items"
  ON public.cart_items FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM public.carts c
      WHERE c.id = cart_id AND c.user_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.carts c
      WHERE c.id = cart_id AND c.user_id = auth.uid()
    )
  );

-- Orders
CREATE POLICY "Users view own orders and admins view all"
  ON public.orders FOR SELECT
  USING (auth.uid() = user_id OR public.is_admin());

CREATE POLICY "Users create own orders"
  ON public.orders FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Admins update orders"
  ON public.orders FOR UPDATE
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- Order Items
CREATE POLICY "Users view own order items and admins view all"
  ON public.order_items FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.orders o
      WHERE o.id = order_id AND (o.user_id = auth.uid() OR public.is_admin())
    )
  );

-- Payments
CREATE POLICY "Users view own payments and admins view all"
  ON public.payments FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.orders o
      WHERE o.id = order_id AND (o.user_id = auth.uid() OR public.is_admin())
    )
  );

CREATE POLICY "Users upload payment proof for own orders"
  ON public.payments FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM public.orders o
      WHERE o.id = order_id AND o.user_id = auth.uid()
    )
    OR public.is_admin()
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.orders o
      WHERE o.id = order_id AND o.user_id = auth.uid()
    )
    OR public.is_admin()
  );

-- Reviews
CREATE POLICY "Public views visible reviews, users see own, admins see all"
  ON public.reviews FOR SELECT
  USING (is_visible = TRUE OR auth.uid() = user_id OR public.is_admin());

CREATE POLICY "Verified buyers can insert review once per product per order"
  ON public.reviews FOR INSERT
  WITH CHECK (
    auth.uid() = user_id
    AND EXISTS (
      SELECT 1 FROM public.orders o
      JOIN public.order_items oi ON oi.order_id = o.id
      WHERE o.id = order_id
        AND o.user_id = auth.uid()
        AND o.order_status = 'Selesai'
        AND oi.product_id = product_id
    )
  );

CREATE POLICY "Users edit own reviews and admins moderate"
  ON public.reviews FOR UPDATE
  USING (auth.uid() = user_id OR public.is_admin())
  WITH CHECK (auth.uid() = user_id OR public.is_admin());

-- Stock Movements (admin only)
CREATE POLICY "Admins view and insert stock movements"
  ON public.stock_movements FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- Shipments
CREATE POLICY "Users view own shipments and admins manage all"
  ON public.shipments FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.orders o
      WHERE o.id = order_id AND (o.user_id = auth.uid() OR public.is_admin())
    )
  );

CREATE POLICY "Admins update shipments"
  ON public.shipments FOR UPDATE
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- AI Conversations & Messages
CREATE POLICY "Users manage own AI conversations"
  ON public.ai_conversations FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users manage own AI messages"
  ON public.ai_messages FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM public.ai_conversations c
      WHERE c.id = conversation_id AND c.user_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.ai_conversations c
      WHERE c.id = conversation_id AND c.user_id = auth.uid()
    )
  );

-- Store Settings
CREATE POLICY "Public can read store settings"
  ON public.store_settings FOR SELECT
  USING (TRUE);

CREATE POLICY "Admins can manage store settings"
  ON public.store_settings FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- ==============================================================================
-- 5. SUPABASE STORAGE BUCKETS & POLICIES
-- ==============================================================================

INSERT INTO storage.buckets (id, name, public)
VALUES
  ('product-images', 'product-images', TRUE),
  ('profile-images', 'profile-images', TRUE),
  ('payment-proofs', 'payment-proofs', FALSE),
  ('review-images', 'review-images', TRUE),
  ('store-assets', 'store-assets', TRUE)
ON CONFLICT (id) DO NOTHING;

-- Public read buckets: product-images, profile-images, review-images, store-assets
CREATE POLICY "Public read access for public store buckets"
  ON storage.objects FOR SELECT
  USING (bucket_id IN ('product-images', 'profile-images', 'review-images', 'store-assets'));

-- Admin write/update/delete for product-images and store-assets
CREATE POLICY "Admins manage product and store assets"
  ON storage.objects FOR ALL
  USING (bucket_id IN ('product-images', 'store-assets') AND public.is_admin())
  WITH CHECK (bucket_id IN ('product-images', 'store-assets') AND public.is_admin());

-- Authenticated users upload/manage their own profile & review images under folder <uid>/...
CREATE POLICY "Users manage own profile and review images"
  ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id IN ('profile-images', 'review-images')
    AND auth.uid() IS NOT NULL
    AND (storage.foldername(name))[1] = auth.uid()::TEXT
  );

CREATE POLICY "Users update own profile and review images"
  ON storage.objects FOR UPDATE
  USING (
    bucket_id IN ('profile-images', 'review-images')
    AND auth.uid() IS NOT NULL
    AND (storage.foldername(name))[1] = auth.uid()::TEXT
  );

CREATE POLICY "Users delete own profile and review images"
  ON storage.objects FOR DELETE
  USING (
    bucket_id IN ('profile-images', 'review-images')
    AND auth.uid() IS NOT NULL
    AND (storage.foldername(name))[1] = auth.uid()::TEXT
  );

-- Private bucket payment-proofs: owner or admin can read, owner can upload under <uid>/...
CREATE POLICY "Users upload own payment proofs"
  ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id = 'payment-proofs'
    AND auth.uid() IS NOT NULL
    AND (storage.foldername(name))[1] = auth.uid()::TEXT
  );

CREATE POLICY "Users and admins read payment proofs"
  ON storage.objects FOR SELECT
  USING (
    bucket_id = 'payment-proofs'
    AND (
      public.is_admin()
      OR (auth.uid() IS NOT NULL AND (storage.foldername(name))[1] = auth.uid()::TEXT)
    )
  );

-- ==============================================================================
-- 6. SEED DATA (CATEGORIES, INITIAL PRODUCTS, DEFAULT STORE SETTINGS)
-- ==============================================================================

INSERT INTO public.categories (name, slug, description)
VALUES
  ('Silky Puddings', 'silky-puddings', 'Puding sutra vanilla bean lembut dengan saus karamel artisan buatan sendiri.'),
  ('Dalgona & Brews', 'dalgona-brews', 'Kopi dalgona kocok tangan berpadu susu segar dingin yang creamy.'),
  ('Bundles', 'bundles', 'Paket hemat pasangan sempurna silky pudding dan coffee dalgona.')
ON CONFLICT (slug) DO NOTHING;

INSERT INTO public.products (category_id, name, slug, description, price, image_url, stock, minimum_stock, is_active, is_featured, badge)
SELECT
  c.id,
  'Silky Pudding Caramel',
  'silky-pudding-caramel',
  'Melt-in-your-mouth vanilla bean pudding layered with our signature house-made artisanal salted caramel.',
  10000,
  '/images/silky_pudding_caramel.jpg',
  50,
  5,
  TRUE,
  TRUE,
  'Best Seller'
FROM public.categories c WHERE c.slug = 'silky-puddings'
ON CONFLICT (slug) DO NOTHING;

INSERT INTO public.products (category_id, name, slug, description, price, image_url, stock, minimum_stock, is_active, is_featured, badge)
SELECT
  c.id,
  'Coffee Dalgona',
  'coffee-dalgona',
  'Rich, whipped coffee foam sitting atop chilled fresh milk with an optional touch of vanilla syrup.',
  15000,
  '/images/coffee_dalgona.jpg',
  50,
  5,
  TRUE,
  TRUE,
  'Staff Pick'
FROM public.categories c WHERE c.slug = 'dalgona-brews'
ON CONFLICT (slug) DO NOTHING;

INSERT INTO public.products (category_id, name, slug, description, price, image_url, stock, minimum_stock, is_active, is_featured, badge)
SELECT
  c.id,
  'Bundling Package',
  'bundling-package',
  'The ultimate pairing: One Silky Pudding Caramel and one refreshing Coffee Dalgona for the perfect afternoon break.',
  23000,
  '/images/cand_bundle2.jpg',
  30,
  5,
  TRUE,
  TRUE,
  'Hemat Rp 2.000'
FROM public.categories c WHERE c.slug = 'bundles'
ON CONFLICT (slug) DO NOTHING;

INSERT INTO public.store_settings (
  store_name,
  whatsapp_number,
  qris_image_url,
  logo_url,
  shipping_cost,
  minimum_stock_default,
  promo_text,
  store_info
)
SELECT
  'SILKY & SIP',
  '',
  '',
  '',
  10000,
  5,
  'Dapatkan Potongan Rp 4.000 untuk Morning Indulgence Bundle & Gratis Ongkir min. belanja Rp 35.000!',
  'Perpaduan lembut silky caramel pudding dan kesegaran whipped coffee dalgona artisan. Dirancang untuk momen nyaman dan memanjakan lidah Anda.'
WHERE NOT EXISTS (SELECT 1 FROM public.store_settings);

-- ==============================================================================
-- 7. SCHEMA & TABLE GRANTS + BACKFILL PROFILES FOR EXISTING AUTH USERS
-- ==============================================================================

GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;

GRANT SELECT ON public.categories, public.products, public.reviews, public.store_settings TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO authenticated, service_role;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO authenticated, service_role;
GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA public TO authenticated, service_role;

-- Backfill profiles and carts for users who signed up before trigger/grants
INSERT INTO public.profiles (id, full_name, email, phone, role)
SELECT
  u.id,
  COALESCE(u.raw_user_meta_data->>'full_name', split_part(COALESCE(u.email, ''), '@', 1)),
  COALESCE(u.email, ''),
  COALESCE(u.raw_user_meta_data->>'phone', ''),
  'customer'
FROM auth.users u
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.carts (user_id)
SELECT id FROM public.profiles
ON CONFLICT (user_id) DO NOTHING;
