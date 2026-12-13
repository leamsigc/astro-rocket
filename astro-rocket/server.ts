import express from "express";
import path from "path";
import fs from "fs";
import helmet from "helmet";
import { rateLimit } from "express-rate-limit";
import { DatabaseSync } from "node:sqlite";
import { WebSocketServer } from "ws";
import http from "http";

const MAX_SCORE = 10_000_000;
const MAX_ENTRIES_PER_DAY = 1000;
const MAX_ROOMS = 500;
const MAX_NAME_LENGTH = 16;
const MAX_COINS = 1_000_000;
const LEADERBOARD_KEEP_DAYS = 60;
const DIFFICULTIES = ["EASY", "NORMAL", "HARD"];

/** Strip control characters and HTML-ish characters, trim and bound a display name. */
function sanitizeName(value: unknown, fallback = "PILOT"): string {
  if (typeof value !== "string") return fallback;
  const clean = value
    .replace(/[\x00-\x1F\x7F<>"'`&]/g, "")
    .trim()
    .slice(0, MAX_NAME_LENGTH);
  return clean || fallback;
}

/** Keep only safe identifier characters for ids, skin ids, etc. */
function sanitizeToken(value: unknown, fallback: string, maxLength = 32): string {
  if (typeof value !== "string") return fallback;
  const clean = value.replace(/[^a-zA-Z0-9_-]/g, "").slice(0, maxLength);
  return clean || fallback;
}

function clampInt(value: unknown, min: number, max: number): number {
  const n = Math.floor(Number(value));
  if (!Number.isFinite(n)) return min;
  return Math.min(max, Math.max(min, n));
}

function isPlainObject(value: unknown): value is Record<string, any> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}


interface LeaderboardRecord {
  id: string;
  playerId?: string;
  userName: string;
  score: number;
  difficulty: string;
  skinId: string;
  weaponId?: string | null;
  timestamp: number;
  station: string;
}

const DATA_DIR = process.env.DATA_DIR || process.cwd();
const DB_FILE = path.join(DATA_DIR, "leaderboard.sqlite");
const LEGACY_JSON_FILE = path.join(DATA_DIR, "leaderboard_data.json");
try {
  fs.mkdirSync(DATA_DIR, { recursive: true });
} catch {
  // Directory already exists or cannot be created; leaderboard persistence degrades gracefully.
}

function getTodayUtcString(): string {
  return new Date().toISOString().split("T")[0];
}

function getYesterdayUtcString(): string {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() - 1);
  return d.toISOString().split("T")[0];
}

function getSecondsUntilUtcMidnight(): number {
  const now = new Date();
  const midnight = new Date(now);
  midnight.setUTCHours(24, 0, 0, 0);
  return Math.max(0, Math.floor((midnight.getTime() - now.getTime()) / 1000));
}

const DEFAULT_STATIONS = [
  "ORBITAL-7",
  "TITAN-DECK",
  "SOLAR-OUTPOST",
  "NEBULA-STATION",
  "EUROPA-GATE",
  "ALPHA-CENTAURI",
  "LUNAR-DOCK",
  "PHOBOS-BASE",
  "MARS-SURFACE",
  "KUIPER-RELAY"
];

