import supabase from './db-client.js';
import { cors, adminUser } from './auth.js';

const MAX_BYTES = 5 * 1024 * 1024;

export default async function handler(req, res) {
  cors(res);
  if (req.method === 'OPTIONS') return res.status(204).end();
  try {
    if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
    const admin = await adminUser(req);
    if (!admin) return res.status(401).json({ error: 'Admin authorisation required' });

    const { fileName, fileBase64, contentType } = req.body || {};
    if (!fileBase64) return res.status(400).json({ error: 'fileBase64 required' });
    const type = String(contentType || 'image/jpeg');
    if (!/^image\/(jpeg|jpg|png|webp|gif|avif)$/i.test(type)) {
      return res.status(400).json({ error: 'Only image files are allowed' });
    }
    const safe = String(fileName || 'image.jpg').replace(/[^a-zA-Z0-9._-]/g, '_');
    const path = Date.now() + '-' + safe;
    const buffer = Buffer.from(fileBase64, 'base64');
    if (buffer.length > MAX_BYTES) return res.status(413).json({ error: 'Image is too large. Maximum size is 5 MB.' });

    const { error } = await supabase.storage.from('eskimi-images').upload(path, buffer, { contentType: type, upsert: false });
    if (error) throw error;
    const { data } = supabase.storage.from('eskimi-images').getPublicUrl(path);
    return res.status(200).json({ url: data.publicUrl });
  } catch (err) {
    console.error('upload API', err);
    return res.status(500).json({ error: err.message });
  }
}
