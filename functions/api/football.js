/* PiazzaSportiva — proxy football-data.org (Cloudflare Pages Function)
 *
 * La chiave API vive SOLO lato server nel secret FOOTBALL_DATA_TOKEN
 * (Cloudflare Pages → Settings → Environment variables / Secrets).
 * Non deve mai comparire nel codice pubblico, nel repository o in chat.
 *
 * Piano gratuito football-data.org v4 (verificato 30/12/2026):
 * - 12 competizioni, punteggi e calendari RITARDATI (mai in diretta:
 *   il live è solo nei piani a pagamento);
 * - 10 chiamate/minuto: qui la cache condivisa (10 minuti) evita di
 *   consumarle con le visite degli utenti;
 * - attribuzione obbligatoria: "Football data provided by the
 *   Football-Data.org API" (mostrata in pagina e in ogni risposta);
 * - creste/loghi dei club esclusi: le risposte sono normalizzate in
 *   campi testuali, nessun URL di logo viene mai inoltrato;
 * - uso commerciale da confermare per iscritto prima di monetizzare.
 *
 * Endpoint same-origin: GET /api/football?competition=SA&resource=matches
 * Allowlist rigida: nessun proxy aperto, nessuna SSRF (host e percorso
 * upstream sono fissi nel codice, i parametri sono solo valori enum).
 */

const COMPETITIONS = {
  CL: "Champions League",
  PL: "Premier League",
  ELC: "Championship",
  BL1: "Bundesliga",
  SA: "Serie A",
  PD: "La Liga",
  FL1: "Ligue 1",
  DED: "Eredivisie",
  PPL: "Primeira Liga",
  BSA: "Brasileirão Série A",
  WC: "Coppa del Mondo",
  EC: "Campionato Europeo",
};
const RESOURCES = new Set(["matches", "standings", "scorers"]);
const ATTRIBUTION = "Football data provided by the Football-Data.org API";
const CACHE_SECONDS = 600; // 10 minuti di cache condivisa

const str = (v, max = 100) => (typeof v === "string" ? v.slice(0, max) : "");
const int = (v) => (Number.isInteger(v) ? v : null);

function jsonResponse(status, body, extraHeaders = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "no-store",
      ...extraHeaders,
    },
  });
}

function teamName(team) {
  return str(team?.shortName || team?.name, 80) || "Squadra non indicata";
}

function normalizeMatches(data) {
  const matches = Array.isArray(data?.matches) ? data.matches.slice(0, 500) : [];
  return matches
    .filter((m) => m && typeof m.utcDate === "string")
    .map((m) => ({
      id: int(m.id),
      utcDate: str(m.utcDate, 30),
      status: str(m.status, 20),
      matchday: int(m.matchday),
      stage: str(m.stage, 40),
      homeTeam: teamName(m.homeTeam),
      awayTeam: teamName(m.awayTeam),
      score: {
        fullTime: {
          home: int(m.score?.fullTime?.home),
          away: int(m.score?.fullTime?.away),
        },
        halfTime: {
          home: int(m.score?.halfTime?.home),
          away: int(m.score?.halfTime?.away),
        },
      },
    }))
    .sort((a, b) => a.utcDate.localeCompare(b.utcDate));
}

function normalizeStandings(data) {
  const groups = Array.isArray(data?.standings) ? data.standings.slice(0, 20) : [];
  return groups.map((g) => ({
    type: str(g?.type, 20),
    group: str(g?.group, 60),
    table: (Array.isArray(g?.table) ? g.table.slice(0, 40) : []).map((row) => ({
      position: int(row?.position),
      team: teamName(row?.team),
      played: int(row?.playedGames),
      won: int(row?.won),
      draw: int(row?.draw),
      lost: int(row?.lost),
      points: int(row?.points),
      goalsFor: int(row?.goalsFor),
      goalsAgainst: int(row?.goalsAgainst),
      goalDifference: int(row?.goalDifference),
      form: str(row?.form, 20),
    })),
  }));
}

function normalizeScorers(data) {
  const scorers = Array.isArray(data?.scorers) ? data.scorers.slice(0, 50) : [];
  return scorers.map((s) => ({
    player: str(s?.player?.name, 80) || "Giocatore non indicato",
    team: teamName(s?.team),
    goals: int(s?.goals),
    assists: int(s?.assists),
    penalties: int(s?.penalties),
  }));
}

const NORMALIZERS = {
  matches: ["matches", normalizeMatches],
  standings: ["standings", normalizeStandings],
  scorers: ["scorers", normalizeScorers],
};

/* Handler principale, separato da onRequestGet per i test con mock.
 * deps: { fetchImpl, cache } iniettabili; in produzione fetch globale
 * e Cache API di Cloudflare (caches.default). */