function generateSeedEntries(dateStr: string): LeaderboardRecord[] {
  const now = Date.now();
  return [
    {
      id: `seed-1-${dateStr}`,
      userName: "NOVA_COMMANDER",
      score: 12450,
      difficulty: "HARD",
      skinId: "purple",
      weaponId: "laser",
      timestamp: now - 3600000 * 1.5,
      station: "ORBITAL-7"
    },
    {
      id: `seed-2-${dateStr}`,
      userName: "CYBER_ACE",
      score: 9880,
      difficulty: "NORMAL",
      skinId: "emerald",
      weaponId: "spread",
      timestamp: now - 3600000 * 2.8,
      station: "TITAN-DECK"
    },
    {
      id: `seed-3-${dateStr}`,
      userName: "SOLAR_VORTEX",
      score: 8420,
      difficulty: "HARD",
      skinId: "gold",
      weaponId: "missile",
      timestamp: now - 3600000 * 3.6,
      station: "SOLAR-OUTPOST"
    },
    {
      id: `seed-4-${dateStr}`,
      userName: "VALKYRIE_9",
      score: 6750,
      difficulty: "NORMAL",
      skinId: "blue",
      weaponId: "laser",
      timestamp: now - 3600000 * 4.9,
      station: "NEBULA-STATION"
    },
    {
      id: `seed-5-${dateStr}`,
      userName: "NEBULA_DRIFTER",
      score: 5120,
      difficulty: "NORMAL",
      skinId: "green",
      weaponId: null,
      timestamp: now - 3600000 * 5.8,
      station: "EUROPA-GATE"
    },
    {
      id: `seed-6-${dateStr}`,
      userName: "STAR_FOX_7",
      score: 4310,
      difficulty: "NORMAL",
      skinId: "pink",
      weaponId: "spread",
      timestamp: now - 3600000 * 6.7,
      station: "ALPHA-CENTAURI"
    },
    {
      id: `seed-7-${dateStr}`,
      userName: "TITAN_PILOT",
      score: 3690,
      difficulty: "EASY",
      skinId: "red",
      weaponId: "missile",
      timestamp: now - 3600000 * 7.5,
      station: "LUNAR-DOCK"
    },
    {
      id: `seed-8-${dateStr}`,
      userName: "CHRONO_JET",
      score: 2940,
      difficulty: "NORMAL",
      skinId: "purple",
      weaponId: null,
      timestamp: now - 3600000 * 8.9,
      station: "PHOBOS-BASE"
    },
    {
      id: `seed-9-${dateStr}`,
      userName: "ORBIT_ZERO",
      score: 2150,
      difficulty: "EASY",
      skinId: "blue",
      weaponId: null,
      timestamp: now - 3600000 * 9.8,
      station: "MARS-SURFACE"
    },
    {
      id: `seed-10-${dateStr}`,
      userName: "PHANTOM_WING",
      score: 1820,
      difficulty: "NORMAL",
      skinId: "red",
      weaponId: "laser",
      timestamp: now - 3600000 * 11.2,
      station: "KUIPER-RELAY"
    }
  ];
}

interface DailyEntryRow {
  id: string;
  player_id: string | null;
  user_name: string;
  score: number;
  difficulty: string;
  skin_id: string;
  weapon_id: string | null;
  timestamp: number;
  station: string;
}

interface ChampionRow {
  date: string;
  user_name: string;
  score: number;
  skin_id: string;
  station: string;
}

const db = new DatabaseSync(DB_FILE);

db.exec(`
  PRAGMA journal_mode = WAL;
  PRAGMA synchronous = NORMAL;
  PRAGMA busy_timeout = 5000;

  CREATE TABLE IF NOT EXISTS daily_entries (
    id TEXT PRIMARY KEY,
    date TEXT NOT NULL,
    player_id TEXT,
    user_name TEXT NOT NULL,
    score INTEGER NOT NULL,
    difficulty TEXT NOT NULL,
    skin_id TEXT NOT NULL,
    weapon_id TEXT,
    timestamp INTEGER NOT NULL,
    station TEXT NOT NULL
  );
  CREATE INDEX IF NOT EXISTS idx_daily_entries_date_score ON daily_entries (date, score DESC);
  CREATE INDEX IF NOT EXISTS idx_daily_entries_date_name ON daily_entries (date, user_name);
  CREATE INDEX IF NOT EXISTS idx_daily_entries_date_player ON daily_entries (date, player_id);

  CREATE TABLE IF NOT EXISTS yesterday_champions (
    date TEXT PRIMARY KEY,
    user_name TEXT NOT NULL,
    score INTEGER NOT NULL,
    skin_id TEXT NOT NULL,
    station TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS meta (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL
  );
`);

function withTransaction<T>(fn: () => T): T {
  db.exec("BEGIN IMMEDIATE");
  try {
    const result = fn();
    db.exec("COMMIT");
    return result;
  } catch (err) {
    db.exec("ROLLBACK");
    throw err;
  }
}

const insertEntryStmt = db.prepare(`
  INSERT OR IGNORE INTO daily_entries
    (id, date, player_id, user_name, score, difficulty, skin_id, weapon_id, timestamp, station)
  VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
`);

