export function formatNaira(n: number | string | null | undefined): string {
  const v = Number(n || 0);
  return '₦' + v.toLocaleString('en-NG', { maximumFractionDigits: 0 });
}
export function slugify(s: string): string {
  return s.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}
export const WHATSAPP_NUMBER = '2348012345678';
export function waLink(message: string): string {
  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
}
export const NIGERIAN_STATES = ['Abia','Adamawa','Akwa Ibom','Anambra','Bauchi','Bayelsa','Benue','Borno','Cross River','Delta','Ebonyi','Edo','Ekiti','Enugu','FCT - Abuja','Gombe','Imo','Jigawa','Kaduna','Kano','Katsina','Kebbi','Kogi','Kwara','Lagos','Nasarawa','Niger','Ogun','Ondo','Osun','Oyo','Plateau','Rivers','Sokoto','Taraba','Yobe','Zamfara'];
export function productImage(p: { images?: string[] | string | null } | null | undefined): string {
  if (!p || !p.images) return 'https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=800&q=80';
  if (Array.isArray(p.images) && p.images.length) return p.images[0];
  if (typeof p.images === 'string' && p.images) {
    try {
      const a: unknown = JSON.parse(p.images);
      if (Array.isArray(a) && typeof a[0] === 'string' && a[0]) return a[0];
    } catch {
      return p.images;
    }
  }
  return 'https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=800&q=80';
}