async function handleFootballRequest(request, env, deps = {}) {
  const fetchImpl = deps.fetchImpl || fetch;
  const cache = deps.cache !== undefined ? deps.cache : globalThis.caches?.default;

  if (request.method !== "GET") {
    return jsonResponse(405, { ok: false, error: "method_not_allowed", message: "Solo richieste GET." }, { Allow: "GET" });
  }

  const url = new URL(request.url);
  const competition = url.searchParams.get("competition") || "";
  const resource = url.searchParams.get("resource") || "";
  const extraParams = [...url.searchParams.keys()].filter((k) => k !== "competition" && k !== "resource");
  if (!Object.prototype.hasOwnProperty.call(COMPETITIONS, competition) || !RESOURCES.has(resource) || extraParams.length) {
    return jsonResponse(400, {
      ok: false,
      error: "invalid_parameters",
      message: "Competizione o risorsa non valida. Sono ammesse solo le 12 competizioni del piano gratuito e le risorse matches, standings, scorers.",
    });
  }

  const token = typeof env?.FOOTBALL_DATA_TOKEN === "string" ? env.FOOTBALL_DATA_TOKEN.replace(/\s+/g, "") : "";
  if (!token) {
    return jsonResponse(503, {
      ok: false,
      error: "not_configured",
      message: "Risultati aggiornati non ancora attivati: manca la chiave football-data.org lato server (secret FOOTBALL_DATA_TOKEN su Cloudflare Pages).",
      attribution: ATTRIBUTION,
    });
  }

  /* Cache condivisa: una sola chiamata upstream ogni 10 minuti per
   * competizione/risorsa, indipendentemente dalle visite. */
  const cacheKey = new Request(
    "https://piazzasportiva.invalid/api/football?competition=" + competition + "&resource=" + resource
  );
  if (cache) {
    try {
      const hit = await cache.match(cacheKey);
      if (hit) return hit;
    } catch { /* cache non disponibile: si prosegue verso upstream */ }
  }

  const upstreamUrl = "https://api.football-data.org/v4/competitions/" + competition + "/" + resource;
  let upstream;
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 10000);
    try {
      upstream = await fetchImpl(upstreamUrl, {
        headers: { "X-Auth-Token": token, Accept: "application/json" },
        signal: controller.signal,
      });
    } finally {
      clearTimeout(timer);
    }
  } catch {
    return jsonResponse(502, {
      ok: false,
      error: "upstream_unreachable",
      message: "La fonte football-data.org non ha risposto. Riprova più tardi.",
      attribution: ATTRIBUTION,
    });
  }

  if (upstream.status === 429) {
    const retryAfter = upstream.headers?.get?.("Retry-After");
    return jsonResponse(
      429,
      {
        ok: false,
        error: "rate_limited",
        message: "Limite di chiamate alla fonte raggiunto (piano gratuito: 10 al minuto). Riprova tra poco: la cache condivisa riduce il problema.",
        attribution: ATTRIBUTION,
      },
      retryAfter && /^\d+$/.test(retryAfter) ? { "Retry-After": retryAfter } : {}
    );
  }
  if (!upstream.ok) {
    return jsonResponse(502, {
      ok: false,
      error: "upstream_error",
      message: "La fonte football-data.org ha restituito un errore (HTTP " + upstream.status + "). Se persiste, verificare che la chiave lato server sia valida e attiva.",
      attribution: ATTRIBUTION,
    });
  }

  let data;
  try {
    data = await upstream.json();
  } catch {
    return jsonResponse(502, {
      ok: false,
      error: "upstream_invalid",
      message: "Risposta della fonte non valida. Riprova più tardi.",
      attribution: ATTRIBUTION,
    });
  }

  const [field, normalize] = NORMALIZERS[resource];
  const body = {
    ok: true,
    competition: { code: competition, name: COMPETITIONS[competition] },
    resource,
    delayed: true,
    note: "Punteggi ritardati dal piano gratuito football-data.org: non sono in diretta.",
    attribution: ATTRIBUTION,
    fetchedAt: new Date().toISOString(),
    [field]: normalize(data),
  };
  const response = jsonResponse(200, body, {
    "Cache-Control": "public, max-age=60, s-maxage=" + CACHE_SECONDS + ", stale-while-revalidate=300",
  });
  if (cache) {
    try {
      await cache.put(cacheKey, response.clone());
    } catch { /* la risposta resta valida anche senza cache */ }
  }
  return response;
}

export async function onRequestGet(context) {
  return handleFootballRequest(context.request, context.env);
}

export { COMPETITIONS, RESOURCES, ATTRIBUTION, handleFootballRequest };
