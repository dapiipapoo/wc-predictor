// lib/data.js
//
// Ambil data pertandingan Round of 32 Piala Dunia 2026 + odds dari API-Football
// (https://www.api-football.com). Butuh API key gratis (100 request/hari cukup
// untuk use-case ini karena kita cache hasilnya, bukan fetch tiap page view).
//
// PENTING — verifikasi sendiri sebelum pakai di production:
// 1. LEAGUE_ID di bawah adalah ID kompetisi "FIFA World Cup" di API-Football.
//    Cek dan konfirmasi via endpoint https://v3.football.api-sports.io/leagues?search=World%20Cup
//    dengan API key kamu sendiri sebelum deploy — jangan asumsikan ID ini pasti benar,
//    provider bisa mengubah/menambah ID per edisi turnamen.
// 2. SEASON di bawah harus sesuai format yang dipakai API-Football untuk edisi 2026.

const LEAGUE_ID = 1; // World Cup — VERIFIKASI ULANG via /leagues?search=World%20Cup
const SEASON = 2026;
const API_BASE = "https://v3.football.api-sports.io";

async function apiFetch(path, apiKey) {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: { "x-apisports-key": apiKey },
  });
  if (!res.ok) {
    throw new Error(`API-Football error ${res.status} on ${path}`);
  }
  return res.json();
}

// Ubah odds moneyline (decimal, format API-Football) jadi probabilitas
// dinormalisasi (menghapus margin/overround bandar).
function oddsToProbabilities(homeOdd, drawOdd, awayOdd) {
  const invH = 1 / homeOdd;
  const invD = 1 / drawOdd;
  const invA = 1 / awayOdd;
  const total = invH + invD + invA;
  return {
    home: +(invH / total * 100).toFixed(1),
    draw: +(invD / total * 100).toFixed(1),
    away: +(invA / total * 100).toFixed(1),
  };
}

function matchStatus(fixture) {
  const short = fixture.fixture.status.short;
  // FT/AET/PEN = selesai. NS = belum main. LIVE-ish codes = sedang berlangsung.
  if (["FT", "AET", "PEN"].includes(short)) return "done";
  if (["NS", "TBD", "PST"].includes(short)) return "upcoming";
  return "live";
}

export async function getRound32Data(apiKey) {
  if (!apiKey) {
    throw new Error("API_FOOTBALL_KEY belum di-set di environment variable.");
  }

  const fixturesRes = await apiFetch(
    `/fixtures?league=${LEAGUE_ID}&season=${SEASON}&round=Round of 32`,
    apiKey
  );

  const fixtures = fixturesRes.response || [];

  const matches = await Promise.all(
    fixtures.map(async (fx) => {
      const status = matchStatus(fx);
      const base = {
        id: fx.fixture.id,
        date: fx.fixture.date,
        venue: fx.fixture.venue?.name || "",
        status,
        home: fx.teams.home.name,
        away: fx.teams.away.name,
        homeGoals: fx.goals.home,
        awayGoals: fx.goals.away,
        winner:
          fx.teams.home.winner === true
            ? fx.teams.home.name
            : fx.teams.away.winner === true
            ? fx.teams.away.name
            : null,
        decidedBy: fx.fixture.status.short, // FT / AET / PEN
      };

      if (status !== "upcoming") {
        // Sudah main / sedang main -> tidak perlu odds, tampilkan hasil aktual.
        return base;
      }

      // Belum main -> ambil odds untuk hitung probabilitas.
      try {
        const oddsRes = await apiFetch(`/odds?fixture=${fx.fixture.id}`, apiKey);
        const bookmaker = oddsRes.response?.[0]?.bookmakers?.[0];
        const matchWinnerBet = bookmaker?.bets?.find(
          (b) => b.name === "Match Winner"
        );
        if (!matchWinnerBet) return { ...base, probabilities: null };

        const homeOdd = parseFloat(
          matchWinnerBet.values.find((v) => v.value === "Home")?.odd
        );
        const drawOdd = parseFloat(
          matchWinnerBet.values.find((v) => v.value === "Draw")?.odd
        );
        const awayOdd = parseFloat(
          matchWinnerBet.values.find((v) => v.value === "Away")?.odd
        );

        if (!homeOdd || !drawOdd || !awayOdd) {
          return { ...base, probabilities: null };
        }

        return {
          ...base,
          probabilities: oddsToProbabilities(homeOdd, drawOdd, awayOdd),
          oddsSource: bookmaker.name,
        };
      } catch (e) {
        return { ...base, probabilities: null, oddsError: String(e.message) };
      }
    })
  );

  return {
    generatedAt: new Date().toISOString(),
    total: matches.length,
    completed: matches.filter((m) => m.status === "done").length,
    matches,
  };
}
