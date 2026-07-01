// pages/api/predictions.js
//
// Endpoint JSON: GET /api/predictions
// Dipanggil oleh tombol "Refresh sekarang" di halaman utama untuk narik data
// terbaru tanpa nunggu ISR revalidate server-side.

import { getRound32Data } from "../../lib/data";

export default async function handler(req, res) {
  try {
    const data = await getRound32Data(process.env.API_FOOTBALL_KEY);
    // Cache di edge/CDN selama 1 jam, biar tidak menghabiskan kuota API key
    // tiap kali ada yang buka halaman.
    res.setHeader("Cache-Control", "s-maxage=3600, stale-while-revalidate=600");
    res.status(200).json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}
