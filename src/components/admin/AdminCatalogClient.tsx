"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Plus, Edit3, Trash2, Loader2, Image as ImageIcon, Star } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import type { Category, Product } from "@/types/database";
import { cn, formatRupiah, slugify } from "@/lib/utils";
import { useToast } from "@/components/ToastProvider";

interface AdminCatalogClientProps {
  initialProducts: Product[];
  categories: Category[];
}

interface ProductFormState {
  id: string | null;
  name: string;
  categoryId: string;
  price: string;
  stock: string;
  minimumStock: string;
  badge: string;
  description: string;
  imageUrl: string;
  isActive: boolean;
  isFeatured: boolean;
}

const EMPTY_FORM = (defaultCatId: string): ProductFormState => ({
  id: null,
  name: "",
  categoryId: defaultCatId,
  price: "10000",
  stock: "25",
  minimumStock: "5",
  badge: "",
  description: "",
  imageUrl: "/images/silky_pudding_caramel.jpg",
  isActive: true,
  isFeatured: false,
});

export function AdminCatalogClient({
  initialProducts,
  categories,
}: AdminCatalogClientProps) {
  const router = useRouter();
  const toast = useToast();

  const [products, setProducts] = useState<Product[]>(initialProducts);
  const [form, setForm] = useState<ProductFormState>(() =>
    EMPTY_FORM(categories[0]?.id ?? "")
  );
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);

  function startEdit(p: Product) {
    setForm({
      id: p.id,
      name: p.name,
      categoryId: p.category_id,
      price: String(p.price),
      stock: String(p.stock),
      minimumStock: String(p.minimum_stock),
      badge: p.badge || "",
      description: p.description,
      imageUrl: p.image_url,
      isActive: p.is_active,
      isFeatured: p.is_featured,
    });
    setImageFile(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function resetForm() {
    setForm(EMPTY_FORM(categories[0]?.id ?? ""));
    setImageFile(null);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const supabase = createClient();
    if (!supabase) return;

    const priceNum = Number(form.price);
    const stockNum = Number(form.stock);
    const minStockNum = Number(form.minimumStock);

    if (priceNum < 0 || stockNum < 0 || minStockNum < 0) {
      toast.error("Harga dan stok tidak boleh negatif");
      return;
    }

    setSaving(true);
    try {
      let resolvedImageUrl = form.imageUrl.trim();
      if (imageFile) {
        const ext = imageFile.name.split(".").pop()?.toLowerCase() || "jpg";
        const path = `${slugify(form.name || "product")}-${Date.now()}.${ext}`;
        const { error: uploadErr } = await supabase.storage
          .from("product-images")
          .upload(path, imageFile, { upsert: true });

        if (uploadErr) {
          toast.error("Gagal upload foto produk", uploadErr.message);
          return;
        }
        const { data: pub } = supabase.storage
          .from("product-images")
          .getPublicUrl(path);
        resolvedImageUrl = pub.publicUrl;
      }

      const payload = {
        name: form.name.trim(),
        slug: form.id
          ? undefined
          : `${slugify(form.name)}-${Date.now().toString().slice(-4)}`,
        category_id: form.categoryId,
        price: Math.round(priceNum),
        stock: Math.round(stockNum),
        minimum_stock: Math.round(minStockNum),
        badge: form.badge.trim(),
        description: form.description.trim(),
        image_url: resolvedImageUrl,
        is_active: form.isActive,
        is_featured: form.isFeatured,
      };

      if (form.id) {
        const { slug: _omitSlug, ...updateFields } = payload;
        void _omitSlug;
        const { data: updated, error } = await supabase
          .from("products")
          .update(updateFields)
          .eq("id", form.id)
          .select("*, category:categories(*)")
          .single();

        if (error) {
          toast.error("Gagal memperbarui produk", error.message);
          return;
        }
        setProducts((prev) =>
          prev.map((item) => (item.id === form.id ? (updated as Product) : item))
        );
        toast.success("Produk diperbarui");
      } else {
        const { data: created, error } = await supabase
          .from("products")
          .insert(payload)
          .select("*, category:categories(*)")
          .single();

        if (error) {
          toast.error("Gagal menambah produk", error.message);
          return;
        }
        setProducts((prev) => [...prev, created as Product]);
        toast.success("Produk baru ditambahkan");
      }

      resetForm();
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(product: Product) {
    if (!confirm(`Hapus produk "${product.name}"?`)) return;
    const supabase = createClient();
    if (!supabase) return;

    const { error } = await supabase.from("products").delete().eq("id", product.id);
    if (error) {
      toast.error(
        "Tidak dapat menghapus produk",
        "Produk yang sudah memiliki riwayat pesanan sebaiknya dinonaktifkan saja."
      );
      return;
    }

    setProducts((prev) => prev.filter((p) => p.id !== product.id));
    toast.info("Produk dihapus");
    router.refresh();
  }

  async function toggleStatus(product: Product, field: "is_active" | "is_featured") {
    const supabase = createClient();
    if (!supabase) return;

    const nextVal = !product[field];
    const { error } = await supabase
      .from("products")
      .update({ [field]: nextVal })
      .eq("id", product.id);

    if (error) {
      toast.error("Gagal mengubah status", error.message);
      return;
    }

    setProducts((prev) =>
      prev.map((p) => (p.id === product.id ? { ...p, [field]: nextVal } : p))
    );
    toast.success("Status produk diperbarui");
    router.refresh();
  }

  return (
    <div className="space-y-8">
      <div>
        <span className="text-[11px] font-bold uppercase tracking-wider text-brand-caramel">
          Manajemen Produk
        </span>
        <h1 className="font-serif text-2xl sm:text-3xl font-bold text-brand-coffee">
          Kelola Katalog Produk
        </h1>
      </div>

      {/* Add / Edit Form */}
      <form
        onSubmit={handleSubmit}
        className="bg-white rounded-3xl p-6 sm:p-8 border border-brand-latte/70 shadow-soft space-y-5"
      >
        <div className="flex items-center justify-between">
          <h2 className="font-serif text-xl font-bold text-brand-coffee">
            {form.id ? `Edit Produk: ${form.name}` : "Tambah Produk Baru"}
          </h2>
          {form.id && (
            <button
              type="button"
              onClick={resetForm}
              className="text-xs font-bold text-brand-caramelDark hover:underline cursor-pointer"
            >
              Batal Edit
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-bold text-brand-coffee mb-1.5">
              Nama Produk *
            </label>
            <input
              type="text"
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="Silky Pudding Caramel"
              className="w-full rounded-2xl border border-brand-latte bg-brand-cream/50 px-4 py-2.5 text-sm focus:outline-none focus:border-brand-caramel"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-brand-coffee mb-1.5">
              Kategori *
            </label>
            <select
              required
              value={form.categoryId}
              onChange={(e) => setForm({ ...form, categoryId: e.target.value })}
              className="w-full rounded-2xl border border-brand-latte bg-brand-cream/50 px-4 py-2.5 text-sm focus:outline-none focus:border-brand-caramel"
            >
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-brand-coffee mb-1.5">
              Harga (Rp) *
            </label>
            <input
              type="number"
              min={0}
              required
              value={form.price}
              onChange={(e) => setForm({ ...form, price: e.target.value })}
              className="w-full rounded-2xl border border-brand-latte bg-brand-cream/50 px-4 py-2.5 text-sm focus:outline-none focus:border-brand-caramel"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-brand-coffee mb-1.5">
              Stok Awal / Saat Ini *
            </label>
            <input
              type="number"
              min={0}
              required
              value={form.stock}
              onChange={(e) => setForm({ ...form, stock: e.target.value })}
              className="w-full rounded-2xl border border-brand-latte bg-brand-cream/50 px-4 py-2.5 text-sm focus:outline-none focus:border-brand-caramel"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-brand-coffee mb-1.5">
              Batas Minimum Stok
            </label>
            <input
              type="number"
              min={0}
              required
              value={form.minimumStock}
              onChange={(e) => setForm({ ...form, minimumStock: e.target.value })}
              className="w-full rounded-2xl border border-brand-latte bg-brand-cream/50 px-4 py-2.5 text-sm focus:outline-none focus:border-brand-caramel"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-brand-coffee mb-1.5">
              Badge Label (Opsional)
            </label>
            <input
              type="text"
              value={form.badge}
              onChange={(e) => setForm({ ...form, badge: e.target.value })}
              placeholder="Best Seller / Staff Pick"
              className="w-full rounded-2xl border border-brand-latte bg-brand-cream/50 px-4 py-2.5 text-sm focus:outline-none focus:border-brand-caramel"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold text-brand-coffee mb-1.5">
              Deskripsi Produk *
            </label>
            <textarea
              required
              rows={3}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="w-full rounded-2xl border border-brand-latte bg-brand-cream/50 px-4 py-2.5 text-sm focus:outline-none focus:border-brand-caramel"
            />
          </div>

          <div className="space-y-3">
            <label className="block text-xs font-bold text-brand-coffee">
              Upload Foto Produk (Supabase Storage: product-images)
            </label>
            <div className="flex items-center gap-3">
              <ImageIcon className="w-5 h-5 text-brand-caramel shrink-0" />
              <input
                type="file"
                accept="image/*"
                onChange={(e) => setImageFile(e.target.files?.[0] ?? null)}
                className="w-full rounded-2xl border border-brand-latte bg-brand-cream/50 px-4 py-2 text-xs file:mr-3 file:rounded-full file:border-0 file:bg-brand-coffee file:px-4 file:py-1 file:text-xs file:font-bold file:text-white"
              />
            </div>
            <input
              type="text"
              value={form.imageUrl}
              onChange={(e) => setForm({ ...form, imageUrl: e.target.value })}
              placeholder="Atau URL gambar (/images/...)"
              className="w-full rounded-2xl border border-brand-latte bg-brand-cream/50 px-4 py-2 text-xs focus:outline-none focus:border-brand-caramel"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
          <div className="flex flex-wrap items-center gap-5 text-xs font-semibold text-brand-coffee">
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={form.isActive}
                onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
                className="accent-brand-caramel w-4 h-4"
              />
              <span>Produk Aktif (Tampil di Katalog)</span>
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={form.isFeatured}
                onChange={(e) => setForm({ ...form, isFeatured: e.target.checked })}
                className="accent-brand-caramel w-4 h-4"
              />
              <span>Produk Unggulan (Featured)</span>
            </label>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-full bg-brand-coffee text-white px-7 py-3 text-xs font-bold hover:bg-brand-coffeeLight cursor-pointer disabled:opacity-60"
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
            <span>{form.id ? "Simpan Perubahan" : "Tambah Produk"}</span>
          </button>
        </div>
      </form>

      {/* Product Table */}
      <div className="bg-white rounded-3xl border border-brand-latte/70 shadow-soft overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-brand-ivory text-[11px] uppercase tracking-wider text-brand-coffeeMuted border-b border-brand-latte">
                <th className="py-3.5 px-4 font-bold">Produk</th>
                <th className="py-3.5 px-4 font-bold">Kategori</th>
                <th className="py-3.5 px-4 font-bold">Harga</th>
                <th className="py-3.5 px-4 font-bold">Stok</th>
                <th className="py-3.5 px-4 font-bold">Status</th>
                <th className="py-3.5 px-4 font-bold">Unggulan</th>
                <th className="py-3.5 px-4 font-bold text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-brand-latte/50 text-xs">
              {products.map((p) => (
                <tr key={p.id} className="hover:bg-brand-cream/40">
                  <td className="py-3.5 px-4">
                    <div className="flex items-center gap-3">
                      <img
                        src={p.image_url || "/images/silky_pudding_caramel.jpg"}
                        alt={p.name}
                        className="w-12 h-12 rounded-xl object-cover border border-brand-latte shrink-0"
                      />
                      <div>
                        <p className="font-bold text-brand-coffee">{p.name}</p>
                        <p className="text-[11px] text-brand-coffeeMuted line-clamp-1 max-w-xs">
                          {p.description}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="py-3.5 px-4 text-brand-coffeeMuted">
                    {p.category?.name || "-"}
                  </td>
                  <td className="py-3.5 px-4 font-bold text-brand-caramelDark">
                    {formatRupiah(p.price)}
                  </td>
                  <td className="py-3.5 px-4 font-semibold text-brand-coffee">
                    {p.stock}
                  </td>
                  <td className="py-3.5 px-4">
                    <button
                      type="button"
                      onClick={() => toggleStatus(p, "is_active")}
                      className={cn(
                        "px-3 py-1 rounded-full text-[11px] font-bold cursor-pointer",
                        p.is_active
                          ? "bg-emerald-100 text-emerald-800"
                          : "bg-rose-100 text-rose-800"
                      )}
                    >
                      {p.is_active ? "Aktif" : "Nonaktif"}
                    </button>
                  </td>
                  <td className="py-3.5 px-4">
                    <button
                      type="button"
                      onClick={() => toggleStatus(p, "is_featured")}
                      className={cn(
                        "inline-flex items-center gap-1 px-3 py-1 rounded-full text-[11px] font-bold cursor-pointer",
                        p.is_featured
                          ? "bg-amber-100 text-amber-900"
                          : "bg-brand-ivory text-brand-coffeeMuted"
                      )}
                    >
                      <Star className="w-3 h-3" />
                      <span>{p.is_featured ? "Ya" : "Tidak"}</span>
                    </button>
                  </td>
                  <td className="py-3.5 px-4 text-right space-x-1.5 whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => startEdit(p)}
                      className="p-2 rounded-xl bg-brand-ivory text-brand-coffee hover:bg-brand-latte cursor-pointer"
                      aria-label="Edit produk"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(p)}
                      className="p-2 rounded-xl bg-rose-50 text-rose-700 hover:bg-rose-100 cursor-pointer"
                      aria-label="Hapus produk"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
