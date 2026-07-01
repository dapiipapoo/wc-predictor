// pages/index.js
import { useState } from "react";
import { getRound32Data } from "../lib/data";

// ISR: halaman ini di-generate ulang otomatis oleh Next.js paling cepat tiap
// 6 jam (21600 detik) SETIAP ADA REQUEST setelah interval itu lewat — ini
// yang bikin data "auto-update" tanpa perlu cron job terpisah atau database.
// Ubah angka ini kalau mau lebih sering/jarang (jangan terlalu sering, kuota
// API-Football gratis cuma 100 request/hari).
export async function getStaticProps() {
  try {
    const data = await getRound32Data(process.env.API_FOOTBALL_KEY);
    return { props: { initialData: data }, revalidate: 21600 };
  } catch (err) {
    return {
      props: { initialData: null, fetchError: err.message },
      revalidate: 300, // kalau error, coba lagi 5 menit lagi
    };
  }
}

function fmtDate(iso) {
  if (!iso) return "";
  return new Date(iso).toLocaleString("id-ID", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function MatchCard({ m }) {
  if (m.status === "done" || m.status === "live") {
    return (
      <div style={s.doneCard}>
        <div style={s.doneTop}>
          <span style={s.dim}>{fmtDate(m.date)}</span>
          <span style={s.method}>
            {m.status === "live" ? "LIVE" : m.decidedBy}
          </span>
        </div>
        <div style={s.doneTeams}>
          <span style={m.winner === m.home ? s.teamWin : s.teamLose}>
            {m.home}
          </span>
          <span style={s.score}>
            {m.homeGoals ?? "-"}–{m.awayGoals ?? "-"}
          </span>
          <span style={m.winner === m.away ? s.teamWin : s.teamLose}>
            {m.away}
          </span>
        </div>
      </div>
    );
  }

  const p = m.probabilities;
  return (
    <div style={s.upCard}>
      <div style={s.doneTop}>
        <span style={s.dim}>{fmtDate(m.date)}</span>
        <span style={s.tag}>{p ? "ODDS PASAR" : "ODDS BELUM TERSEDIA"}</span>
      </div>
      <div style={s.upTeams}>
        <span style={s.teamName}>{m.home}</span>
        <span style={s.vs}>VS</span>
        <span style={{ ...s.teamName, textAlign: "right" }}>{m.away}</span>
      </div>
      {p ? (
        <>
          <div style={s.probRow}>
            <div style={{ ...s.seg, background: "#2f8f5b", width: p.home + "%" }}>
              {p.home}%
            </div>
            <div style={{ ...s.seg, background: "#6d7ba8", width: p.draw + "%" }}>
              {p.draw}%
            </div>
            <div style={{ ...s.seg, background: "#d9a441", width: p.away + "%" }}>
              {p.away}%
            </div>
          </div>
          <div style={s.probLabels}>
            <span>Menang {m.home}</span>
            <span>Seri</span>
            <span>Menang {m.away}</span>
          </div>
          {m.oddsSource && (
            <div style={s.source}>Sumber odds: {m.oddsSource}</div>
          )}
        </>
      ) : (
        <div style={s.noOdds}>
          Belum ada odds terdaftar di provider untuk laga ini. Coba refresh
          mendekati hari-H.
        </div>
      )}
    </div>
  );
}

export default function Home({ initialData, fetchError }) {
  const [data, setData] = useState(initialData);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState(fetchError || null);

  async function refreshNow() {
    setLoading(true);
    setErr(null);
    try {
      const res = await fetch("/api/predictions");
      const json = await res.json();
      if (json.error) throw new Error(json.error);
      setData(json);
    } catch (e) {
      setErr(e.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div style={s.body}>
      <div style={s.hero}>
        <div style={s.eyebrow}>FIFA World Cup 2026 · Round of 32</div>
        <h1 style={s.h1}>Prediksi &amp; Hasil — Auto-update</h1>
        <p style={s.sub}>
          Halaman ini regenerate otomatis di server (ISR) paling cepat tiap 6
          jam. Tombol di bawah narik data terbaru langsung tanpa nunggu.
        </p>
        <button onClick={refreshNow} disabled={loading} style={s.btn}>
          {loading ? "Memuat..." : "Refresh sekarang"}
        </button>
        {data && (
          <div style={s.meta}>
            Terakhir diperbarui: {fmtDate(data.generatedAt)} · {data.completed}/
            {data.total} laga selesai
          </div>
        )}
        {err && <div style={s.error}>Gagal ambil data: {err}</div>}
      </div>

      <div style={s.wrap}>
        {!data && !err && <p style={s.dim}>Belum ada data.</p>}
        {data && (
          <div style={s.grid}>
            {data.matches.map((m) => (
              <MatchCard key={m.id} m={m} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

const s = {
  body: { background: "#0a0f1a", minHeight: "100vh", color: "#eef1f6", fontFamily: "Inter, sans-serif" },
  hero: { padding: "40px 20px", borderBottom: "1px solid #223252", background: "#10192b" },
  eyebrow: { fontSize: 12, letterSpacing: "0.1em", color: "#d9a441", fontWeight: 700, marginBottom: 8 },
  h1: { fontSize: 32, fontWeight: 800, margin: 0 },
  sub: { color: "#9aa7c2", fontSize: 14, maxWidth: 560, marginTop: 8 },
  btn: { marginTop: 16, background: "#d9a441", color: "#0a0f1a", border: "none", padding: "10px 18px", borderRadius: 8, fontWeight: 700, cursor: "pointer" },
  meta: { marginTop: 12, fontSize: 12, color: "#62719a" },
  error: { marginTop: 12, fontSize: 13, color: "#e8746a" },
  wrap: { maxWidth: 1000, margin: "0 auto", padding: "30px 20px" },
  grid: { display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))", gap: 14 },
  dim: { color: "#62719a", fontSize: 12 },
  doneCard: { background: "#131f36", border: "1px solid #223252", borderRadius: 12, padding: 16 },
  doneTop: { display: "flex", justifyContent: "space-between", marginBottom: 10, fontSize: 11 },
  method: { color: "#d9a441", fontWeight: 700 },
  doneTeams: { display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10 },
  teamWin: { fontWeight: 700, color: "#fff" },
  teamLose: { color: "#62719a" },
  score: { fontFamily: "monospace", fontWeight: 700, background: "#0a0f1a", padding: "4px 10px", borderRadius: 6, border: "1px solid #223252" },
  upCard: { background: "#131f36", border: "1px solid #223252", borderRadius: 14, padding: 18 },
  tag: { color: "#6d7ba8", fontSize: 10, fontWeight: 700 },
  upTeams: { display: "flex", alignItems: "center", gap: 10, margin: "12px 0" },
  teamName: { fontWeight: 700, fontSize: 18, flex: 1 },
  vs: { fontSize: 11, color: "#62719a" },
  probRow: { display: "flex", height: 30, borderRadius: 8, overflow: "hidden", marginBottom: 6 },
  seg: { display: "flex", alignItems: "center", justifyContent: "center", fontSize: 12, fontWeight: 700, color: "#0a0f1a" },
  probLabels: { display: "flex", justifyContent: "space-between", fontSize: 11, color: "#62719a" },
  source: { fontSize: 11, color: "#62719a", marginTop: 8 },
  noOdds: { fontSize: 12.5, color: "#9aa7c2", marginTop: 6 },
};
