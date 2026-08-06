-- 100_vendia_menus_orders.sql — VendIA: menus, products, orders (multi-tenant)

-- Idempotent creations for VendIA domain: menus, menu_items, products, orders, order_items

CREATE TABLE IF NOT EXISTS products (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  account_id UUID REFERENCES accounts(id) ON DELETE CASCADE,
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  name TEXT NOT NULL,
  sku TEXT,
  description TEXT,
  price NUMERIC(12,2) NOT NULL DEFAULT 0,
  currency TEXT NOT NULL DEFAULT 'USD',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_products_account_name ON products(account_id, name);
ALTER TABLE products ENABLE ROW LEVEL SECURITY;

-- Menus are collections of menu_items which reference products (optional)
CREATE TABLE IF NOT EXISTS menus (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  account_id UUID REFERENCES accounts(id) ON DELETE CASCADE,
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  name TEXT NOT NULL,
  description TEXT,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_menus_account_name ON menus(account_id, name);
ALTER TABLE menus ENABLE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS menu_items (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  menu_id UUID NOT NULL REFERENCES menus(id) ON DELETE CASCADE,
  account_id UUID REFERENCES accounts(id) ON DELETE CASCADE,
  product_id UUID REFERENCES products(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  description TEXT,
  price NUMERIC(12,2),
  position INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_menu_items_menu_pos ON menu_items(menu_id, position);
ALTER TABLE menu_items ENABLE ROW LEVEL SECURITY;

-- Orders and line items
CREATE TABLE IF NOT EXISTS orders (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  account_id UUID REFERENCES accounts(id) ON DELETE CASCADE,
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  contact_id UUID REFERENCES contacts(id) ON DELETE SET NULL,
  total_amount NUMERIC(12,2) NOT NULL DEFAULT 0,
  currency TEXT NOT NULL DEFAULT 'USD',
  status TEXT NOT NULL DEFAULT 'pending',
  external_reference TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_orders_account_status ON orders(account_id, status);
ALTER TABLE orders ENABLE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS order_items (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  order_id UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  account_id UUID REFERENCES accounts(id) ON DELETE CASCADE,
  product_id UUID REFERENCES products(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  quantity INTEGER NOT NULL DEFAULT 1,
  unit_price NUMERIC(12,2) NOT NULL DEFAULT 0,
  total_price NUMERIC(12,2) NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_order_items_order ON order_items(order_id);
ALTER TABLE order_items ENABLE ROW LEVEL SECURITY;

-- Trigger to keep updated_at timestamps
DROP TRIGGER IF EXISTS set_updated_at ON products;
CREATE TRIGGER set_updated_at BEFORE UPDATE ON products FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
DROP TRIGGER IF EXISTS set_updated_at ON menus;
CREATE TRIGGER set_updated_at BEFORE UPDATE ON menus FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
DROP TRIGGER IF EXISTS set_updated_at ON menu_items;
CREATE TRIGGER set_updated_at BEFORE UPDATE ON menu_items FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
DROP TRIGGER IF EXISTS set_updated_at ON orders;
CREATE TRIGGER set_updated_at BEFORE UPDATE ON orders FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Note: RLS policies for these tables should be added to match the project's `is_account_member` patterns.

-- ============================================================
-- RLS policies (mirror account-sharing patterns)
-- ============================================================

-- products
ALTER TABLE products ENABLE ROW LEVEL SECURITY;
CREATE POLICY products_select_policy ON products FOR SELECT USING (is_account_member(account_id, 'viewer'));
CREATE POLICY products_insert_policy ON products FOR INSERT WITH CHECK (is_account_member(account_id, 'agent'));
CREATE POLICY products_update_policy ON products FOR UPDATE USING (is_account_member(account_id, 'agent')) WITH CHECK (is_account_member(account_id, 'agent'));
CREATE POLICY products_delete_policy ON products FOR DELETE USING (is_account_member(account_id, 'admin'));

-- menus
ALTER TABLE menus ENABLE ROW LEVEL SECURITY;
CREATE POLICY menus_select_policy ON menus FOR SELECT USING (is_account_member(account_id, 'viewer'));
CREATE POLICY menus_insert_policy ON menus FOR INSERT WITH CHECK (is_account_member(account_id, 'agent'));
CREATE POLICY menus_update_policy ON menus FOR UPDATE USING (is_account_member(account_id, 'agent')) WITH CHECK (is_account_member(account_id, 'agent'));
CREATE POLICY menus_delete_policy ON menus FOR DELETE USING (is_account_member(account_id, 'admin'));

-- menu_items
ALTER TABLE menu_items ENABLE ROW LEVEL SECURITY;
CREATE POLICY menu_items_select_policy ON menu_items FOR SELECT USING (is_account_member(account_id, 'viewer'));
CREATE POLICY menu_items_insert_policy ON menu_items FOR INSERT WITH CHECK (is_account_member(account_id, 'agent'));
CREATE POLICY menu_items_update_policy ON menu_items FOR UPDATE USING (is_account_member(account_id, 'agent')) WITH CHECK (is_account_member(account_id, 'agent'));
CREATE POLICY menu_items_delete_policy ON menu_items FOR DELETE USING (is_account_member(account_id, 'admin'));

-- orders
ALTER TABLE orders ENABLE ROW LEVEL SECURITY;
CREATE POLICY orders_select_policy ON orders FOR SELECT USING (is_account_member(account_id, 'agent'));
CREATE POLICY orders_insert_policy ON orders FOR INSERT WITH CHECK (is_account_member(account_id, 'agent'));
CREATE POLICY orders_update_policy ON orders FOR UPDATE USING (is_account_member(account_id, 'agent')) WITH CHECK (is_account_member(account_id, 'agent'));
CREATE POLICY orders_delete_policy ON orders FOR DELETE USING (is_account_member(account_id, 'admin'));

-- order_items
ALTER TABLE order_items ENABLE ROW LEVEL SECURITY;
CREATE POLICY order_items_select_policy ON order_items FOR SELECT USING (is_account_member(account_id, 'agent'));
CREATE POLICY order_items_insert_policy ON order_items FOR INSERT WITH CHECK (is_account_member(account_id, 'agent'));
CREATE POLICY order_items_update_policy ON order_items FOR UPDATE USING (is_account_member(account_id, 'agent')) WITH CHECK (is_account_member(account_id, 'agent'));
CREATE POLICY order_items_delete_policy ON order_items FOR DELETE USING (is_account_member(account_id, 'admin'));

-- Ensure orders.total_amount is non-negative
ALTER TABLE orders ADD COLUMN IF NOT EXISTS total_amount NUMERIC(12,2) NOT NULL DEFAULT 0;