/** Import leaderboard_data.json (from the pre-SQLite version) exactly once. */
function importLegacyJsonIfNeeded() {
  const imported = db.prepare("SELECT value FROM meta WHERE key = 'legacy_json_imported'").get();
  if (imported) return;
  try {
    if (fs.existsSync(LEGACY_JSON_FILE)) {
      const data = JSON.parse(fs.readFileSync(LEGACY_JSON_FILE, "utf-8"));
      if (isPlainObject(data)) {
        withTransaction(() => {
          if (isPlainObject(data.daily)) {
            for (const [date, entries] of Object.entries(data.daily)) {
              if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !Array.isArray(entries)) continue;
              for (const e of entries) {
                if (!isPlainObject(e) || typeof e.userName !== "string") continue;
                insertEntryStmt.run(
                  typeof e.id === "string" ? e.id.slice(0, 64) : `legacy-${date}-${Math.random().toString(36).slice(2)}`,
                  date,
                  typeof e.playerId === "string" ? e.playerId.slice(0, 64) : null,
                  sanitizeName(e.userName),
                  clampInt(e.score, 0, MAX_SCORE),
                  DIFFICULTIES.includes(e.difficulty) ? e.difficulty : "NORMAL",
                  sanitizeToken(e.skinId, "red"),
                  e.weaponId == null ? null : sanitizeToken(e.weaponId, "laser"),
                  clampInt(e.timestamp, 0, Number.MAX_SAFE_INTEGER),
                  sanitizeName(e.station, "ORBITAL-7")
                );
              }
            }
          }
          if (isPlainObject(data.yesterdayChampions)) {
            const insertChampion = db.prepare(`
              INSERT OR IGNORE INTO yesterday_champions (date, user_name, score, skin_id, station)
              VALUES (?, ?, ?, ?, ?)
            `);
            for (const [date, c] of Object.entries(data.yesterdayChampions)) {
              if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !isPlainObject(c)) continue;
              insertChampion.run(
                date,
                sanitizeName(c.userName),
                clampInt(c.score, 0, MAX_SCORE),
                sanitizeToken(c.skinId, "purple"),
                sanitizeName(c.station, "ORBITAL-7")
              );
            }
          }
        });
        console.log("Imported legacy leaderboard_data.json into SQLite.");
      }
    }
  } catch (err) {
    console.error("Legacy leaderboard import skipped:", err);
  }
  db.prepare("INSERT OR REPLACE INTO meta (key, value) VALUES ('legacy_json_imported', ?)").run(new Date().toISOString());
}

importLegacyJsonIfNeeded();

function getDailyEntries(date: string): LeaderboardRecord[] {
  const rows = db
    .prepare("SELECT * FROM daily_entries WHERE date = ? ORDER BY score DESC, timestamp ASC")
    .all(date) as unknown as DailyEntryRow[];
  return rows.map((row) => ({
    id: row.id,
    playerId: row.player_id ?? undefined,
    userName: row.user_name,
    score: row.score,
    difficulty: row.difficulty,
    skinId: row.skin_id,
    weaponId: row.weapon_id,
    timestamp: row.timestamp,
    station: row.station,
  }));
}

/** Seed today's leaderboard with the fake rivals when it is empty. */
function seedDailyIfEmpty(date: string) {
  const row = db.prepare("SELECT COUNT(*) AS count FROM daily_entries WHERE date = ?").get(date) as unknown as { count: number };
  if (row.count > 0) return;
  withTransaction(() => {
    for (const e of generateSeedEntries(date)) {
      insertEntryStmt.run(e.id, date, e.playerId ?? null, e.userName, e.score, e.difficulty, e.skinId, e.weaponId ?? null, e.timestamp, e.station);
    }
  });
}

function getOrCreateYesterdayChampion(date: string) {
  let row = db.prepare("SELECT * FROM yesterday_champions WHERE date = ?").get(date) as unknown as ChampionRow | undefined;
  if (!row) {
    db.prepare("INSERT OR IGNORE INTO yesterday_champions (date, user_name, score, skin_id, station) VALUES (?, ?, ?, ?, ?)")
      .run(date, "STELLAR_PHOENIX", 15420, "purple", "ORBITAL-7");
    row = db.prepare("SELECT * FROM yesterday_champions WHERE date = ?").get(date) as unknown as ChampionRow;
  }
  return { userName: row.user_name, score: row.score, date, skinId: row.skin_id, station: row.station };
}

