import express from "express";
import path from "path";
import fs from "fs";
import { WebSocketServer } from "ws";
import http from "http";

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
const LEADERBOARD_FILE = path.join(DATA_DIR, "leaderboard_data.json");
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

interface LeaderboardDb {
  daily: { [date: string]: LeaderboardRecord[] };
  yesterdayChampions: { [date: string]: { userName: string; score: number; date: string; skinId: string; station: string } };
}

function loadLeaderboardDb(): LeaderboardDb {
  try {
    if (fs.existsSync(LEADERBOARD_FILE)) {
      const data = fs.readFileSync(LEADERBOARD_FILE, "utf-8");
      return JSON.parse(data);
    }
  } catch (err) {
    console.error("Error reading leaderboard file:", err);
  }
  return { daily: {}, yesterdayChampions: {} };
}

function saveLeaderboardDb(db: LeaderboardDb) {
  try {
    fs.writeFileSync(LEADERBOARD_FILE, JSON.stringify(db, null, 2), "utf-8");
  } catch (err) {
    console.error("Error saving leaderboard file:", err);
  }
}

const leaderboardDb = loadLeaderboardDb();

async function startServer() {
  const app = express();
  const PORT = Number(process.env.PORT) || 3000;
  const server = http.createServer(app);

  app.use(express.json({ limit: '10mb' }));

  // Daily Global Leaderboard Endpoints
  app.get("/api/leaderboard/daily", (req, res) => {
    try {
      const today = getTodayUtcString();
      const yesterday = getYesterdayUtcString();
      const reqDate = (req.query.date as string) || today;
      const playerId = req.query.playerId as string | undefined;
      const userName = (req.query.userName as string | undefined)?.trim();

      if (!leaderboardDb.daily[reqDate]) {
        leaderboardDb.daily[reqDate] = generateSeedEntries(reqDate);
        saveLeaderboardDb(leaderboardDb);
      }

      let yesterdayChamp = leaderboardDb.yesterdayChampions[yesterday];
      if (!yesterdayChamp) {
        yesterdayChamp = {
          userName: "STELLAR_PHOENIX",
          score: 15420,
          date: yesterday,
          skinId: "purple",
          station: "ORBITAL-7"
        };
        leaderboardDb.yesterdayChampions[yesterday] = yesterdayChamp;
        saveLeaderboardDb(leaderboardDb);
      }

      const allEntries = [...leaderboardDb.daily[reqDate]];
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
      res.status(500).json({ error: e.message });
    }
  });

  app.post("/api/leaderboard/submit", (req, res) => {
    try {
      const { playerId, userName, score, difficulty, skinId, weaponId } = req.body;
      const cleanScore = Math.max(0, Math.floor(Number(score) || 0));
      const cleanName = (userName || "PILOT").toString().trim().slice(0, 16) || "PILOT";

      if (cleanScore <= 0) {
        return res.status(400).json({ error: "Score must be positive" });
      }

      const today = getTodayUtcString();
      if (!leaderboardDb.daily[today]) {
        leaderboardDb.daily[today] = generateSeedEntries(today);
      }

      const dayEntries = leaderboardDb.daily[today];
      const existingIdx = dayEntries.findIndex(e => 
        (playerId && e.playerId === playerId) || 
        e.userName.toUpperCase() === cleanName.toUpperCase()
      );

      let isNewDailyBest = false;
      const randomStation = DEFAULT_STATIONS[Math.floor(Math.random() * DEFAULT_STATIONS.length)];

      if (existingIdx >= 0) {
        const existing = dayEntries[existingIdx];
        if (cleanScore > existing.score) {
          existing.score = cleanScore;
          existing.difficulty = difficulty || existing.difficulty;
          existing.skinId = skinId || existing.skinId;
          existing.weaponId = weaponId !== undefined ? weaponId : existing.weaponId;
          existing.timestamp = Date.now();
          existing.userName = cleanName;
          isNewDailyBest = true;
        }
      } else {
        dayEntries.push({
          id: `entry-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
          playerId: playerId || undefined,
          userName: cleanName,
          score: cleanScore,
          difficulty: difficulty || "NORMAL",
          skinId: skinId || "red",
          weaponId: weaponId || null,
          timestamp: Date.now(),
          station: randomStation
        });
        isNewDailyBest = true;
      }

      // Sort descending
      dayEntries.sort((a, b) => b.score - a.score);
      saveLeaderboardDb(leaderboardDb);

      const newRank = dayEntries.findIndex(e => 
        (playerId && e.playerId === playerId) || 
        e.userName.toUpperCase() === cleanName.toUpperCase()
      ) + 1;

      res.json({
        success: true,
        rank: newRank,
        score: cleanScore,
        isNewDailyBest,
        isTop10: newRank <= 10,
        totalPilots: dayEntries.length,
        leaderRecord: dayEntries[0]?.score || cleanScore
      });
    } catch (e: any) {
      console.error("Leaderboard SUBMIT error:", e);
      res.status(500).json({ error: e.message });
    }
  });

  // Archive / Past days
  app.get("/api/leaderboard/history", (req, res) => {
    try {
      const dates = Object.keys(leaderboardDb.daily).sort().reverse();
      const history = dates.map(d => {
        const entries = [...leaderboardDb.daily[d]].sort((a, b) => b.score - a.score);
        return {
          date: d,
          winner: entries[0] || null,
          totalEntries: entries.length,
          top3: entries.slice(0, 3)
        };
      });
      res.json({ history });
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  // WebSocket for Multiplayer
  const wss = new WebSocketServer({ noServer: true });
  const rooms = new Map<string, any>();

  wss.on("connection", async (clientWs, request) => {
    const pathname = new URL(request.url || '', `http://${request.headers.host}`).pathname;

    if (pathname === '/ws/multiplayer') {
      let currentRoom: string | null = null;
      let playerId: string | null = null;

      clientWs.on("message", (message) => {
        try {
          const data = JSON.parse(message.toString());
          
          if (data.type === 'create_room') {
            let roomId;
            do {
              roomId = Math.random().toString(36).substring(2, 6).toUpperCase();
            } while (rooms.has(roomId));
            
            playerId = Math.random().toString(36).substring(2, 9);
            const room = {
              id: roomId,
              p1: { id: playerId, name: data.name, coins: data.coins || 0, skinId: data.skinId, weaponId: data.weaponId, ready: false, bet: 0, ws: clientWs },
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
            const room = rooms.get(data.roomId);
            if (room && !room.p2) {
              playerId = Math.random().toString(36).substring(2, 9);
              room.p2 = { id: playerId, name: data.name, coins: data.coins || 0, skinId: data.skinId, weaponId: data.weaponId, ready: false, bet: 0, ws: clientWs };
              currentRoom = data.roomId;
              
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
                if (data.bet > p.coins) {
                  clientWs.send(JSON.stringify({ type: 'error', message: 'Insufficient coins for this stake.' }));
                  return;
                }
                if (other && data.bet > other.coins) {
                  clientWs.send(JSON.stringify({ type: 'error', message: 'Rival has insufficient coins for this stake.' }));
                  return;
                }
                p.bet = data.bet;
              }

              p.ready = data.ready ?? p.ready;
              p.skinId = data.skinId ?? p.skinId;
              p.weaponId = data.weaponId ?? p.weaponId;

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

  server.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
