/* eslint-disable react-refresh/only-export-components */
import type { ReactNode } from 'react';
import { apiPost } from '../../lib/api';

export type ToastFn = (m: string) => void;

export interface ProductForm {
  name: string; slug: string; description: string; category_id: string; brand_id: string;
  price: string; old_price: string; wholesale_price: string; sku: string; stock: string;
  images: string; specs: string; warranty: string; featured: boolean; is_hot: boolean; is_new: boolean;
}
export const STATUSES = ['Pending', 'Confirmed', 'Packed', 'Out for Delivery', 'Delivered', 'Cancelled'];
export const inp = "w-full border border-slate-300 rounded-xl px-3 py-2.5 text-sm bg-white";
export const lbl = "block text-xs font-bold text-slate-500 uppercase tracking-wide";

export function Field({ label, children }: { label?: string; children: ReactNode }) { return <label className="block">{label && <span className={lbl}>{label}</span>}<span className="block mt-1">{children}</span></label>; }

export async function uploadImage(file: File): Promise<string> {
  const base64: string = await new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result).split(',')[1] || ''); r.onerror = rej; r.readAsDataURL(file); });
  const d = await apiPost<{ url: string }>('/api/upload', { fileName: file.name, fileBase64: base64, contentType: file.type });
  return d.url;
}

export const emptyProduct: ProductForm = { name: '', slug: '', description: '', category_id: '', brand_id: '', price: '', old_price: '', wholesale_price: '', sku: '', stock: '', images: '', specs: '', warranty: '12 months warranty', featured: false, is_hot: false, is_new: false };
