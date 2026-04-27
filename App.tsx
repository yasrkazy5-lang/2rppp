import { useState, useEffect, useRef, useCallback } from "react";

// ============================================================
// TYPES
// ============================================================
interface Player {
  id: string;
  name: string;
  countryName: string;
  flag: string;
  region: string;
  resources: { gold: number; oil: number; iron: number; food: number; tech: number };
  military: { [key: string]: number };
  power: number;
  allianceId: string | null;
  wars: string[];
  territories: string[];
  online: boolean;
  joinedAt: number;
  attacks: number;
  wins: number;
  losses: number;
}

interface Alliance {
  id: string;
  name: string;
  leaderId: string;
  members: string[];
  totalPower: number;
  memberCount: number;
}

interface War {
  id: string;
  attackerId: string;
  defenderId: string;
  attackerName: string;
  defenderName: string;
  attackPower: number;
  defensePower: number;
  winner: string;
  loser: string;
  loot: { gold: number; oil: number };
  timestamp: number;
}

interface ChatMessage {
  id: number;
  playerId: string;
  playerName: string;
  countryName: string;
  flag: string;
  message: string;
  timestamp: number;
}

interface Weapon {
  id: string;
  name: string;
  emoji: string;
  attack: number;
  defense: number;
  cost: number;
  type: string;
}

type Tab = "map" | "military" | "alliance" | "wars" | "chat" | "leaderboard" | "resources";
type Modal = null | "attack" | "createAlliance" | "joinAlliance" | "warResult";

// ============================================================
// HELPERS
// ============================================================
const WEAPONS: Weapon[] = [
  { id: "w1", name: "مشاة", emoji: "🪖", attack: 10, defense: 5, cost: 100, type: "land" },
  { id: "w2", name: "دبابة", emoji: "🚗", attack: 40, defense: 30, cost: 500, type: "land" },
  { id: "w3", name: "طائرة حربية", emoji: "✈️", attack: 80, defense: 20, cost: 1200, type: "air" },
  { id: "w4", name: "سفينة حربية", emoji: "🚢", attack: 60, defense: 50, cost: 1000, type: "sea" },
  { id: "w5", name: "صاروخ", emoji: "🚀", attack: 200, defense: 0, cost: 3000, type: "nuclear" },
  { id: "w6", name: "مدفعية", emoji: "💣", attack: 35, defense: 10, cost: 400, type: "land" },
  { id: "w7", name: "غواصة", emoji: "🌊", attack: 90, defense: 40, cost: 2000, type: "sea" },
  { id: "w8", name: "قاذفة قنابل", emoji: "💥", attack: 120, defense: 15, cost: 2500, type: "air" },
  { id: "w9", name: "مروحية", emoji: "🚁", attack: 55, defense: 25, cost: 800, type: "air" },
  { id: "w10", name: "قنبلة نووية", emoji: "☢️", attack: 999, defense: 0, cost: 50000, type: "nuclear" },
];

const WEAPON_KEYS = ["infantry", "tank", "jet", "warship", "missile", "artillery", "submarine", "bomber", "helicopter", "nuclear"];
const WEAPON_EMOJIS: { [k: string]: string } = {
  infantry: "🪖", tank: "🚗", jet: "✈️", warship: "🚢", missile: "🚀",
  artillery: "💣", submarine: "🌊", bomber: "💥", helicopter: "🚁", nuclear: "☢️"
};
const WEAPON_NAMES: { [k: string]: string } = {
  infantry: "مشاة", tank: "دبابة", jet: "طائرة", warship: "سفينة", missile: "صاروخ",
  artillery: "مدفعية", submarine: "غواصة", bomber: "قاذفة", helicopter: "مروحية", nuclear: "نووي"
};

const FLAGS = ["🇸🇦", "🇺🇸", "🇷🇺", "🇨🇳", "🇩🇪", "🇫🇷", "🇬🇧", "🇯🇵", "🇰🇷", "🇧🇷", "🇮🇳", "🇹🇷", "🇮🇷", "🇮🇱", "🇪🇬", "🇵🇰", "🇮🇩", "🇲🇽", "🇮🇹", "🇨🇦", "🇦🇺", "🇦🇷", "🇿🇦", "🇳🇬", "🇵🇱"];

const REGIONS = [
  { id: "europe", name: "أوروبا", x: 47, y: 25, color: "#3b82f6" },
  { id: "asia", name: "آسيا", x: 67, y: 30, color: "#ef4444" },
  { id: "africa", name: "أفريقيا", x: 50, y: 55, color: "#f59e0b" },
  { id: "namerica", name: "أمريكا الشمالية", x: 20, y: 28, color: "#10b981" },
  { id: "samerica", name: "أمريكا الجنوبية", x: 28, y: 62, color: "#8b5cf6" },
  { id: "oceania", name: "أوقيانوسيا", x: 79, y: 65, color: "#ec4899" },
  { id: "middleeast", name: "الشرق الأوسط", x: 57, y: 42, color: "#f97316" },
];

const GLOBAL_EVENTS = [
  "💥 اندلعت حرب بين دولتين كبيرتين!",
  "🛢️ اكتشاف حقل نفط ضخم في المنطقة!",
  "🤝 تحالف جديد يتشكل على الساحة!",
  "📉 أزمة اقتصادية تضرب العالم!",
  "🔬 ثورة تقنية تغير موازين القوى!",
  "🌋 كارثة طبيعية تضرب أوروبا!",
  "🏛️ الأمم المتحدة تفرض عقوبات على دولة عظمى!",
  "⚔️ سباق التسلح يشتعل في آسيا!",
  "🌍 مؤتمر السلام ينهار دون اتفاق!",
  "💰 أثرى الدول تضخ استثمارات عسكرية!",
];

function calcPower(military: { [k: string]: number }) {
  const costs: { [k: string]: number } = {
    infantry: 10, tank: 40, jet: 80, warship: 60, missile: 200,
    artillery: 35, submarine: 90, bomber: 120, helicopter: 55, nuclear: 999
  };
  return WEAPON_KEYS.reduce((sum, k) => sum + (military[k] || 0) * (costs[k] || 0), 0);
}

function getRank(power: number) {
  if (power < 1000) return "مبتدئ 🔰";
  if (power < 5000) return "قوة صاعدة ⭐";
  if (power < 15000) return "قوة إقليمية 🌟";
  if (power < 50000) return "قوة عظمى 💫";
  return "إمبراطورية 👑";
}

function fmt(n: number) {
  if (n >= 1000000) return (n / 1000000).toFixed(1) + "M";
  if (n >= 1000) return (n / 1000).toFixed(1) + "K";
  return n.toString();
}

function randomBotName() {
  const names = ["ثاندر", "نسر العرب", "الأسد", "فينيكس", "تيتان", "دراغون", "ستورم", "فالكون", "جاغوار", "وولف", "كوبرا", "شاهين"];
  const countries = ["المملكة الحديدية", "إمبراطورية الشمال", "جمهورية النار", "اتحاد الصحراء", "مملكة البحر", "دولة العواصف", "قوة الشرق", "أمة المحارب", "إمبراطورية الذهب", "جمهورية القوة"];
  return { name: names[Math.floor(Math.random() * names.length)], country: countries[Math.floor(Math.random() * countries.length)] };
}