function findPlayerEntry(date: string, playerId: string, userName: string) {
  return db
    .prepare(`
      SELECT id, score FROM daily_entries
      WHERE date = ? AND ((player_id IS NOT NULL AND player_id = ?) OR UPPER(user_name) = UPPER(?))
      ORDER BY score DESC LIMIT 1
    `)
    .get(date, playerId || null, userName) as unknown as { id: string; score: number } | undefined;
}

function pruneOldData(keepDays = LEADERBOARD_KEEP_DAYS) {
  const cutoff = new Date();
  cutoff.setUTCDate(cutoff.getUTCDate() - keepDays);
  const cutoffStr = cutoff.toISOString().split("T")[0];
  db.prepare("DELETE FROM daily_entries WHERE date < ?").run(cutoffStr);
  db.prepare("DELETE FROM yesterday_champions WHERE date < ?").run(cutoffStr);
}

pruneOldData();

async function startServer() {
  const app = express();
  const PORT = Number(process.env.PORT) || 3000;
  const server = http.createServer(app);
  const isProduction = process.env.NODE_ENV === "production";

  // Only trust a proxy when explicitly deployed behind one, otherwise
  // clients could spoof X-Forwarded-For to bypass rate limiting.
  if (process.env.TRUST_PROXY === "true") {
    app.set("trust proxy", 1);
  }
  app.disable("x-powered-by");

  app.use(
    helmet({
      contentSecurityPolicy: {
        useDefaults: false,
        directives: {
          "default-src": ["'self'"],
          // Vite dev injects inline scripts; production ships only bundled scripts.
          "script-src": ["'self'", ...(isProduction ? [] : ["'unsafe-inline'"])],
          // React inline styles + Tailwind runtime styles + Google Fonts CSS.
          "style-src": ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
          "font-src": ["'self'", "https://fonts.gstatic.com"],
          "img-src": ["'self'", "data:", "blob:"],
          "media-src": ["'self'", "blob:"],
          "connect-src": ["'self'", "ws:", "wss:"],
          "worker-src": ["'self'", "blob:"],
          "object-src": ["'none'"],
          "base-uri": ["'self'"],
          "form-action": ["'self'"],
          "frame-ancestors": ["'none'"],
        },
      },
      // Google Fonts cannot satisfy COEP, and the app loads them cross-origin.
      crossOriginEmbedderPolicy: false,
    })
  );

  // Leaderboard payloads are tiny; keep the request body small.
  app.use(express.json({ limit: "16kb" }));

  const apiLimiter = rateLimit({
    windowMs: 60 * 1000,
    limit: 120,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: "Too many requests, slow down." },
  });
  const submitLimiter = rateLimit({
    windowMs: 60 * 1000,
    limit: 20,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: "Too many score submissions, slow down." },
  });
  app.use("/api/", apiLimiter);

  // Daily Global Leaderboard Endpoints
  app.get("/api/leaderboard/daily", (req, res) => {
    try {
      const today = getTodayUtcString();
      const yesterday = getYesterdayUtcString();
      const rawDate = req.query.date;
      const reqDate = typeof rawDate === "string" && /^\d{4}-\d{2}-\d{2}$/.test(rawDate) ? rawDate : today;
      const playerId = typeof req.query.playerId === "string" ? sanitizeToken(req.query.playerId, "") : "";
      const userName = typeof req.query.userName === "string" ? sanitizeName(req.query.userName, "") : "";

      // Only today's leaderboard is generated on demand; arbitrary dates
      // must not be able to create unbounded entries in the database.
      if (reqDate === today && getDailyEntries(today).length === 0) {
        seedDailyIfEmpty(today);
      }
      const dayEntries = getDailyEntries(reqDate);
      const yesterdayChamp = getOrCreateYesterdayChampion(yesterday);

      const allEntries = [...dayEntries];
      allEntries.sort((a, b) => b.score - a.score);

      let playerRank: number | null = null;
      let playerBestScore: number | null = null;

      const rankedEntries = allEntries.map((entry, index) => {
        const isMatch = (playerId && entry.playerId === playerId) || 
          (userName && entry.userName.toUpperCase() === userName.toUpperCase());
        if (isMatch) {
          playerRank = index + 1;
          playerBestScore = entry.score;
        }
        return {
          ...entry,
          rank: index + 1,
          isPlayer: !!isMatch
        };
      });

      res.json({
        date: reqDate,
        resetCountdown: getSecondsUntilUtcMidnight(),
        entries: rankedEntries,
        playerRank,
        playerBestScore,
        totalPilotsToday: rankedEntries.length,
        yesterdayChampion: yesterdayChamp
      });
    } catch (e: any) {
      console.error("Leaderboard GET error:", e);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.post("/api/leaderboard/submit", submitLimiter, (req, res) => {
    try {
      const body = isPlainObject(req.body) ? req.body : {};
      const cleanScore = clampInt(body.score, 0, MAX_SCORE);
      const cleanName = sanitizeName(body.userName);
      const cleanPlayerId = typeof body.playerId === "string" ? sanitizeToken(body.playerId, "", 64) : "";
      const cleanDifficulty = DIFFICULTIES.includes(body.difficulty) ? body.difficulty : "NORMAL";
      const cleanSkinId = sanitizeToken(body.skinId, "red");
      const cleanWeaponId = body.weaponId == null ? null : sanitizeToken(body.weaponId, "laser");

      if (cleanScore <= 0) {
        return res.status(400).json({ error: "Score must be positive" });
      }

      const today = getTodayUtcString();
      seedDailyIfEmpty(today);

      const randomStation = DEFAULT_STATIONS[Math.floor(Math.random() * DEFAULT_STATIONS.length)];
      let isNewDailyBest = false;

      withTransaction(() => {
        const existing = findPlayerEntry(today, cleanPlayerId, cleanName);
        if (existing) {
          if (cleanScore > existing.score) {
            db.prepare(`
              UPDATE daily_entries
              SET score = ?, difficulty = ?, skin_id = ?, weapon_id = ?, timestamp = ?, user_name = ?
              WHERE id = ?
            `).run(cleanScore, cleanDifficulty, cleanSkinId, cleanWeaponId, Date.now(), cleanName, existing.id);
            isNewDailyBest = true;
          }
        } else {
          insertEntryStmt.run(
            `entry-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
            today,
            cleanPlayerId || null,
            cleanName,
            cleanScore,
            cleanDifficulty,
            cleanSkinId,
            cleanWeaponId,
            Date.now(),
            randomStation
          );
          isNewDailyBest = true;
        }

        // Bound the size of each day's leaderboard to the best entries.
        db.prepare(`
          DELETE FROM daily_entries WHERE date = ? AND id NOT IN (
            SELECT id FROM daily_entries WHERE date = ? ORDER BY score DESC, timestamp ASC LIMIT ?
          )
        `).run(today, today, MAX_ENTRIES_PER_DAY);
      });

      pruneOldData();

      const playerEntry = findPlayerEntry(today, cleanPlayerId, cleanName);
      const rankRow = playerEntry
        ? (db.prepare("SELECT COUNT(*) + 1 AS rank FROM daily_entries WHERE date = ? AND score > ?").get(today, playerEntry.score) as unknown as { rank: number })
        : undefined;
      const totalRow = db.prepare("SELECT COUNT(*) AS total FROM daily_entries WHERE date = ?").get(today) as unknown as { total: number };
      const leaderRow = db.prepare("SELECT MAX(score) AS top FROM daily_entries WHERE date = ?").get(today) as unknown as { top: number | null };
      const newRank = rankRow ? rankRow.rank : null;

      res.json({
        success: true,
        rank: newRank,
        score: cleanScore,
        isNewDailyBest,
        isTop10: newRank !== null && newRank <= 10,
        totalPilots: totalRow.total,
        leaderRecord: leaderRow.top ?? cleanScore
      });
    } catch (e: any) {
      console.error("Leaderboard SUBMIT error:", e);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Archive / Past days
  app.get("/api/leaderboard/history", (req, res) => {
    try {
      const dates = db
        .prepare("SELECT DISTINCT date FROM daily_entries ORDER BY date DESC")
        .all() as unknown as { date: string }[];
      const history = dates.map(({ date }) => {
        const entries = getDailyEntries(date);
        return {
          date,
          winner: entries[0] || null,
          totalEntries: entries.length,
          top3: entries.slice(0, 3)
        };
      });
      res.json({ history });
    } catch (e: any) {
      console.error("Leaderboard HISTORY error:", e);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Unknown API routes should return JSON, not the SPA fallback.
  app.use("/api", (_req, res) => {
    res.status(404).json({ error: "Not found" });
  });

  // WebSocket for Multiplayer
  const wss = new WebSocketServer({ noServer: true, maxPayload: 64 * 1024 });
  const rooms = new Map<string, any>();

  wss.on("connection", async (clientWs, request) => {
    const pathname = new URL(request.url || '', `http://${request.headers.host}`).pathname;

    if (pathname === '/ws/multiplayer') {
      let currentRoom: string | null = null;
      let playerId: string | null = null;
      let messageCount = 0;
      let windowStart = Date.now();

      clientWs.on("error", (err) => {
        // Without this listener a socket error would crash the process.
        console.error("WS socket error:", err.message);
      });

      clientWs.on("message", (message) => {
        const now = Date.now();
        if (now - windowStart >= 10_000) {
          windowStart = now;
          messageCount = 0;
        }
        if (++messageCount > 1200) {
          clientWs.close(1008, "Rate limit exceeded");
          return;
        }

        try {
          const data = JSON.parse(message.toString());
          if (!isPlainObject(data)) return;
          
          if (data.type === 'create_room') {
            if (rooms.size >= MAX_ROOMS) {
              clientWs.send(JSON.stringify({ type: 'error', message: 'Server is at capacity, try again later.' }));
              return;
            }
            let roomId;
            do {
              roomId = Math.random().toString(36).substring(2, 6).toUpperCase();
            } while (rooms.has(roomId));
            
            playerId = Math.random().toString(36).substring(2, 9);
            const room = {
              id: roomId,
              p1: {
                id: playerId,
                name: sanitizeName(data.name),
                coins: clampInt(data.coins, 0, MAX_COINS),
                skinId: sanitizeToken(data.skinId, 'red'),
                weaponId: data.weaponId == null ? null : sanitizeToken(data.weaponId, 'laser'),
                ready: false,
                bet: 0,
                ws: clientWs
              },
              p2: null,
              gameState: 'lobby'
            };
            rooms.set(roomId, room);
            currentRoom = roomId;
            clientWs.send(JSON.stringify({ 
              type: 'room_created', 
              room: { id: roomId, p1: { ...room.p1, ws: undefined }, p2: null, gameState: 'lobby' },
              playerId 
            }));
          } 
          
          else if (data.type === 'destroy_room' && currentRoom) {
            const room = rooms.get(currentRoom);
            if (room && room.p1.id === playerId) {
              const other = room.p2;
              if (other?.ws) {
                other.ws.send(JSON.stringify({ type: 'room_destroyed', message: 'The host has destroyed the room.' }));
              }
              rooms.delete(currentRoom);
              currentRoom = null;
              clientWs.send(JSON.stringify({ type: 'room_destroyed', message: 'Room destroyed successfully.' }));
            }
          }
          
          else if (data.type === 'join_room') {
            const requestedRoom = typeof data.roomId === 'string' ? data.roomId.toUpperCase().slice(0, 8) : '';
            const room = rooms.get(requestedRoom);
            if (room && !room.p2) {
              playerId = Math.random().toString(36).substring(2, 9);
              room.p2 = {
                id: playerId,
                name: sanitizeName(data.name),
                coins: clampInt(data.coins, 0, MAX_COINS),
                skinId: sanitizeToken(data.skinId, 'red'),
                weaponId: data.weaponId == null ? null : sanitizeToken(data.weaponId, 'laser'),
                ready: false,
                bet: 0,
                ws: clientWs
              };
              currentRoom = requestedRoom;
              
              const roomSummary = { 
                id: room.id, 
                p1: { ...room.p1, ws: undefined }, 
                p2: { ...room.p2, ws: undefined }, 
                gameState: room.gameState 
              };
              
              room.p1.ws.send(JSON.stringify({ type: 'room_updated', room: roomSummary }));
              clientWs.send(JSON.stringify({ type: 'room_joined', room: roomSummary, playerId }));
            } else {
              clientWs.send(JSON.stringify({ type: 'error', message: 'Room not found or full' }));
            }
          }

          else if (data.type === 'update_player' && currentRoom) {
            const room = rooms.get(currentRoom);
            if (!room) return;
            const p = room.p1.id === playerId ? room.p1 : room.p2;
            const other = room.p1.id === playerId ? room.p2 : room.p1;
            
            if (p) {
              // Validate bet if changing
              if (data.bet !== undefined) {
                const requestedBet = Math.floor(Number(data.bet));
                if (!Number.isFinite(requestedBet) || requestedBet < 0) {
                  clientWs.send(JSON.stringify({ type: 'error', message: 'Invalid stake.' }));
                  return;
                }
                if (requestedBet > p.coins) {
                  clientWs.send(JSON.stringify({ type: 'error', message: 'Insufficient coins for this stake.' }));
                  return;
                }
                if (other && requestedBet > other.coins) {
                  clientWs.send(JSON.stringify({ type: 'error', message: 'Rival has insufficient coins for this stake.' }));
                  return;
                }
                p.bet = requestedBet;
              }

              if (typeof data.ready === 'boolean') p.ready = data.ready;
              p.skinId = sanitizeToken(data.skinId, p.skinId);
              if (data.weaponId === null) p.weaponId = null;
              else if (data.weaponId !== undefined) p.weaponId = sanitizeToken(data.weaponId, p.weaponId ?? 'laser');

              if (room.p1.ready && room.p2?.ready && room.p1.bet === room.p2.bet) {
                room.gameState = 'playing';
              }

              const roomSummary = { 
                id: room.id, 
                p1: { ...room.p1, ws: undefined }, 
                p2: room.p2 ? { ...room.p2, ws: undefined } : null, 
                gameState: room.gameState 
              };

              room.p1.ws.send(JSON.stringify({ type: 'room_updated', room: roomSummary }));
              room.p2?.ws.send(JSON.stringify({ type: 'room_updated', room: roomSummary }));
            }
          }

          else if (data.type === 'sync' && currentRoom) {
            const room = rooms.get(currentRoom);
            if (!room) return;
            const other = room.p1.id === playerId ? room.p2 : room.p1;
            if (other?.ws) {
              other.ws.send(JSON.stringify({ type: 'sync', state: data.state }));
            }
          }

        } catch (e) {
          console.error("Multiplayer WS error:", e);
        }
      });

      clientWs.on("close", () => {
        if (currentRoom) {
          const room = rooms.get(currentRoom);
          if (room) {
            const other = room.p1.id === playerId ? room.p2 : room.p1;
            if (other?.ws) {
              other.ws.send(JSON.stringify({ type: 'player_disconnected' }));
            }
            rooms.delete(currentRoom);
          }
        }
      });
    }
  });

  server.on('upgrade', (request, socket, head) => {
    const pathname = new URL(request.url || '', `http://${request.headers.host}`).pathname;

    if (pathname === '/ws/multiplayer') {
      wss.handleUpgrade(request, socket, head, (ws) => {
        wss.emit('connection', ws, request);
      });
    } else {
      socket.destroy();
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    app.get('/@vite/client', (_req, res) => {
      res.type('application/javascript').send(`
// No-WebSocket Vite client stub to prevent blocked port-24678 WebSocket errors in proxy preview
export class ErrorOverlay {
  constructor() {}
}
export function createHotContext() {
  return {
    data: {},
    accept() {},
    acceptExports() {},
    dispose() {},
    prune() {},
    decline() {},
    invalidate() {},
    on() {},
    off() {},
    send() {},
  };
}
export function injectQuery(url) {
  return url;
}
const sheetsMap = new Map();
export function updateStyle(id, content) {
  if (typeof document === 'undefined' || !document.head) return;
  let style = sheetsMap.get(id);
  if (!style) {
    style = document.createElement('style');
    style.setAttribute('type', 'text/css');
    style.setAttribute('data-vite-dev-id', id);
    style.textContent = content;
    document.head.appendChild(style);
  } else {
    style.textContent = content;
  }
  sheetsMap.set(id, style);
}
export function removeStyle(id) {
  const style = sheetsMap.get(id);
  if (style && style.parentNode) {
    style.parentNode.removeChild(style);
    sheetsMap.delete(id);
  }
}
`);
    });

    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
        watch: {
          ignored: ['**/leaderboard_data.json'],
        },
      },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    // SPA fallback: Express 5 no longer accepts the bare '*' pattern,
    // so use a catch-all middleware instead.
    app.use((_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  // Final error handler: never leak stack traces or internal messages.
  app.use((err: any, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
    console.error("Request error:", err?.message || err);
    if (res.headersSent) return;
    const status = Number(err?.status) || 500;
    res.status(status).json({ error: status >= 500 ? "Internal server error" : "Bad request" });
  });

  server.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