// ============================================================
// MAIN APP
// ============================================================
export default function App() {
  const [phase, setPhase] = useState<"intro" | "setup" | "game">("intro");
  const [tab, setTab] = useState<Tab>("map");
  const [modal, setModal] = useState<Modal>(null);

  // Player
  const [playerName, setPlayerName] = useState("");
  const [countryName, setCountryName] = useState("");
  const [selectedFlag, setSelectedFlag] = useState("🇸🇦");
  const [selectedRegion, setSelectedRegion] = useState("middleeast");
  const [player, setPlayer] = useState<Player | null>(null);

  // Game State
  const [allPlayers, setAllPlayers] = useState<Player[]>([]);
  const [alliances, setAlliances] = useState<Alliance[]>([]);
  const [wars, setWars] = useState<War[]>([]);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [chatInput, setChatInput] = useState("");
  const [notification, setNotification] = useState<string | null>(null);
  const [warResult, setWarResult] = useState<War | null>(null);
  const [selectedTarget, setSelectedTarget] = useState<Player | null>(null);
  const [allianceNameInput, setAllianceNameInput] = useState("");
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const [_selectedAlliance, _setSelectedAlliance] = useState<Alliance | null>(null);
  const [buyQty, setBuyQty] = useState<{ [k: string]: number }>({});
  const [globalEvent, setGlobalEvent] = useState<string | null>(null);
  const [mapZoom, setMapZoom] = useState(1);
  const [timer, setTimer] = useState(0);
  const [attackCooldown, setAttackCooldown] = useState(0);

  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const eventRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const botRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const incomeRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const chatBottom = useRef<HTMLDivElement>(null);

  const showNotif = useCallback((msg: string) => {
    setNotification(msg);
    setTimeout(() => setNotification(null), 3500);
  }, []);

  // Generate bots
  function generateBots(): Player[] {
    const bots: Player[] = [];
    for (let i = 0; i < 12; i++) {
      const { name, country } = randomBotName();
      const region = REGIONS[Math.floor(Math.random() * REGIONS.length)].id;
      const military: { [k: string]: number } = {};
      WEAPON_KEYS.forEach(k => { military[k] = Math.floor(Math.random() * 20); });
      military.infantry = Math.floor(Math.random() * 100) + 10;
      const bot: Player = {
        id: "bot_" + i + "_" + Math.random().toString(36).substr(2, 5),
        name,
        countryName: country,
        flag: FLAGS[Math.floor(Math.random() * FLAGS.length)],
        region,
        resources: {
          gold: Math.floor(Math.random() * 10000) + 2000,
          oil: Math.floor(Math.random() * 8000) + 1000,
          iron: Math.floor(Math.random() * 6000) + 500,
          food: Math.floor(Math.random() * 7000) + 1000,
          tech: Math.floor(Math.random() * 3000) + 200,
        },
        military,
        power: 0,
        allianceId: null,
        wars: [],
        territories: [region],
        online: Math.random() > 0.3,
        joinedAt: Date.now() - Math.floor(Math.random() * 86400000),
        attacks: Math.floor(Math.random() * 20),
        wins: Math.floor(Math.random() * 15),
        losses: Math.floor(Math.random() * 10),
      };
      bot.power = calcPower(bot.military);
      bots.push(bot);
    }
    return bots;
  }

  // Start Game
  function startGame() {
    if (!playerName.trim() || !countryName.trim()) return;
    const military: { [k: string]: number } = {
      infantry: 50, tank: 5, jet: 2, warship: 1, missile: 0,
      artillery: 10, submarine: 0, bomber: 0, helicopter: 3, nuclear: 0
    };
    const newPlayer: Player = {
      id: "player_main_" + Date.now(),
      name: playerName.trim(),
      countryName: countryName.trim(),
      flag: selectedFlag,
      region: selectedRegion,
      resources: { gold: 5000, oil: 3000, iron: 2000, food: 4000, tech: 1000 },
      military,
      power: calcPower(military),
      allianceId: null,
      wars: [],
      territories: [selectedRegion],
      online: true,
      joinedAt: Date.now(),
      attacks: 0,
      wins: 0,
      losses: 0,
    };
    const bots = generateBots();
    setPlayer(newPlayer);
    setAllPlayers([newPlayer, ...bots]);
    setPhase("game");
    setTab("map");

    // Bot alliances
    const botAlliance: Alliance = {
      id: "alliance_bots_" + Date.now(),
      name: "حلف الصقور",
      leaderId: bots[0].id,
      members: [bots[0].id, bots[1].id, bots[2].id],
      totalPower: calcPower(bots[0].military) + calcPower(bots[1].military) + calcPower(bots[2].military),
      memberCount: 3,
    };
    bots[0].allianceId = botAlliance.id;
    bots[1].allianceId = botAlliance.id;
    bots[2].allianceId = botAlliance.id;
    setAlliances([botAlliance]);

    // Initial chat
    const initChats: ChatMessage[] = bots.slice(0, 3).map((b, i) => ({
      id: Date.now() + i,
      playerId: b.id,
      playerName: b.name,
      countryName: b.countryName,
      flag: b.flag,
      message: ["مرحباً بالجميع! 🌍", "من يريد التحالف معي؟ 🤝", "العالم على أعتاب حرب كبرى! ⚔️"][i],
      timestamp: Date.now() - (3 - i) * 60000,
    }));
    setChatMessages(initChats);

    showNotif(`🎮 مرحباً ${playerName}! لعبتك بدأت. قيادة ${countryName} بيدك!`);
  }

  // Income ticker
  useEffect(() => {
    if (phase !== "game" || !player) return;
    incomeRef.current = setInterval(() => {
      setPlayer(prev => {
        if (!prev) return prev;
        return {
          ...prev,
          resources: {
            gold: prev.resources.gold + 180,
            oil: prev.resources.oil + 90,
            iron: prev.resources.iron + 70,
            food: prev.resources.food + 120,
            tech: prev.resources.tech + 40,
          }
        };
      });
    }, 5000);
    return () => { if (incomeRef.current) clearInterval(incomeRef.current); };
  }, [phase]);

  // Timer
  useEffect(() => {
    if (phase !== "game") return;
    timerRef.current = setInterval(() => setTimer(t => t + 1), 1000);
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, [phase]);

  // Attack cooldown
  useEffect(() => {
    if (attackCooldown <= 0) return;
    const t = setTimeout(() => setAttackCooldown(c => Math.max(0, c - 1)), 1000);
    return () => clearTimeout(t);
  }, [attackCooldown]);

  // Global events
  useEffect(() => {
    if (phase !== "game") return;
    eventRef.current = setInterval(() => {
      const ev = GLOBAL_EVENTS[Math.floor(Math.random() * GLOBAL_EVENTS.length)];
      setGlobalEvent(ev);
      setTimeout(() => setGlobalEvent(null), 5000);
    }, 20000);
    return () => { if (eventRef.current) clearInterval(eventRef.current); };
  }, [phase]);

  // Bot activity
  useEffect(() => {
    if (phase !== "game") return;
    botRef.current = setInterval(() => {
      setAllPlayers(prev => {
        const updated = [...prev];
        const bots = updated.filter(p => p.id.startsWith("bot_"));
        if (bots.length < 2) return prev;
        const bot = bots[Math.floor(Math.random() * bots.length)];
        const target = bots[Math.floor(Math.random() * bots.length)];
        if (bot.id === target.id) return prev;
        // Bot buys weapons
        const idx = updated.findIndex(p => p.id === bot.id);
        if (idx !== -1 && updated[idx].resources.gold > 500) {
          updated[idx] = {
            ...updated[idx],
            resources: { ...updated[idx].resources, gold: updated[idx].resources.gold + 150, oil: updated[idx].resources.oil + 80 },
            military: { ...updated[idx].military, infantry: (updated[idx].military.infantry || 0) + Math.floor(Math.random() * 5) },
          };
          updated[idx].power = calcPower(updated[idx].military);
        }
        return updated;
      });
    }, 8000);
    return () => { if (botRef.current) clearInterval(botRef.current); };
  }, [phase]);

  // Scroll chat
  useEffect(() => {
    chatBottom.current?.scrollIntoView({ behavior: "smooth" });
  }, [chatMessages]);

  // ---- ACTIONS ----
  function buyWeapon(weaponId: string) {
    if (!player) return;
    const w = WEAPONS.find(x => x.id === weaponId);
    if (!w) return;
    const qty = buyQty[weaponId] || 1;
    const totalCost = w.cost * qty;
    if (player.resources.gold < totalCost) { showNotif("❌ ذهب غير كافٍ!"); return; }
    const keyMap: { [k: string]: string } = {
      w1: "infantry", w2: "tank", w3: "jet", w4: "warship", w5: "missile",
      w6: "artillery", w7: "submarine", w8: "bomber", w9: "helicopter", w10: "nuclear"
    };
    const key = keyMap[weaponId];
    const newMilitary = { ...player.military, [key]: (player.military[key] || 0) + qty };
    const newPlayer = {
      ...player,
      resources: { ...player.resources, gold: player.resources.gold - totalCost },
      military: newMilitary,
      power: calcPower(newMilitary),
    };
    setPlayer(newPlayer);
    setAllPlayers(prev => prev.map(p => p.id === player.id ? newPlayer : p));
    showNotif(`✅ اشتريت ${qty} ${w.name} ${w.emoji} بـ ${fmt(totalCost)} ذهب!`);
  }

  function declareWar(target: Player) {
    if (!player) return;
    if (attackCooldown > 0) { showNotif(`⏳ انتظر ${attackCooldown} ثانية قبل الهجوم التالي!`); return; }
    if (target.id === player.id) { showNotif("❌ لا يمكنك مهاجمة نفسك!"); return; }

    const attackPower = player.power + Math.random() * 500 - 250;
    const defensePower = target.power + Math.random() * 500 - 250;
    const attackerWins = attackPower > defensePower;

    const goldLoot = Math.floor(target.resources.gold * 0.2);
    const oilLoot = Math.floor(target.resources.oil * 0.15);

    const warRec: War = {
      id: "war_" + Date.now(),
      attackerId: player.id,
      defenderId: target.id,
      attackerName: player.countryName,
      defenderName: target.countryName,
      attackPower: Math.floor(attackPower),
      defensePower: Math.floor(defensePower),
      winner: attackerWins ? player.id : target.id,
      loser: attackerWins ? target.id : player.id,
      loot: { gold: attackerWins ? goldLoot : 0, oil: attackerWins ? oilLoot : 0 },
      timestamp: Date.now(),
    };

    let updatedPlayer = { ...player, attacks: player.attacks + 1 };
    let updatedTarget = { ...target };

    if (attackerWins) {
      updatedPlayer.resources = {
        ...updatedPlayer.resources,
        gold: updatedPlayer.resources.gold + goldLoot,
        oil: updatedPlayer.resources.oil + oilLoot,
      };
      updatedPlayer.wins = (updatedPlayer.wins || 0) + 1;
      updatedTarget.resources = {
        ...updatedTarget.resources,
        gold: Math.max(0, updatedTarget.resources.gold - goldLoot),
        oil: Math.max(0, updatedTarget.resources.oil - oilLoot),
      };
      updatedTarget.losses = (updatedTarget.losses || 0) + 1;
    } else {
      updatedPlayer.losses = (updatedPlayer.losses || 0) + 1;
      updatedTarget.wins = (updatedTarget.wins || 0) + 1;
    }

    setPlayer(updatedPlayer);
    setAllPlayers(prev => prev.map(p => {
      if (p.id === player.id) return updatedPlayer;
      if (p.id === target.id) return updatedTarget;
      return p;
    }));
    setWars(prev => [warRec, ...prev]);
    setWarResult(warRec);
    setModal("warResult");
    setAttackCooldown(30);

    // Bot chat reaction
    const reactors = allPlayers.filter(p => p.id.startsWith("bot_")).slice(0, 2);
    const reactions = [
      `⚔️ المعركة بين ${player.countryName} و ${target.countryName} تشتعل!`,
      `👀 كل العيون على الحرب الدائرة الآن!`,
      `💥 الضربة كانت قوية! ${attackerWins ? player.countryName : target.countryName} تنتصر!`,
    ];
    reactors.forEach((bot, i) => {
      setTimeout(() => {
        setChatMessages(prev => [{
          id: Date.now() + i,
          playerId: bot.id,
          playerName: bot.name,
          countryName: bot.countryName,
          flag: bot.flag,
          message: reactions[i % reactions.length],
          timestamp: Date.now(),
        }, ...prev].slice(0, 50));
      }, (i + 1) * 1500);
    });
  }

  function sendChat() {
    if (!player || !chatInput.trim()) return;
    const msg: ChatMessage = {
      id: Date.now(),
      playerId: player.id,
      playerName: player.name,
      countryName: player.countryName,
      flag: player.flag,
      message: chatInput.trim(),
      timestamp: Date.now(),
    };
    setChatMessages(prev => [msg, ...prev].slice(0, 50));
    setChatInput("");
  }

  function createAlliance() {
    if (!player || !allianceNameInput.trim()) return;
    if (player.allianceId) { showNotif("❌ أنت بالفعل في تحالف!"); return; }
    const newAlliance: Alliance = {
      id: "alliance_" + Date.now(),
      name: allianceNameInput.trim(),
      leaderId: player.id,
      members: [player.id],
      totalPower: player.power,
      memberCount: 1,
    };
    const updatedPlayer = { ...player, allianceId: newAlliance.id };
    setPlayer(updatedPlayer);
    setAllPlayers(prev => prev.map(p => p.id === player.id ? updatedPlayer : p));
    setAlliances(prev => [...prev, newAlliance]);
    setAllianceNameInput("");
    setModal(null);
    showNotif(`🤝 تم إنشاء تحالف "${newAlliance.name}" بنجاح!`);
  }

  function joinAlliance(alliance: Alliance) {
    if (!player) return;
    if (player.allianceId) { showNotif("❌ أنت بالفعل في تحالف! اخرج منه أولاً."); return; }
    const updatedPlayer = { ...player, allianceId: alliance.id };
    setPlayer(updatedPlayer);
    setAllPlayers(prev => prev.map(p => p.id === player.id ? updatedPlayer : p));
    setAlliances(prev => prev.map(a => a.id === alliance.id ? {
      ...a,
      members: [...a.members, player.id],
      memberCount: a.memberCount + 1,
      totalPower: a.totalPower + player.power,
    } : a));
    setModal(null);
    showNotif(`🤝 انضممت إلى تحالف "${alliance.name}"!`);
  }

  function leaveAlliance() {
    if (!player || !player.allianceId) return;
    const alId = player.allianceId;
    const updatedPlayer = { ...player, allianceId: null };
    setPlayer(updatedPlayer);
    setAllPlayers(prev => prev.map(p => p.id === player.id ? updatedPlayer : p));
    setAlliances(prev => prev.map(a => a.id === alId ? {
      ...a,
      members: a.members.filter(m => m !== player.id),
      memberCount: a.memberCount - 1,
      totalPower: Math.max(0, a.totalPower - player.power),
    } : a).filter(a => a.memberCount > 0));
    showNotif("👋 خرجت من التحالف.");
  }

  const formatTime = (s: number) => {
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    const sec = s % 60;
    return `${h.toString().padStart(2, "0")}:${m.toString().padStart(2, "0")}:${sec.toString().padStart(2, "0")}`;
  };

  // ============================================================
  // RENDER
  // ============================================================

  if (phase === "intro") {
    return (
      <div className="min-h-screen bg-gray-950 flex items-center justify-center relative overflow-hidden" dir="rtl">
        {/* Animated stars */}
        <div className="absolute inset-0 overflow-hidden">
          {Array.from({ length: 60 }).map((_, i) => (
            <div key={i} className="absolute rounded-full bg-white" style={{
              width: Math.random() * 3 + 1 + "px", height: Math.random() * 3 + 1 + "px",
              left: Math.random() * 100 + "%", top: Math.random() * 100 + "%",
              opacity: Math.random() * 0.7 + 0.1,
              animation: `pulse ${Math.random() * 3 + 2}s ease-in-out infinite`,
            }} />
          ))}
        </div>
        <div className="relative z-10 text-center px-6 max-w-2xl mx-auto">
          <div className="text-8xl mb-4 animate-bounce">🌍</div>
          <h1 className="text-5xl md:text-7xl font-black text-transparent bg-clip-text bg-gradient-to-r from-red-500 via-yellow-400 to-orange-500 mb-4">
            WORLD WAR
          </h1>
          <h2 className="text-2xl md:text-3xl font-bold text-white mb-2">لعبة الحرب العالمية</h2>
          <p className="text-gray-400 text-lg mb-8 leading-relaxed">
            ابنِ دولتك، جنّد جيشك، كوّن تحالفات، وسيطر على العالم!<br />
            عالم مفتوح • حروب حقيقية • تحالفات استراتيجية
          </p>
          <div className="flex flex-wrap justify-center gap-4 mb-8 text-sm">
            {["🗺️ خريطة عالمية", "⚔️ حروب مباشرة", "🤝 تحالفات", "🪖 10 أسلحة", "💬 دردشة", "🏆 ترتيب"].map(f => (
              <span key={f} className="bg-gray-800 border border-gray-600 rounded-full px-4 py-2 text-gray-300">{f}</span>
            ))}
          </div>
          <button
            onClick={() => setPhase("setup")}
            className="bg-gradient-to-r from-red-600 to-orange-500 hover:from-red-500 hover:to-orange-400 text-white font-black text-xl px-12 py-4 rounded-2xl shadow-2xl transform hover:scale-105 transition-all duration-200"
          >
            ابدأ الفتح! ⚔️
          </button>
        </div>
      </div>
    );
  }

  if (phase === "setup") {
    return (
      <div className="min-h-screen bg-gray-950 flex items-center justify-center p-4" dir="rtl">
        <div className="bg-gray-900 border border-gray-700 rounded-3xl p-8 max-w-xl w-full shadow-2xl">
          <div className="text-center mb-8">
            <div className="text-5xl mb-3">🏛️</div>
            <h2 className="text-3xl font-black text-white">أنشئ دولتك</h2>
            <p className="text-gray-400 mt-2">صمّم دولتك وابدأ رحلة الهيمنة</p>
          </div>
          <div className="space-y-5">
            <div>
              <label className="text-gray-300 font-bold mb-2 block">👤 اسم القائد</label>
              <input
                className="w-full bg-gray-800 border border-gray-600 rounded-xl px-4 py-3 text-white focus:border-orange-500 focus:outline-none"
                placeholder="أدخل اسم القائد..."
                value={playerName}
                onChange={e => setPlayerName(e.target.value)}
              />
            </div>
            <div>
              <label className="text-gray-300 font-bold mb-2 block">🏴 اسم الدولة</label>
              <input
                className="w-full bg-gray-800 border border-gray-600 rounded-xl px-4 py-3 text-white focus:border-orange-500 focus:outline-none"
                placeholder="اسم دولتك في التاريخ..."
                value={countryName}
                onChange={e => setCountryName(e.target.value)}
              />
            </div>
            <div>
              <label className="text-gray-300 font-bold mb-2 block">🚩 علم دولتك</label>
              <div className="grid grid-cols-8 gap-2">
                {FLAGS.map(f => (
                  <button key={f} onClick={() => setSelectedFlag(f)}
                    className={`text-2xl p-2 rounded-lg transition-all ${selectedFlag === f ? "bg-orange-600 scale-110" : "bg-gray-800 hover:bg-gray-700"}`}>
                    {f}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="text-gray-300 font-bold mb-2 block">🗺️ المنطقة الجغرافية</label>
              <div className="grid grid-cols-2 gap-2">
                {REGIONS.map(r => (
                  <button key={r.id} onClick={() => setSelectedRegion(r.id)}
                    className={`p-3 rounded-xl font-bold transition-all text-sm ${selectedRegion === r.id ? "text-white scale-105" : "bg-gray-800 text-gray-300 hover:bg-gray-700"}`}
                    style={selectedRegion === r.id ? { background: r.color } : {}}>
                    {r.name}
                  </button>
                ))}
              </div>
            </div>
            <div className="bg-gray-800 rounded-xl p-4 border border-gray-600">
              <h3 className="text-gray-300 font-bold mb-3">🎁 مواردك الابتدائية</h3>
              <div className="grid grid-cols-5 gap-2 text-center text-sm">
                {[["🥇", "5,000", "ذهب"], ["🛢️", "3,000", "نفط"], ["⚙️", "2,000", "حديد"], ["🌾", "4,000", "طعام"], ["🔬", "1,000", "تقنية"]].map(([e, v, n]) => (
                  <div key={n} className="bg-gray-700 rounded-lg p-2">
                    <div className="text-xl">{e}</div>
                    <div className="text-white font-bold">{v}</div>
                    <div className="text-gray-400 text-xs">{n}</div>
                  </div>
                ))}
              </div>
            </div>
            <button
              onClick={startGame}
              disabled={!playerName.trim() || !countryName.trim()}
              className="w-full bg-gradient-to-r from-red-600 to-orange-500 hover:from-red-500 hover:to-orange-400 disabled:opacity-40 disabled:cursor-not-allowed text-white font-black text-lg py-4 rounded-xl transition-all duration-200 hover:scale-105"
            >
              🚀 أطلق الفتح!
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!player) return null;

  const myAlliance = alliances.find(a => a.id === player.allianceId);
  const leaderboard = [...allPlayers].sort((a, b) => b.power - a.power).slice(0, 15);

  // ============================================================
  // GAME UI
  // ============================================================
  return (
    <div className="min-h-screen bg-gray-950 text-white" dir="rtl">
      <style>{`
        @keyframes pulse { 0%,100%{opacity:0.2} 50%{opacity:1} }
        @keyframes slideIn { from{transform:translateY(-20px);opacity:0} to{transform:translateY(0);opacity:1} }
        @keyframes warFlash { 0%,100%{background:#1f2937} 50%{background:#7f1d1d} }
        .war-flash { animation: warFlash 0.5s ease-in-out 3; }
        .slide-in { animation: slideIn 0.3s ease-out; }
        ::-webkit-scrollbar { width:6px; } ::-webkit-scrollbar-track { background:#111827; } ::-webkit-scrollbar-thumb { background:#374151; border-radius:3px; }
      `}</style>

      {/* NOTIFICATION */}
      {notification && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 bg-gray-800 border border-orange-500 text-white px-6 py-3 rounded-2xl shadow-2xl slide-in text-center font-bold">
          {notification}
        </div>
      )}

      {/* GLOBAL EVENT BANNER */}
      {globalEvent && (
        <div className="fixed top-16 left-0 right-0 z-40 text-center">
          <div className="inline-block bg-red-900 border-2 border-red-500 text-white px-8 py-3 rounded-2xl shadow-2xl slide-in font-bold text-lg">
            🌍 حدث عالمي: {globalEvent}
          </div>
        </div>
      )}

      {/* TOP BAR */}
      <div className="bg-gray-900 border-b border-gray-700 sticky top-0 z-30">
        <div className="flex items-center justify-between px-4 py-2">
          <div className="flex items-center gap-2">
            <span className="text-2xl">🌍</span>
            <span className="font-black text-orange-400 text-lg hidden sm:block">WORLD WAR</span>
          </div>
          {/* Player info */}
          <div className="flex items-center gap-3">
            <div className="text-center hidden md:block">
              <div className="text-xs text-gray-400">وقت اللعب</div>
              <div className="text-green-400 font-mono text-sm">{formatTime(timer)}</div>
            </div>
            <div className="bg-gray-800 rounded-xl px-3 py-2 flex items-center gap-2">
              <span className="text-xl">{player.flag}</span>
              <div>
                <div className="text-white font-bold text-sm">{player.countryName}</div>
                <div className="text-gray-400 text-xs">{getRank(player.power)}</div>
              </div>
            </div>
            <div className="bg-yellow-900/50 border border-yellow-600 rounded-xl px-3 py-2 text-center">
              <div className="text-yellow-400 font-black">{fmt(player.power)}</div>
              <div className="text-gray-400 text-xs">قوة عسكرية</div>
            </div>
          </div>
        </div>

        {/* Resources bar */}
        <div className="flex items-center gap-2 px-4 py-2 bg-gray-950/50 overflow-x-auto">
          {[
            { e: "🥇", v: player.resources.gold, n: "ذهب", c: "text-yellow-400" },
            { e: "🛢️", v: player.resources.oil, n: "نفط", c: "text-blue-400" },
            { e: "⚙️", v: player.resources.iron, n: "حديد", c: "text-gray-300" },
            { e: "🌾", v: player.resources.food, n: "طعام", c: "text-green-400" },
            { e: "🔬", v: player.resources.tech, n: "تقنية", c: "text-purple-400" },
          ].map(({ e, v, n, c }) => (
            <div key={n} className="flex items-center gap-1 bg-gray-800 rounded-lg px-3 py-1 flex-shrink-0">
              <span>{e}</span>
              <span className={`font-bold text-sm ${c}`}>{fmt(v)}</span>
              <span className="text-gray-500 text-xs hidden sm:block">{n}</span>
            </div>
          ))}
          <div className="flex items-center gap-1 bg-gray-800 rounded-lg px-3 py-1 flex-shrink-0 text-xs text-green-400">
            ⬆️ +دخل/5ث
          </div>
        </div>

        {/* NAV TABS */}
        <div className="flex overflow-x-auto">
          {([
            { id: "map", label: "🗺️ الخريطة" },
            { id: "military", label: "⚔️ الجيش" },
            { id: "resources", label: "💰 الموارد" },
            { id: "alliance", label: "🤝 التحالفات" },
            { id: "wars", label: "💥 الحروب" },
            { id: "chat", label: "💬 الدردشة" },
            { id: "leaderboard", label: "🏆 الترتيب" },
          ] as { id: Tab; label: string }[]).map(t => (
            <button key={t.id} onClick={() => setTab(t.id)}
              className={`px-4 py-3 text-sm font-bold flex-shrink-0 border-b-2 transition-colors ${tab === t.id ? "border-orange-500 text-orange-400 bg-orange-950/20" : "border-transparent text-gray-400 hover:text-white"}`}>
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* MAIN CONTENT */}
      <div className="max-w-6xl mx-auto p-4">

        {/* ===== MAP TAB ===== */}
        {tab === "map" && (
          <div>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-2xl font-black text-white">🗺️ خريطة العالم</h2>
              <div className="flex gap-2">
                <button onClick={() => setMapZoom(z => Math.min(2, z + 0.2))} className="bg-gray-700 hover:bg-gray-600 px-3 py-1 rounded-lg">🔍+</button>
                <button onClick={() => setMapZoom(z => Math.max(0.6, z - 0.2))} className="bg-gray-700 hover:bg-gray-600 px-3 py-1 rounded-lg">🔍-</button>
                <button onClick={() => setMapZoom(1)} className="bg-gray-700 hover:bg-gray-600 px-3 py-1 rounded-lg text-sm">إعادة ضبط</button>
              </div>
            </div>

            {/* World Map */}
            <div className="bg-gradient-to-b from-blue-950 via-blue-900 to-blue-950 rounded-2xl border border-gray-700 overflow-hidden relative" style={{ height: "400px" }}>
              <div style={{ transform: `scale(${mapZoom})`, transformOrigin: "center", transition: "transform 0.3s", width: "100%", height: "100%", position: "relative" }}>
                {/* Ocean texture */}
                <div className="absolute inset-0 opacity-10">
                  {Array.from({ length: 20 }).map((_, i) => (
                    <div key={i} className="absolute border border-blue-400 rounded-full" style={{
                      width: Math.random() * 200 + 50 + "px", height: Math.random() * 100 + 30 + "px",
                      left: Math.random() * 100 + "%", top: Math.random() * 100 + "%", opacity: 0.3
                    }} />
                  ))}
                </div>
                {/* Regions */}
                {REGIONS.map(region => {
                  const playersHere = allPlayers.filter(p => p.region === region.id);
                  const isMyRegion = player.region === region.id;
                  return (
                    <div key={region.id} className="absolute" style={{ left: region.x + "%", top: region.y + "%" }}>
                      <div className={`rounded-xl p-3 min-w-max border-2 shadow-lg cursor-pointer transition-all hover:scale-105 ${isMyRegion ? "border-orange-400 shadow-orange-500/30" : "border-gray-600"}`}
                        style={{ background: region.color + "33", borderColor: isMyRegion ? "#f97316" : region.color }}>
                        <div className="text-center">
                          <div className="font-black text-sm text-white">{region.name}</div>
                          <div className="text-xs text-gray-300">{playersHere.length} دول</div>
                          <div className="flex justify-center gap-1 mt-1 flex-wrap max-w-24">
                            {playersHere.slice(0, 4).map(p => (
                              <span key={p.id} className="text-sm" title={p.countryName}>{p.flag}</span>
                            ))}
                            {playersHere.length > 4 && <span className="text-gray-400 text-xs">+{playersHere.length - 4}</span>}
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
                {/* War effects */}
                {wars.slice(0, 3).map(w => {
                  const aPlayer = allPlayers.find(p => p.id === w.attackerId);
                  const dPlayer = allPlayers.find(p => p.id === w.defenderId);
                  if (!aPlayer || !dPlayer) return null;
                  const aRegion = REGIONS.find(r => r.id === aPlayer.region);
                  if (!aRegion) return null;
                  return (
                    <div key={w.id} className="absolute text-2xl animate-bounce pointer-events-none"
                      style={{ left: aRegion.x + 5 + "%", top: aRegion.y - 5 + "%" }}>
                      💥
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Online Players */}
            <div className="mt-4">
              <h3 className="text-lg font-bold text-white mb-3">👥 الدول ({allPlayers.length})</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {allPlayers.filter(p => p.id !== player.id).map(p => {
                  const region = REGIONS.find(r => r.id === p.region);
                  return (
                    <div key={p.id} className="bg-gray-800 border border-gray-700 rounded-xl p-4 hover:border-gray-500 transition-all">
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-2">
                          <span className="text-2xl">{p.flag}</span>
                          <div>
                            <div className="font-bold text-white text-sm">{p.countryName}</div>
                            <div className="text-gray-400 text-xs">{p.name}</div>
                          </div>
                        </div>
                        <div className="flex items-center gap-1">
                          <span className={`w-2 h-2 rounded-full ${p.online ? "bg-green-400" : "bg-gray-600"}`} />
                          <span className="text-xs text-gray-400">{p.online ? "متصل" : "غائب"}</span>
                        </div>
                      </div>
                      <div className="flex items-center justify-between text-xs mb-2">
                        <span className="text-gray-400">{region?.name}</span>
                        <span className="text-yellow-400 font-bold">⚡ {fmt(p.power)}</span>
                      </div>
                      <div className="text-xs text-gray-500 mb-3">{getRank(p.power)}</div>
                      <button
                        onClick={() => { setSelectedTarget(p); setModal("attack"); }}
                        className="w-full bg-red-900 hover:bg-red-800 border border-red-700 text-red-300 py-2 rounded-lg text-xs font-bold transition-colors"
                      >
                        ⚔️ هاجم {p.flag}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* ===== MILITARY TAB ===== */}
        {tab === "military" && (
          <div>
            <h2 className="text-2xl font-black text-white mb-4">⚔️ القوة العسكرية</h2>

            {/* Stats */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
              {[
                { label: "إجمالي القوة", value: fmt(player.power), emoji: "⚡", color: "text-yellow-400" },
                { label: "الهجمات", value: player.attacks, emoji: "⚔️", color: "text-red-400" },
                { label: "الانتصارات", value: player.wins, emoji: "🏆", color: "text-green-400" },
                { label: "الخسائر", value: player.losses, emoji: "💀", color: "text-gray-400" },
              ].map(s => (
                <div key={s.label} className="bg-gray-800 border border-gray-700 rounded-xl p-4 text-center">
                  <div className="text-3xl mb-2">{s.emoji}</div>
                  <div className={`text-2xl font-black ${s.color}`}>{s.value}</div>
                  <div className="text-gray-400 text-sm">{s.label}</div>
                </div>
              ))}
            </div>

            {/* Current Army */}
            <div className="bg-gray-800 border border-gray-700 rounded-xl p-4 mb-6">
              <h3 className="text-lg font-bold text-white mb-4">🪖 جيشك الحالي</h3>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
                {WEAPON_KEYS.map(k => (
                  <div key={k} className="bg-gray-900 rounded-xl p-3 text-center border border-gray-700">
                    <div className="text-3xl mb-1">{WEAPON_EMOJIS[k]}</div>
                    <div className="text-white font-black text-xl">{player.military[k] || 0}</div>
                    <div className="text-gray-400 text-xs">{WEAPON_NAMES[k]}</div>
                  </div>
                ))}
              </div>
            </div>

            {/* Buy Weapons */}
            <h3 className="text-lg font-bold text-white mb-4">🛒 شراء الأسلحة</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {WEAPONS.map(w => {
                const qty = buyQty[w.id] || 1;
                const totalCost = w.cost * qty;
                const canAfford = player.resources.gold >= totalCost;
                const typeColors: { [k: string]: string } = {
                  land: "border-green-700 bg-green-900/20",
                  air: "border-blue-700 bg-blue-900/20",
                  sea: "border-cyan-700 bg-cyan-900/20",
                  nuclear: "border-red-700 bg-red-900/20",
                };
                return (
                  <div key={w.id} className={`border rounded-xl p-4 ${typeColors[w.type] || "border-gray-700 bg-gray-800"}`}>
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex items-center gap-3">
                        <span className="text-4xl">{w.emoji}</span>
                        <div>
                          <div className="font-black text-white">{w.name}</div>
                          <div className="text-xs text-gray-400">
                            ⚔️ هجوم: {w.attack} | 🛡️ دفاع: {w.defense}
                          </div>
                          <div className="text-xs text-gray-500 capitalize">{w.type === "land" ? "بري" : w.type === "air" ? "جوي" : w.type === "sea" ? "بحري" : "نووي"}</div>
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="text-yellow-400 font-black">{fmt(w.cost)} 🥇</div>
                        <div className="text-gray-400 text-xs">للوحدة</div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="flex items-center gap-1 bg-gray-900 rounded-lg flex-1">
                        <button onClick={() => setBuyQty(q => ({ ...q, [w.id]: Math.max(1, (q[w.id] || 1) - 1) }))}
                          className="bg-gray-700 hover:bg-gray-600 px-3 py-2 rounded-r-lg font-bold">-</button>
                        <span className="flex-1 text-center font-bold">{qty}</span>
                        <button onClick={() => setBuyQty(q => ({ ...q, [w.id]: (q[w.id] || 1) + 1 }))}
                          className="bg-gray-700 hover:bg-gray-600 px-3 py-2 rounded-l-lg font-bold">+</button>
                      </div>
                      <button
                        onClick={() => buyWeapon(w.id)}
                        disabled={!canAfford}
                        className={`px-4 py-2 rounded-lg font-bold text-sm transition-all ${canAfford ? "bg-orange-600 hover:bg-orange-500 text-white hover:scale-105" : "bg-gray-700 text-gray-500 cursor-not-allowed"}`}
                      >
                        شراء ({fmt(totalCost)}🥇)
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ===== RESOURCES TAB ===== */}
        {tab === "resources" && (
          <div>
            <h2 className="text-2xl font-black text-white mb-4">💰 إدارة الموارد</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
              {[
                { key: "gold", name: "الذهب", emoji: "🥇", color: "from-yellow-900 to-yellow-800", border: "border-yellow-600", text: "text-yellow-400", desc: "العملة الرئيسية لشراء الأسلحة والبنية التحتية" },
                { key: "oil", name: "النفط", emoji: "🛢️", color: "from-blue-900 to-blue-800", border: "border-blue-600", text: "text-blue-400", desc: "وقود الطائرات والسفن والآليات العسكرية" },
                { key: "iron", name: "الحديد", emoji: "⚙️", color: "from-gray-800 to-gray-700", border: "border-gray-500", text: "text-gray-300", desc: "خامة بناء الأسلحة والمركبات العسكرية" },
                { key: "food", name: "الطعام", emoji: "🌾", color: "from-green-900 to-green-800", border: "border-green-600", text: "text-green-400", desc: "إعاشة الجنود والمدنيين في دولتك" },
                { key: "tech", name: "التقنية", emoji: "🔬", color: "from-purple-900 to-purple-800", border: "border-purple-600", text: "text-purple-400", desc: "تطوير الأسلحة وتحسين الدفاعات" },
              ].map(r => {
                const val = player.resources[r.key as keyof typeof player.resources];
                const maxVal = 50000;
                const pct = Math.min(100, (val / maxVal) * 100);
                return (
                  <div key={r.key} className={`bg-gradient-to-br ${r.color} border ${r.border} rounded-2xl p-5`}>
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center gap-3">
                        <span className="text-4xl">{r.emoji}</span>
                        <div>
                          <div className={`font-black text-2xl ${r.text}`}>{fmt(val)}</div>
                          <div className="text-gray-300 font-bold">{r.name}</div>
                        </div>
                      </div>
                      <div className="text-right text-xs text-gray-400">
                        <div>+{r.key === "gold" ? 180 : r.key === "oil" ? 90 : r.key === "iron" ? 70 : r.key === "food" ? 120 : 40}/5ث</div>
                        <div className="text-green-400">دخل تلقائي</div>
                      </div>
                    </div>
                    <div className="w-full bg-gray-900 rounded-full h-2 mb-2">
                      <div className="h-2 rounded-full transition-all duration-500" style={{ width: pct + "%", background: "currentColor" }} />
                    </div>
                    <p className="text-gray-400 text-xs">{r.desc}</p>
                  </div>
                );
              })}
            </div>
            <div className="bg-gray-800 border border-gray-700 rounded-2xl p-5">
              <h3 className="text-lg font-bold text-white mb-4">📊 إحصائيات الاقتصاد</h3>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
                <div className="bg-gray-900 rounded-xl p-3">
                  <div className="text-2xl">💪</div>
                  <div className="text-yellow-400 font-black text-lg">{getRank(player.power)}</div>
                  <div className="text-gray-400 text-xs">رتبة الدولة</div>
                </div>
                <div className="bg-gray-900 rounded-xl p-3">
                  <div className="text-2xl">🏆</div>
                  <div className="text-green-400 font-black text-lg">{player.wins || 0}</div>
                  <div className="text-gray-400 text-xs">انتصارات</div>
                </div>
                <div className="bg-gray-900 rounded-xl p-3">
                  <div className="text-2xl">⚔️</div>
                  <div className="text-orange-400 font-black text-lg">{player.attacks || 0}</div>
                  <div className="text-gray-400 text-xs">معارك خاضها</div>
                </div>
                <div className="bg-gray-900 rounded-xl p-3">
                  <div className="text-2xl">🌍</div>
                  <div className="text-blue-400 font-black text-lg">{player.territories?.length || 1}</div>
                  <div className="text-gray-400 text-xs">مناطق محتلة</div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ===== ALLIANCE TAB ===== */}
        {tab === "alliance" && (
          <div>
            <h2 className="text-2xl font-black text-white mb-4">🤝 التحالفات العالمية</h2>

            {/* My Alliance */}
            {myAlliance ? (
              <div className="bg-gradient-to-br from-green-900 to-green-800 border border-green-600 rounded-2xl p-5 mb-6">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <div className="text-xs text-green-300 mb-1">تحالفك الحالي</div>
                    <h3 className="text-2xl font-black text-white">🤝 {myAlliance.name}</h3>
                  </div>
                  <div className="text-right">
                    <div className="text-green-300 text-sm">{myAlliance.memberCount} أعضاء</div>
                    <div className="text-yellow-400 font-bold">⚡ {fmt(myAlliance.totalPower)}</div>
                  </div>
                </div>
                <div className="mb-4">
                  <div className="text-gray-300 text-sm mb-2">الأعضاء:</div>
                  <div className="flex flex-wrap gap-2">
                    {myAlliance.members.map(mid => {
                      const mp = allPlayers.find(p => p.id === mid);
                      return mp ? (
                        <div key={mid} className="flex items-center gap-1 bg-green-800/50 rounded-lg px-2 py-1 text-sm">
                          <span>{mp.flag}</span>
                          <span className="text-white">{mp.countryName}</span>
                          {mid === myAlliance.leaderId && <span className="text-yellow-400">👑</span>}
                        </div>
                      ) : null;
                    })}
                  </div>
                </div>
                <button onClick={leaveAlliance} className="bg-red-800 hover:bg-red-700 border border-red-600 text-red-300 px-6 py-2 rounded-xl text-sm font-bold transition-colors">
                  👋 مغادرة التحالف
                </button>
              </div>
            ) : (
              <div className="bg-gray-800 border border-dashed border-gray-600 rounded-2xl p-6 mb-6 text-center">
                <div className="text-5xl mb-3">🤝</div>
                <h3 className="text-white font-bold text-lg mb-2">لست في أي تحالف</h3>
                <p className="text-gray-400 text-sm mb-4">انضم لتحالف أو أنشئ تحالفاً جديداً لتقوية موقفك!</p>
                <div className="flex gap-3 justify-center">
                  <button onClick={() => setModal("createAlliance")} className="bg-orange-600 hover:bg-orange-500 text-white px-6 py-2 rounded-xl font-bold transition-colors">
                    ➕ أنشئ تحالف
                  </button>
                  <button onClick={() => setModal("joinAlliance")} className="bg-blue-700 hover:bg-blue-600 text-white px-6 py-2 rounded-xl font-bold transition-colors">
                    🔍 انضم لتحالف
                  </button>
                </div>
              </div>
            )}

            {/* All Alliances */}
            <h3 className="text-lg font-bold text-white mb-3">📋 جميع التحالفات ({alliances.length})</h3>
            {alliances.length === 0 ? (
              <div className="text-center text-gray-500 py-8">لا توجد تحالفات بعد!</div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {alliances.map(a => (
                  <div key={a.id} className={`border rounded-2xl p-4 ${a.id === player.allianceId ? "border-green-600 bg-green-900/20" : "border-gray-700 bg-gray-800"}`}>
                    <div className="flex items-center justify-between mb-3">
                      <div>
                        <div className="font-black text-white text-lg">🤝 {a.name}</div>
                        <div className="text-gray-400 text-sm">القائد: {allPlayers.find(p => p.id === a.leaderId)?.countryName || "مجهول"}</div>
                      </div>
                      <div className="text-right">
                        <div className="text-yellow-400 font-bold">⚡ {fmt(a.totalPower)}</div>
                        <div className="text-gray-400 text-sm">👥 {a.memberCount}</div>
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-1 mb-3">
                      {a.members.map(mid => {
                        const mp = allPlayers.find(p => p.id === mid);
                        return mp ? <span key={mid} className="text-xl" title={mp.countryName}>{mp.flag}</span> : null;
                      })}
                    </div>
                    {!player.allianceId && a.id !== player.allianceId && (
                      <button onClick={() => joinAlliance(a)} className="w-full bg-blue-700 hover:bg-blue-600 text-white py-2 rounded-xl text-sm font-bold transition-colors">
                        🤝 انضم لهذا التحالف
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ===== WARS TAB ===== */}
        {tab === "wars" && (
          <div>
            <h2 className="text-2xl font-black text-white mb-4">💥 سجل الحروب</h2>
            {attackCooldown > 0 && (
              <div className="bg-yellow-900/50 border border-yellow-600 rounded-xl p-3 mb-4 text-center">
                ⏳ وقت الانتظار بين الهجمات: <span className="text-yellow-400 font-black">{attackCooldown}</span> ثانية
              </div>
            )}
            <div className="bg-gray-800 border border-gray-700 rounded-2xl p-4 mb-6">
              <h3 className="text-lg font-bold text-white mb-3">🎯 شن هجوم جديد</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {allPlayers.filter(p => p.id !== player.id).slice(0, 8).map(p => (
                  <div key={p.id} className="bg-gray-900 rounded-xl p-3 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="text-2xl">{p.flag}</span>
                      <div>
                        <div className="text-white font-bold text-sm">{p.countryName}</div>
                        <div className="text-gray-400 text-xs">⚡ {fmt(p.power)}</div>
                      </div>
                    </div>
                    <button
                      onClick={() => { setSelectedTarget(p); setModal("attack"); }}
                      disabled={attackCooldown > 0}
                      className="bg-red-700 hover:bg-red-600 disabled:opacity-50 disabled:cursor-not-allowed text-white px-3 py-2 rounded-lg text-xs font-bold transition-colors"
                    >
                      ⚔️ هاجم
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {wars.length === 0 ? (
              <div className="text-center py-12 text-gray-500">
                <div className="text-5xl mb-4">⚔️</div>
                <div>لم تشتعل أي حرب بعد!</div>
              </div>
            ) : (
              <div className="space-y-3">
                {wars.map(w => {
                  const isWinner = w.winner === player.id;
                  const isInvolved = w.attackerId === player.id || w.defenderId === player.id;
                  return (
                    <div key={w.id} className={`border rounded-xl p-4 ${isInvolved ? (isWinner ? "border-green-700 bg-green-900/20" : "border-red-700 bg-red-900/20") : "border-gray-700 bg-gray-800"}`}>
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-3">
                          <div className="text-center">
                            <div className="text-sm font-bold text-white">{w.attackerName}</div>
                            <div className="text-xs text-red-400">⚔️ {fmt(w.attackPower)}</div>
                          </div>
                          <div className="text-2xl">⚔️</div>
                          <div className="text-center">
                            <div className="text-sm font-bold text-white">{w.defenderName}</div>
                            <div className="text-xs text-blue-400">🛡️ {fmt(w.defensePower)}</div>
                          </div>
                        </div>
                        <div className="text-right">
                          <div className={`font-black text-sm ${w.winner === w.attackerId ? "text-red-400" : "text-blue-400"}`}>
                            🏆 {w.winner === w.attackerId ? w.attackerName : w.defenderName} فاز!
                          </div>
                          {w.loot.gold > 0 && (
                            <div className="text-yellow-400 text-xs">💰 غنيمة: {fmt(w.loot.gold)}🥇 + {fmt(w.loot.oil)}🛢️</div>
                          )}
                        </div>
                      </div>
                      <div className="text-gray-500 text-xs">
                        {new Date(w.timestamp).toLocaleTimeString("ar")}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* ===== CHAT TAB ===== */}
        {tab === "chat" && (
          <div>
            <h2 className="text-2xl font-black text-white mb-4">💬 الدردشة العالمية</h2>
            <div className="bg-gray-800 border border-gray-700 rounded-2xl overflow-hidden">
              <div className="h-96 overflow-y-auto p-4 space-y-3 flex flex-col-reverse">
                {chatMessages.map(msg => {
                  const isMe = msg.playerId === player.id;
                  return (
                    <div key={msg.id} className={`flex gap-2 ${isMe ? "flex-row-reverse" : "flex-row"}`}>
                      <div className={`flex-shrink-0 w-10 h-10 rounded-full flex items-center justify-center text-xl ${isMe ? "bg-orange-800" : "bg-gray-700"}`}>
                        {msg.flag}
                      </div>
                      <div className={`max-w-xs ${isMe ? "text-right" : "text-left"}`}>
                        <div className="text-xs text-gray-400 mb-1">
                          {msg.playerName} • {msg.countryName}
                        </div>
                        <div className={`rounded-2xl px-4 py-2 text-sm ${isMe ? "bg-orange-700 text-white" : "bg-gray-700 text-gray-200"}`}>
                          {msg.message}
                        </div>
                        <div className="text-xs text-gray-500 mt-1">
                          {new Date(msg.timestamp).toLocaleTimeString("ar")}
                        </div>
                      </div>
                    </div>
                  );
                })}
                <div ref={chatBottom} />
              </div>
              <div className="border-t border-gray-700 p-4 flex gap-3">
                <input
                  className="flex-1 bg-gray-900 border border-gray-600 rounded-xl px-4 py-3 text-white focus:border-orange-500 focus:outline-none"
                  placeholder="اكتب رسالتك للعالم..."
                  value={chatInput}
                  onChange={e => setChatInput(e.target.value)}
                  onKeyDown={e => e.key === "Enter" && sendChat()}
                />
                <button onClick={sendChat} className="bg-orange-600 hover:bg-orange-500 text-white px-6 py-3 rounded-xl font-bold transition-colors">
                  إرسال ✉️
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ===== LEADERBOARD TAB ===== */}
        {tab === "leaderboard" && (
          <div>
            <h2 className="text-2xl font-black text-white mb-4">🏆 الترتيب العالمي</h2>
            <div className="space-y-2">
              {leaderboard.map((p, i) => {
                const isMe = p.id === player.id;
                const medals = ["🥇", "🥈", "🥉"];
                return (
                  <div key={p.id} className={`flex items-center gap-4 rounded-xl p-4 border transition-all ${isMe ? "border-orange-500 bg-orange-900/20" : "border-gray-700 bg-gray-800"}`}>
                    <div className="text-2xl font-black w-10 text-center">
                      {i < 3 ? medals[i] : `#${i + 1}`}
                    </div>
                    <span className="text-2xl">{p.flag}</span>
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <span className="font-black text-white">{p.countryName}</span>
                        {isMe && <span className="bg-orange-600 text-white text-xs px-2 py-0.5 rounded-full">أنت</span>}
                        <span className={`w-2 h-2 rounded-full ${p.online ? "bg-green-400" : "bg-gray-600"}`} />
                      </div>
                      <div className="text-gray-400 text-sm">{p.name} • {getRank(p.power)}</div>
                    </div>
                    <div className="text-right">
                      <div className="text-yellow-400 font-black">{fmt(p.power)} ⚡</div>
                      <div className="text-xs text-gray-400">🏆{p.wins} | 💀{p.losses}</div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* ===== MODALS ===== */}

      {/* Attack Confirm Modal */}
      {modal === "attack" && selectedTarget && (
        <div className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4" onClick={() => setModal(null)}>
          <div className="bg-gray-900 border border-red-700 rounded-2xl p-6 max-w-md w-full war-flash" onClick={e => e.stopPropagation()}>
            <div className="text-center mb-6">
              <div className="text-5xl mb-2">⚔️</div>
              <h3 className="text-2xl font-black text-white">إعلان الحرب!</h3>
            </div>
            <div className="flex items-center justify-between mb-6 bg-gray-800 rounded-xl p-4">
              <div className="text-center flex-1">
                <div className="text-4xl">{player.flag}</div>
                <div className="font-bold text-white text-sm mt-1">{player.countryName}</div>
                <div className="text-yellow-400 text-sm">⚡ {fmt(player.power)}</div>
              </div>
              <div className="text-4xl font-black text-red-500">VS</div>
              <div className="text-center flex-1">
                <div className="text-4xl">{selectedTarget.flag}</div>
                <div className="font-bold text-white text-sm mt-1">{selectedTarget.countryName}</div>
                <div className="text-yellow-400 text-sm">⚡ {fmt(selectedTarget.power)}</div>
              </div>
            </div>
            <div className="mb-4 text-center">
              {player.power > selectedTarget.power ? (
                <div className="text-green-400 font-bold">✅ أنت أقوى! فرصة فوز جيدة</div>
              ) : player.power === selectedTarget.power ? (
                <div className="text-yellow-400 font-bold">⚖️ قوى متساوية! المعركة محتدمة</div>
              ) : (
                <div className="text-red-400 font-bold">⚠️ العدو أقوى! مخاطرة كبيرة</div>
              )}
              <div className="text-gray-400 text-sm mt-2">
                الغنيمة المحتملة: 🥇{fmt(Math.floor(selectedTarget.resources.gold * 0.2))} + 🛢️{fmt(Math.floor(selectedTarget.resources.oil * 0.15))}
              </div>
            </div>
            <div className="flex gap-3">
              <button onClick={() => { declareWar(selectedTarget); setModal(null); }}
                className="flex-1 bg-red-700 hover:bg-red-600 text-white py-3 rounded-xl font-black text-lg transition-colors">
                ⚔️ هاجم!
              </button>
              <button onClick={() => setModal(null)} className="flex-1 bg-gray-700 hover:bg-gray-600 text-white py-3 rounded-xl font-bold transition-colors">
                تراجع
              </button>
            </div>
          </div>
        </div>
      )}

      {/* War Result Modal */}
      {modal === "warResult" && warResult && (
        <div className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4" onClick={() => setModal(null)}>
          <div className={`rounded-2xl p-6 max-w-md w-full border-2 ${warResult.winner === player.id ? "bg-green-900 border-green-500" : "bg-red-900 border-red-500"}`} onClick={e => e.stopPropagation()}>
            <div className="text-center mb-6">
              <div className="text-7xl mb-3">{warResult.winner === player.id ? "🏆" : "💀"}</div>
              <h3 className="text-3xl font-black text-white">
                {warResult.winner === player.id ? "انتصرت!" : "هزمت!"}
              </h3>
            </div>
            <div className="bg-black/30 rounded-xl p-4 mb-4">
              <div className="grid grid-cols-2 gap-4 text-center">
                <div>
                  <div className="text-gray-400 text-sm">قوتك الهجومية</div>
                  <div className="text-yellow-400 font-black text-xl">{fmt(warResult.attackPower)}</div>
                </div>
                <div>
                  <div className="text-gray-400 text-sm">قوة الدفاع</div>
                  <div className="text-blue-400 font-black text-xl">{fmt(warResult.defensePower)}</div>
                </div>
              </div>
            </div>
            {warResult.winner === player.id && (warResult.loot.gold > 0 || warResult.loot.oil > 0) && (
              <div className="bg-yellow-900/50 border border-yellow-600 rounded-xl p-4 mb-4 text-center">
                <div className="text-yellow-400 font-bold mb-2">💰 الغنائم المكتسبة</div>
                <div className="flex justify-center gap-4">
                  <div>🥇 <span className="text-yellow-400 font-black">+{fmt(warResult.loot.gold)}</span> ذهب</div>
                  <div>🛢️ <span className="text-blue-400 font-black">+{fmt(warResult.loot.oil)}</span> نفط</div>
                </div>
              </div>
            )}
            <button onClick={() => setModal(null)} className="w-full bg-white/20 hover:bg-white/30 text-white py-3 rounded-xl font-bold transition-colors">
              متابعة ➡️
            </button>
          </div>
        </div>
      )}

      {/* Create Alliance Modal */}
      {modal === "createAlliance" && (
        <div className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4" onClick={() => setModal(null)}>
          <div className="bg-gray-900 border border-green-700 rounded-2xl p-6 max-w-md w-full" onClick={e => e.stopPropagation()}>
            <div className="text-center mb-6">
              <div className="text-5xl mb-2">🤝</div>
              <h3 className="text-2xl font-black text-white">إنشاء تحالف جديد</h3>
            </div>
            <div className="mb-4">
              <label className="text-gray-300 font-bold mb-2 block">اسم التحالف</label>
              <input
                className="w-full bg-gray-800 border border-gray-600 rounded-xl px-4 py-3 text-white focus:border-green-500 focus:outline-none"
                placeholder="اختر اسماً قوياً للتحالف..."
                value={allianceNameInput}
                onChange={e => setAllianceNameInput(e.target.value)}
                onKeyDown={e => e.key === "Enter" && createAlliance()}
              />
            </div>
            <div className="flex gap-3">
              <button onClick={createAlliance} disabled={!allianceNameInput.trim()}
                className="flex-1 bg-green-700 hover:bg-green-600 disabled:opacity-40 text-white py-3 rounded-xl font-bold transition-colors">
                🤝 أنشئ التحالف
              </button>
              <button onClick={() => setModal(null)} className="flex-1 bg-gray-700 hover:bg-gray-600 text-white py-3 rounded-xl font-bold transition-colors">
                إلغاء
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Join Alliance Modal */}
      {modal === "joinAlliance" && (
        <div className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4" onClick={() => setModal(null)}>
          <div className="bg-gray-900 border border-blue-700 rounded-2xl p-6 max-w-lg w-full" onClick={e => e.stopPropagation()}>
            <div className="text-center mb-6">
              <div className="text-5xl mb-2">🔍</div>
              <h3 className="text-2xl font-black text-white">انضم لتحالف</h3>
            </div>
            {alliances.filter(a => a.id !== player.allianceId).length === 0 ? (
              <div className="text-center text-gray-400 py-8">لا توجد تحالفات متاحة للانضمام</div>
            ) : (
              <div className="space-y-3 max-h-80 overflow-y-auto">
                {alliances.filter(a => a.id !== player.allianceId).map(a => (
                  <div key={a.id} className="bg-gray-800 border border-gray-700 rounded-xl p-4 flex items-center justify-between">
                    <div>
                      <div className="font-black text-white">🤝 {a.name}</div>
                      <div className="text-gray-400 text-sm">👥 {a.memberCount} • ⚡ {fmt(a.totalPower)}</div>
                    </div>
                    <button onClick={() => joinAlliance(a)}
                      className="bg-blue-700 hover:bg-blue-600 text-white px-4 py-2 rounded-xl text-sm font-bold transition-colors">
                      انضم
                    </button>
                  </div>
                ))}
              </div>
            )}
            <button onClick={() => setModal(null)} className="w-full mt-4 bg-gray-700 hover:bg-gray-600 text-white py-3 rounded-xl font-bold transition-colors">
              إغلاق
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
