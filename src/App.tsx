import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  Heart,
  Zap,
  Shield,
  Volume2,
  VolumeX,
  Pause,
  Play,
  FastForward,
  BookOpen,
  Syringe,
  Pill,
  AlertTriangle,
  Trophy,
  RotateCcw,
  ChevronRight,
  X,
  ArrowUpCircle,
  Trash2,
  Sparkles,
  Activity,
  Info,
  Star,
  Home,
  Crosshair,
  Flame,
  Maximize,
  Minimize
} from 'lucide-react';
import { postScore, fetchLeaderboard, type ScoreResult, type LeaderRow } from './api';

// ============================================================================
// 1. KIỂU DỮ LIỆU & CẤU HÌNH HỆ THỐNG (TYPES & CONFIG)
// ============================================================================
type ScreenMode = 'title' | 'playing';
type TowerType = 'macrophage' | 'bcell' | 'tcell' | 'memory';
type EnemyType = 'bacteria' | 'influenza' | 'dengue' | 'superbug' | 'boss';

interface Point {
  x: number;
  y: number;
}

interface TowerConfig {
  id: TowerType;
  keyShortcut: string;
  name: string;
  shortName: string;
  role: string;
  cost: number;
  range: number;
  damage: number;
  fireRate: number;
  color: string;
  secondaryColor: string;
  desc: string;
  bioFact: string;
}

interface EnemyConfig {
  id: EnemyType;
  name: string;
  hp: number;
  speed: number;
  reward: number;
  armor: number;
  isVirus: boolean;
  immuneToAntibiotic: boolean;
  color: string;
  accentColor: string;
  radius: number;
  desc: string;
}

interface TowerEntity {
  id: string;
  x: number;
  y: number;
  type: TowerType;
  level: number; // 1 -> 3
  totalInvested: number;
  cooldown: number;
  atpTimer: number;
  pulseAnim: number;
  angle: number;
}

interface EnemyEntity {
  id: string;
  type: EnemyType;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  speed: number;
  pathIndex: number;
  distanceTraveled: number;
  slowTimer: number;
  hitFlash: number;
  wobblePhase: number;
}

interface ProjectileEntity {
  id: string;
  x: number;
  y: number;
  targetId: string;
  speed: number;
  damage: number;
  type: 'antibody' | 'tcell_laser';
  color: string;
  angle: number;
  spin: number;
  life?: number;
  targetX?: number;
  targetY?: number;
  trail: Point[];
}

interface ParticleEntity {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  color: string;
  alpha: number;
  life: number;
  maxLife: number;
}

interface ShockwaveEntity {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  color: string;
  alpha: number;
  lineWidth?: number;
}

interface FloatingTextEntity {
  x: number;
  y: number;
  text: string;
  color: string;
  alpha: number;
  vy: number;
  scale?: number;
}

interface RedBloodCell {
  x: number;
  y: number;
  rx: number;
  ry: number;
  speed: number;
  angle: number;
  rotSpeed: number;
  alpha: number;
  layer: number; // 0 = far, 1 = mid
}

interface PlasmaBubble {
  x: number;
  y: number;
  r: number;
  speed: number;
  alpha: number;
}

interface WaveGroup {
  type: EnemyType;
  count: number;
  interval: number;
  delayStart: number;
}

interface LevelConfig {
  id: number;
  name: string;
  subtitle: string;
  difficulty: string;
  startAtp: number;
  path: Point[];
  waves: WaveGroup[][];
  medicalLesson: string;
}

// Kích thước logic Canvas (16:9 chuẩn sắc nét)
const CANVAS_W = 1000;
const CANVAS_H = 560;
const PATH_HALF_WIDTH = 30;

const TOWER_CONFIGS: Record<TowerType, TowerConfig> = {
  macrophage: {
    id: 'macrophage',
    keyShortcut: '1',
    name: 'Đại Thực Bào',
    shortName: 'Đại Thực Bào',
    role: 'Đánh lan AoE',
    cost: 60,
    range: 112,
    damage: 26,
    fireRate: 1.3,
    color: '#10b981',
    secondaryColor: '#34d399',
    desc: 'Phóng sóng xung kích thực bào tầm gần, cực mạnh khi tiêu diệt đàn Vi khuẩn đông đúc.',
    bioFact: 'Đại thực bào nuốt chửng vi khuẩn và mảnh vỡ tế bào bằng quá trình thực bào (Phagocytosis).'
  },
  bcell: {
    id: 'bcell',
    keyShortcut: '2',
    name: 'Tế Bào B',
    shortName: 'Tế Bào B',
    role: 'Làm chậm & Khắc Virus',
    cost: 80,
    range: 162,
    damage: 22,
    fireRate: 0.92,
    color: '#06b6d4',
    secondaryColor: '#67e8f9',
    desc: 'Bắn kháng thể hình chữ Y làm chậm 42% trong 2.5s và gây +40% sát thương lên Virus.',
    bioFact: 'Tế bào B tiết ra hàng triệu kháng thể hình chữ Y gắn chặt vào gai protein của Virus để vô hiệu hóa chúng.'
  },
  tcell: {
    id: 'tcell',
    keyShortcut: '3',
    name: 'Tế Bào T Sát Thủ',
    shortName: 'Tế Bào T',
    role: 'Xuyên Giáp / Sát Thủ',
    cost: 120,
    range: 205,
    damage: 68,
    fireRate: 1.45,
    color: '#f43f5e',
    secondaryColor: '#fda4af',
    desc: 'Bắn tia laser sinh học tầm xa, XUYÊN GIÁP hoàn toàn và gây +30% sát thương lên Siêu vi khuẩn & Boss.',
    bioFact: 'Tế bào T gây độc (CD8+) nhận diện và phá hủy trực tiếp các tế bào nhiễm bệnh hoặc mầm bệnh có vỏ bảo vệ dày.'
  },
  memory: {
    id: 'memory',
    keyShortcut: '4',
    name: 'Tế Bào Nhớ',
    shortName: 'Tế Bào Nhớ',
    role: 'Buff Tốc Độ & ATP',
    cost: 100,
    range: 155,
    damage: 0,
    fireRate: 5.0,
    color: '#f59e0b',
    secondaryColor: '#fde047',
    desc: 'Kết nối tia năng lượng tăng +28% tốc độ đánh cho tháp xung quanh và tạo +12 ATP mỗi 5 giây.',
    bioFact: 'Tế bào Nhớ lưu giữ ký ức miễn dịch nhiều năm, giúp cơ thể phản ứng thần tốc khi mầm bệnh quay lại.'
  }
};

const ENEMY_CONFIGS: Record<EnemyType, EnemyConfig> = {
  bacteria: {
    id: 'bacteria',
    name: 'Vi Khuẩn Thường',
    hp: 70,
    speed: 60,
    reward: 14,
    armor: 0,
    isVirus: false,
    immuneToAntibiotic: false,
    color: '#84cc16',
    accentColor: '#bef264',
    radius: 13,
    desc: 'Trực khuẩn hình que có roi bơi. Đi theo đàn đông nhưng dễ bị tiêu diệt bởi Đại Thực Bào và Kháng Sinh.'
  },
  influenza: {
    id: 'influenza',
    name: 'Virus Cúm',
    hp: 62,
    speed: 96,
    reward: 16,
    armor: 0,
    isVirus: true,
    immuneToAntibiotic: true,
    color: '#e879f9',
    accentColor: '#f5d0fe',
    radius: 13,
    desc: 'Hình cầu nhiều gai protein, di chuyển nhanh. Miễn nhiễm hoàn toàn với Kháng sinh, sợ Kháng thể Tế bào B.'
  },
  dengue: {
    id: 'dengue',
    name: 'Virus Sốt Xuất Huyết',
    hp: 118,
    speed: 82,
    reward: 20,
    armor: 5,
    isVirus: true,
    immuneToAntibiotic: true,
    color: '#f97316',
    accentColor: '#fdba74',
    radius: 14,
    desc: 'Cấu trúc đa diện sắc nhọn màu cam rực, tốc độ cao và máu khá. Miễn nhiễm Kháng sinh, cần Vắc-xin & Tế bào B.'
  },
  superbug: {
    id: 'superbug',
    name: 'Siêu Vi Khuẩn MRSA',
    hp: 340,
    speed: 44,
    reward: 42,
    armor: 16,
    isVirus: false,
    immuneToAntibiotic: true,
    color: '#9333ea',
    accentColor: '#d8b4fe',
    radius: 19,
    desc: 'Đột biến do lạm dụng kháng sinh! Giáp cực dày, miễn nhiễm Kháng sinh. Chỉ Tế Bào T Sát Thủ mới xuyên giáp hiệu quả.'
  },
  boss: {
    id: 'boss',
    name: 'BOSS: Cơn Bão Cytokine',
    hp: 1500,
    speed: 33,
    reward: 150,
    armor: 22,
    isVirus: true,
    immuneToAntibiotic: true,
    color: '#ef4444',
    accentColor: '#fca5a5',
    radius: 30,
    desc: 'Siêu mầm bệnh đa tầng với vòng bảo vệ xoay liên tục. Hãy kết hợp Tế Bào B làm chậm, Tế Bào Nhớ buff tốc và Tế Bào T xuyên giáp!'
  }
};

const LEVELS: LevelConfig[] = [
  {
    id: 1,
    name: 'Màn 1: Cảm Cúm Mùa',
    subtitle: 'Bảo vệ mạch máu trước Vi khuẩn thường & Virus Cúm',
    difficulty: 'Dễ',
    startAtp: 200,
    path: [
      { x: 0, y: 150 },
      { x: 260, y: 150 },
      { x: 260, y: 410 },
      { x: 600, y: 410 },
      { x: 600, y: 185 },
      { x: 920, y: 185 }
    ],
    waves: [
      [{ type: 'bacteria', count: 8, interval: 1.05, delayStart: 0.4 }],
      [
        { type: 'bacteria', count: 8, interval: 0.9, delayStart: 0.4 },
        { type: 'influenza', count: 5, interval: 1.0, delayStart: 4.0 }
      ],
      [
        { type: 'influenza', count: 9, interval: 0.8, delayStart: 0.4 },
        { type: 'bacteria', count: 10, interval: 0.75, delayStart: 3.5 }
      ],
      [
        { type: 'bacteria', count: 12, interval: 0.65, delayStart: 0.4 },
        { type: 'influenza', count: 10, interval: 0.75, delayStart: 3.0 }
      ]
    ],
    medicalLesson:
      'Đại Thực Bào là tuyến phòng thủ bẩm sinh giúp dọn sạch vi khuẩn, trong khi Tế bào B tiết kháng thể làm chậm và vô hiệu hóa Virus Cúm cực kỳ hiệu quả.'
  },
  {
    id: 2,
    name: 'Màn 2: Dịch Sốt Xuất Huyết',
    subtitle: 'Virus Sốt xuất huyết tốc độ cao tấn công dồn dập',
    difficulty: 'Trung bình',
    startAtp: 230,
    path: [
      { x: 0, y: 115 },
      { x: 780, y: 115 },
      { x: 780, y: 280 },
      { x: 200, y: 280 },
      { x: 200, y: 445 },
      { x: 920, y: 445 }
    ],
    waves: [
      [
        { type: 'influenza', count: 9, interval: 0.85, delayStart: 0.4 },
        { type: 'bacteria', count: 7, interval: 0.85, delayStart: 3.0 }
      ],
      [
        { type: 'dengue', count: 7, interval: 1.05, delayStart: 0.4 },
        { type: 'influenza', count: 7, interval: 0.8, delayStart: 3.5 }
      ],
      [
        { type: 'dengue', count: 10, interval: 0.9, delayStart: 0.4 },
        { type: 'bacteria', count: 10, interval: 0.65, delayStart: 4.0 }
      ],
      [
        { type: 'influenza', count: 12, interval: 0.6, delayStart: 0.4 },
        { type: 'dengue', count: 10, interval: 0.8, delayStart: 4.2 }
      ],
      [
        { type: 'superbug', count: 2, interval: 3.2, delayStart: 0.4 },
        { type: 'dengue', count: 12, interval: 0.72, delayStart: 2.5 },
        { type: 'influenza', count: 10, interval: 0.65, delayStart: 6.0 }
      ]
    ],
    medicalLesson:
      'Thuốc kháng sinh KHÔNG có tác dụng với Virus (Cúm, Sốt xuất huyết). Tiêm Vắc-xin kích hoạt trí nhớ miễn dịch giúp tiêu diệt Virus nhanh mà không gây kháng thuốc.'
  },
  {
    id: 3,
    name: 'Màn 3: Khủng Hoảng Kháng Kháng Sinh',
    subtitle: 'Siêu vi khuẩn MRSA giáp dày & Boss Cơn Bão Cytokine',
    difficulty: 'Khó',
    startAtp: 280,
    path: [
      { x: 0, y: 280 },
      { x: 190, y: 280 },
      { x: 190, y: 115 },
      { x: 490, y: 115 },
      { x: 490, y: 445 },
      { x: 760, y: 445 },
      { x: 760, y: 225 },
      { x: 920, y: 225 }
    ],
    waves: [
      [
        { type: 'bacteria', count: 12, interval: 0.7, delayStart: 0.4 },
        { type: 'dengue', count: 7, interval: 0.85, delayStart: 3.5 }
      ],
      [
        { type: 'superbug', count: 2, interval: 2.8, delayStart: 0.4 },
        { type: 'influenza', count: 12, interval: 0.65, delayStart: 2.0 }
      ],
      [
        { type: 'dengue', count: 12, interval: 0.75, delayStart: 0.4 },
        { type: 'superbug', count: 3, interval: 2.4, delayStart: 4.0 }
      ],
      [
        { type: 'bacteria', count: 15, interval: 0.55, delayStart: 0.4 },
        { type: 'influenza', count: 12, interval: 0.6, delayStart: 3.5 },
        { type: 'superbug', count: 3, interval: 2.2, delayStart: 6.0 }
      ],
      [
        { type: 'superbug', count: 5, interval: 2.0, delayStart: 0.4 },
        { type: 'dengue', count: 14, interval: 0.65, delayStart: 3.0 }
      ],
      [
        { type: 'boss', count: 1, interval: 1.0, delayStart: 1.0 },
        { type: 'superbug', count: 3, interval: 3.0, delayStart: 4.5 },
        { type: 'dengue', count: 12, interval: 0.75, delayStart: 6.5 }
      ]
    ],
    medicalLesson:
      'Lạm dụng thuốc kháng sinh tạo ra Siêu vi khuẩn kháng thuốc (AMR) - một trong những mối đe dọa y tế lớn nhất thế kỷ 21. Chỉ dùng kháng sinh đúng chỉ định bác sĩ!'
  }
];

// ============================================================================
// 2. HÀM HÌNH HỌC KIỂM TRA VỊ TRÍ ĐẶT THÁP TỰ DO
// ============================================================================
function distToSegment(px: number, py: number, x1: number, y1: number, x2: number, y2: number): number {
  const l2 = (x2 - x1) * (x2 - x1) + (y2 - y1) * (y2 - y1);
  if (l2 === 0) return Math.hypot(px - x1, py - y1);
  let t = ((px - x1) * (x2 - x1) + (py - y1) * (y2 - y1)) / l2;
  t = Math.max(0, Math.min(1, t));
  return Math.hypot(px - (x1 + t * (x2 - x1)), py - (y1 + t * (y2 - y1)));
}

function isPlacementValid(x: number, y: number, path: Point[], towers: TowerEntity[]): boolean {
  // Biên bản đồ
  if (x < 34 || x > CANVAS_W - 34 || y < 34 || y > CANVAS_H - 34) return false;
  // Không đè lên đường mạch máu
  for (let i = 0; i < path.length - 1; i++) {
    if (distToSegment(x, y, path[i].x, path[i].y, path[i + 1].x, path[i + 1].y) < PATH_HALF_WIDTH + 24) {
      return false;
    }
  }
  // Không đè lên Trái Tim
  const heartPt = path[path.length - 1];
  if (Math.hypot(x - heartPt.x, y - heartPt.y) < 68) return false;
  // Không đè lên tháp khác
  for (const t of towers) {
    if (Math.hypot(x - t.x, y - t.y) < 46) return false;
  }
  return true;
}

// ============================================================================
// 3. BỘ TỔNG HỢP ÂM THANH WEB AUDIO API
// ============================================================================
class SoundEngine {
  ctx: AudioContext | null = null;
  muted: boolean = false;

  init() {
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) this.ctx = new AudioCtx();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  playTone(freq: number, endFreq: number, duration: number, type: OscillatorType = 'sine', volume = 0.08, delay = 0) {
    if (this.muted) return;
    this.init();
    if (!this.ctx) return;
    try {
      const start = this.ctx.currentTime + delay;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, start);
      osc.frequency.exponentialRampToValueAtTime(Math.max(25, endFreq), start + duration);
      gain.gain.setValueAtTime(volume, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(start);
      osc.stop(start + duration);
    } catch {
      // ignore
    }
  }

  playPlace() {
    this.playTone(300, 620, 0.12, 'triangle', 0.09);
  }
  playUpgrade() {
    this.playTone(440, 660, 0.12, 'triangle', 0.09, 0);
    this.playTone(660, 880, 0.16, 'triangle', 0.09, 0.09);
  }
  playMacrophage() {
    this.playTone(170, 65, 0.18, 'sine', 0.08);
  }
  playAntibody() {
    this.playTone(640, 420, 0.09, 'sine', 0.05);
  }
  playLaser() {
    this.playTone(980, 240, 0.14, 'sawtooth', 0.05);
  }
  playPop() {
    this.playTone(280, 560, 0.07, 'sine', 0.045);
  }
  playHeartThud() {
    this.playTone(120, 45, 0.25, 'sine', 0.14);
  }
  playVaccine() {
    this.playTone(330, 660, 0.3, 'sine', 0.08, 0);
    this.playTone(495, 990, 0.35, 'triangle', 0.07, 0.08);
  }
  playAntibiotic() {
    this.playTone(580, 120, 0.38, 'sawtooth', 0.08);
  }
  playBossAlert() {
    this.playTone(180, 150, 0.25, 'square', 0.08, 0);
    this.playTone(180, 150, 0.25, 'square', 0.08, 0.3);
  }
  playVictory() {
    this.playTone(523, 523, 0.15, 'triangle', 0.09, 0);
    this.playTone(659, 659, 0.15, 'triangle', 0.09, 0.14);
    this.playTone(784, 1046, 0.35, 'triangle', 0.1, 0.28);
  }
}

const soundEngine = new SoundEngine();

// ============================================================================
// 4. MINI SVG ICONS KHỚP VỚI SPRITE TRÊN CANVAS
// ============================================================================
function TowerIconSVG({ type, size = 32 }: { type: TowerType; size?: number }) {
  if (type === 'macrophage') {
    return (
      <svg width={size} height={size} viewBox="0 0 40 40">
        <path
          d="M20 5 C26 4, 33 9, 34 16 C36 23, 31 32, 24 34 C17 36, 9 33, 6 26 C4 19, 8 10, 14 7 Z"
          fill="#10b981"
          fillOpacity="0.85"
          stroke="#6ee7b7"
          strokeWidth="2"
        />
        <circle cx="20" cy="20" r="6" fill="#064e3b" />
        <circle cx="18" cy="18" r="2" fill="#a7f3d0" />
      </svg>
    );
  }
  if (type === 'bcell') {
    return (
      <svg width={size} height={size} viewBox="0 0 40 40">
        <circle cx="20" cy="20" r="13" fill="#06b6d4" fillOpacity="0.85" stroke="#a5f3fc" strokeWidth="2" />
        <circle cx="20" cy="20" r="6" fill="#164e63" />
        <path d="M20 12 L20 17 M20 17 L16 21 M20 17 L24 21" stroke="#e0f2fe" strokeWidth="2" strokeLinecap="round" />
      </svg>
    );
  }
  if (type === 'tcell') {
    return (
      <svg width={size} height={size} viewBox="0 0 40 40">
        <polygon
          points="20,4 33,12 33,28 20,36 7,28 7,12"
          fill="#f43f5e"
          fillOpacity="0.88"
          stroke="#fda4af"
          strokeWidth="2"
        />
        <circle cx="20" cy="20" r="6" fill="#4c0519" />
        <circle cx="20" cy="20" r="2.5" fill="#fecdd3" />
      </svg>
    );
  }
  return (
    <svg width={size} height={size} viewBox="0 0 40 40">
      <polygon
        points="20,4 24,14 35,15 27,22 29,34 20,28 11,34 13,22 5,15 16,14"
        fill="#f59e0b"
        fillOpacity="0.9"
        stroke="#fef08a"
        strokeWidth="1.8"
      />
      <circle cx="20" cy="20" r="4.5" fill="#78350f" />
    </svg>
  );
}

// ============================================================================
// 5. COMPONENT CHÍNH (BIOGUARD)
// ============================================================================
export default function App() {
  const [screenMode, setScreenMode] = useState<ScreenMode>('title');
  const [levelStars, setLevelStars] = useState<Record<number, number>>({ 0: 0, 1: 0, 2: 0 });

  // HUD State
  const [levelIdx, setLevelIdx] = useState(0);
  const [hp, setHp] = useState(20);
  const [atp, setAtp] = useState(LEVELS[0].startAtp);
  const [wave, setWave] = useState(0);
  const [resistance, setResistance] = useState(0);
  const [gameSpeed, setGameSpeed] = useState<1 | 2>(1);
  const [isPaused, setIsPaused] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [gameStatus, setGameStatus] = useState<'playing' | 'won' | 'lost'>('playing');

  // Skills & Boss UI
  const [vaccineCd, setVaccineCd] = useState(0);
  const [vaccineActiveTimer, setVaccineActiveTimer] = useState(0);
  const [antibioticCd, setAntibioticCd] = useState(0);
  const [bossInfo, setBossInfo] = useState<{ hp: number; maxHp: number } | null>(null);
  const [bossBanner, setBossBanner] = useState(false);

  // Placement & Inspector
  const [placingType, setPlacingType] = useState<TowerType | null>(null);
  const [selectedTowerId, setSelectedTowerId] = useState<string | null>(null);
  const [killsCount, setKillsCount] = useState(0);

  // Tên người chơi, kết quả gửi điểm & bảng xếp hạng (Node.js backend)
  const [playerName, setPlayerName] = useState(() => {
    try {
      return localStorage.getItem('bioguard_name') || '';
    } catch {
      return '';
    }
  });
  const playerNameRef = useRef(playerName);
  const [scoreResult, setScoreResult] = useState<ScoreResult | null>(null);
  const [scoreError, setScoreError] = useState('');
  const [showBoard, setShowBoard] = useState(false);
  const [boardRows, setBoardRows] = useState<LeaderRow[] | null>(null);
  const [boardError, setBoardError] = useState('');

  // Hỗ trợ cảm ứng, toàn màn hình, gợi ý xoay ngang
  const pointerTypeRef = useRef<string>('mouse');
  const [touchPending, setTouchPending] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [portraitPhone, setPortraitPhone] = useState(false);
  const [hideRotateHint, setHideRotateHint] = useState(false);
  const canFullscreen = typeof document !== 'undefined' && !!document.fullscreenEnabled;

  useEffect(() => {
    const mq = window.matchMedia('(orientation: portrait) and (max-width: 700px)');
    const updOrient = () => setPortraitPhone(mq.matches);
    updOrient();
    mq.addEventListener('change', updOrient);
    const onFs = () => setIsFullscreen(!!document.fullscreenElement);
    document.addEventListener('fullscreenchange', onFs);
    // Tự tạm dừng khi chuyển tab / khóa màn hình điện thoại
    const onVis = () => {
      if (document.hidden) setIsPaused(true);
    };
    document.addEventListener('visibilitychange', onVis);
    return () => {
      mq.removeEventListener('change', updOrient);
      document.removeEventListener('fullscreenchange', onFs);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, []);

  const toggleFullscreen = () => {
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
      return;
    }
    document.documentElement
      .requestFullscreen()
      .then(() => {
        const o = screen.orientation as unknown as { lock?: (m: string) => Promise<void> };
        o.lock?.('landscape').catch(() => {});
      })
      .catch(() => {});
  };

  useEffect(() => {
    playerNameRef.current = playerName;
    try {
      localStorage.setItem('bioguard_name', playerName);
    } catch {
      /* ignore */
    }
  }, [playerName]);

  const openBoard = useCallback(() => {
    setShowBoard(true);
    setBoardRows(null);
    setBoardError('');
    fetchLeaderboard()
      .then(setBoardRows)
      .catch((e: Error) => setBoardError(e.message));
  }, []);

  // Modals & Toasts
  const [showWiki, setShowWiki] = useState(false);
  const [wikiTab, setWikiTab] = useState<'towers' | 'enemies' | 'science'>('towers');
  const [toast, setToast] = useState<{ text: string; type: 'info' | 'warning' | 'success' } | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  // Game Engine Mutable Ref (60fps, zero React re-render overhead)
  const gameRef = useRef({
    screenMode: 'title' as ScreenMode,
    levelIdx: 0,
    hp: 20,
    atp: LEVELS[0].startAtp,
    wave: 0,
    resistance: 0,
    gameSpeed: 1,
    isPaused: false,
    gameStatus: 'playing' as 'playing' | 'won' | 'lost',
    vaccineCd: 0,
    vaccineActive: 0,
    antibioticCd: 0,
    kills: 0,
    placingType: null as TowerType | null,
    selectedTowerId: null as string | null,
    mousePos: null as Point | null,
    towers: [] as TowerEntity[],
    enemies: [] as EnemyEntity[],
    projectiles: [] as ProjectileEntity[],
    particles: [] as ParticleEntity[],
    shockwaves: [] as ShockwaveEntity[],
    floatingTexts: [] as FloatingTextEntity[],
    rbcs: [] as RedBloodCell[],
    bubbles: [] as PlasmaBubble[],
    spawnQueue: [] as { type: EnemyType; timeLeft: number }[],
    waveInProgress: false,
    time: 0,
    shakeTime: 0,
    shakeIntensity: 0,
    heartFlash: 0,
    screenFlash: { color: '', alpha: 0 }
  });

  const showToast = useCallback((text: string, type: 'info' | 'warning' | 'success' = 'info') => {
    setToast({ text, type });
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 4200);
  }, []);

  const initEnvironment = useCallback(() => {
    const rbcs: RedBloodCell[] = [];
    for (let i = 0; i < 34; i++) {
      const layer = i % 2;
      rbcs.push({
        x: Math.random() * CANVAS_W,
        y: Math.random() * CANVAS_H,
        rx: layer === 0 ? 11 + Math.random() * 8 : 17 + Math.random() * 10,
        ry: layer === 0 ? 7 + Math.random() * 5 : 10 + Math.random() * 6,
        speed: layer === 0 ? 14 + Math.random() * 14 : 26 + Math.random() * 20,
        angle: Math.random() * Math.PI * 2,
        rotSpeed: (Math.random() - 0.5) * 0.5,
        alpha: layer === 0 ? 0.14 : 0.24,
        layer
      });
    }
    const bubbles: PlasmaBubble[] = [];
    for (let i = 0; i < 30; i++) {
      bubbles.push({
        x: Math.random() * CANVAS_W,
        y: Math.random() * CANVAS_H,
        r: 1.5 + Math.random() * 3,
        speed: 18 + Math.random() * 28,
        alpha: 0.12 + Math.random() * 0.25
      });
    }
    gameRef.current.rbcs = rbcs;
    gameRef.current.bubbles = bubbles;
  }, []);

  useEffect(() => {
    initEnvironment();
  }, [initEnvironment]);

  const startLevel = useCallback(
    (idx: number) => {
      const lvl = LEVELS[idx];
      const g = gameRef.current;
      g.screenMode = 'playing';
      g.levelIdx = idx;
      g.hp = 20;
      g.atp = lvl.startAtp;
      g.wave = 0;
      g.resistance = 0;
      g.isPaused = false;
      g.gameStatus = 'playing';
      g.vaccineCd = 0;
      g.vaccineActive = 0;
      g.antibioticCd = 0;
      g.kills = 0;
      g.placingType = null;
      g.selectedTowerId = null;
      g.towers = [];
      g.enemies = [];
      g.projectiles = [];
      g.particles = [];
      g.shockwaves = [];
      g.floatingTexts = [];
      g.spawnQueue = [];
      g.waveInProgress = false;
      g.shakeTime = 0;
      g.heartFlash = 0;
      g.screenFlash = { color: '', alpha: 0 };

      setScreenMode('playing');
      setLevelIdx(idx);
      setHp(20);
      setAtp(lvl.startAtp);
      setWave(0);
      setResistance(0);
      setIsPaused(false);
      setGameStatus('playing');
      setVaccineCd(0);
      setVaccineActiveTimer(0);
      setAntibioticCd(0);
      setBossInfo(null);
      setBossBanner(false);
      setPlacingType(null);
      setSelectedTowerId(null);
      setKillsCount(0);
      setScoreResult(null);
      setScoreError('');
      showToast(`Chọn tháp bên dưới (hoặc phím 1-4) để đặt tự do quanh mạch máu!`, 'info');
    },
    [showToast]
  );

  // Sync React controls to Ref
  useEffect(() => {
    gameRef.current.screenMode = screenMode;
  }, [screenMode]);
  useEffect(() => {
    gameRef.current.gameSpeed = gameSpeed;
  }, [gameSpeed]);
  useEffect(() => {
    gameRef.current.isPaused = isPaused;
  }, [isPaused]);
  useEffect(() => {
    soundEngine.muted = isMuted;
  }, [isMuted]);
  useEffect(() => {
    gameRef.current.placingType = placingType;
    if (!placingType) setTouchPending(false);
  }, [placingType]);
  useEffect(() => {
    gameRef.current.selectedTowerId = selectedTowerId;
  }, [selectedTowerId]);

  // Keyboard shortcuts (1-4 to select tower, Escape to cancel, Space to pause)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (screenMode !== 'playing' || showWiki) return;
      if (e.key === '1') setPlacingType((p) => (p === 'macrophage' ? null : 'macrophage'));
      else if (e.key === '2') setPlacingType((p) => (p === 'bcell' ? null : 'bcell'));
      else if (e.key === '3') setPlacingType((p) => (p === 'tcell' ? null : 'tcell'));
      else if (e.key === '4') setPlacingType((p) => (p === 'memory' ? null : 'memory'));
      else if (e.key === 'Escape') {
        setPlacingType(null);
        setSelectedTowerId(null);
      } else if (e.key === ' ') {
        e.preventDefault();
        setIsPaused((p) => !p);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [screenMode, showWiki]);

  // Gọi đợt tấn công tiếp theo
  const startNextWave = useCallback(() => {
    const g = gameRef.current;
    const lvl = LEVELS[g.levelIdx];
    if (g.gameStatus !== 'playing' || g.wave >= lvl.waves.length) return;
    if (g.waveInProgress && g.spawnQueue.length > 0) return;

    // Thưởng gọi đợt sớm nếu đợt trước vẫn còn quái
    if (g.waveInProgress && g.enemies.length > 0) {
      g.atp += 15;
      setAtp(g.atp);
      g.floatingTexts.push({
        x: CANVAS_W / 2,
        y: 80,
        text: 'Gọi đợt sớm! +15 ATP',
        color: '#fde047',
        alpha: 1,
        vy: -22
      });
    }

    const nextWaveIdx = g.wave;
    const waveGroups = lvl.waves[nextWaveIdx];
    const queue: { type: EnemyType; timeLeft: number }[] = [];
    let hasBoss = false;

    waveGroups.forEach((grp) => {
      if (grp.type === 'boss') hasBoss = true;
      for (let i = 0; i < grp.count; i++) {
        queue.push({
          type: grp.type,
          timeLeft: grp.delayStart + i * grp.interval
        });
      }
    });
    queue.sort((a, b) => a.timeLeft - b.timeLeft);

    g.spawnQueue = queue;
    g.wave = nextWaveIdx + 1;
    g.waveInProgress = true;
    setWave(g.wave);
    soundEngine.playPlace();

    if (hasBoss) {
      soundEngine.playBossAlert();
      setBossBanner(true);
      setTimeout(() => setBossBanner(false), 3800);
    }
  }, []);

  // Kỹ năng 1: Tiêm Vắc-xin
  const useVaccineSkill = () => {
    const g = gameRef.current;
    if (g.vaccineCd > 0 || g.gameStatus !== 'playing') return;
    g.vaccineCd = 26;
    g.vaccineActive = 10;
    g.atp += 40;
    setVaccineCd(26);
    setVaccineActiveTimer(10);
    setAtp(g.atp);

    g.shockwaves.push({
      x: CANVAS_W / 2,
      y: CANVAS_H / 2,
      radius: 25,
      maxRadius: 720,
      color: '#fde047',
      alpha: 0.95,
      lineWidth: 6
    });
    g.screenFlash = { color: 'rgba(250, 204, 21, 0.25)', alpha: 1 };
    soundEngine.playVaccine();
    showToast('Tiêm Vắc-xin! +40 ATP & Tăng tốc độ + sát thương toàn đội hình trong 10s!', 'success');
  };

  // Kỹ năng 2: Thuốc Kháng Sinh
  const useAntibioticSkill = () => {
    const g = gameRef.current;
    if (g.antibioticCd > 0 || g.gameStatus !== 'playing') return;
    g.antibioticCd = 20;
    setAntibioticCd(20);
    g.shakeTime = 0.35;
    g.shakeIntensity = 7;
    g.screenFlash = { color: 'rgba(74, 222, 128, 0.3)', alpha: 1 };
    g.shockwaves.push({
      x: CANVAS_W / 2,
      y: CANVAS_H / 2,
      radius: 20,
      maxRadius: 700,
      color: '#4ade80',
      alpha: 0.9,
      lineWidth: 7
    });
    soundEngine.playAntibiotic();

    let killed = 0;
    let virusImmune = false;
    for (let i = g.enemies.length - 1; i >= 0; i--) {
      const e = g.enemies[i];
      const cfg = ENEMY_CONFIGS[e.type];
      if (!cfg.immuneToAntibiotic) {
        killed++;
        g.atp += cfg.reward;
        g.kills++;
        g.floatingTexts.push({ x: e.x, y: e.y - 10, text: `+${cfg.reward} ATP`, color: '#4ade80', alpha: 1, vy: -30 });
        for (let p = 0; p < 10; p++) {
          g.particles.push({
            x: e.x,
            y: e.y,
            vx: (Math.random() - 0.5) * 160,
            vy: (Math.random() - 0.5) * 160,
            radius: 3 + Math.random() * 3,
            color: cfg.color,
            alpha: 1,
            life: 0.5,
            maxLife: 0.5
          });
        }
        g.enemies.splice(i, 1);
      } else if (cfg.isVirus) {
        virusImmune = true;
        g.floatingTexts.push({ x: e.x, y: e.y - 18, text: 'MIỄN NHIỄM!', color: '#f0abfc', alpha: 1, vy: -24 });
      }
    }
    setAtp(g.atp);
    setKillsCount(g.kills);

    const newRes = Math.min(100, g.resistance + 35);
    g.resistance = newRes;
    setResistance(newRes);

    if (newRes >= 100) {
      soundEngine.playBossAlert();
      g.shakeTime = 0.5;
      g.shakeIntensity = 10;
      showToast('CẢNH BÁO ĐỎ: Lạm dụng Kháng sinh (100%)! Siêu vi khuẩn MRSA vừa đột biến xuất hiện!', 'warning');
      const startPt = LEVELS[g.levelIdx].path[0];
      const scfg = ENEMY_CONFIGS.superbug;
      g.enemies.push({
        id: `mrsa-${Date.now()}`,
        type: 'superbug',
        x: startPt.x,
        y: startPt.y,
        hp: scfg.hp,
        maxHp: scfg.hp,
        speed: scfg.speed,
        pathIndex: 1,
        distanceTraveled: 0,
        slowTimer: 0,
        hitFlash: 0,
        wobblePhase: 0
      });
      g.resistance = 40;
      setResistance(40);
    } else if (virusImmune && killed === 0) {
      showToast('Kháng sinh KHÔNG diệt được Virus! Nguy cơ kháng thuốc tăng +35%.', 'warning');
    } else {
      showToast(`Kháng sinh đã diệt ${killed} Vi khuẩn thường! (+35% Nguy cơ Kháng thuốc)`, 'info');
    }
  };

  // Nâng cấp & Bán tháp
  const upgradeSelectedTower = () => {
    const g = gameRef.current;
    if (!selectedTowerId) return;
    const t = g.towers.find((tw) => tw.id === selectedTowerId);
    if (!t || t.level >= 3) return;
    const cost = Math.round(TOWER_CONFIGS[t.type].cost * (t.level === 1 ? 0.85 : 1.3));
    if (g.atp < cost) {
      showToast(`Cần ${cost} ATP để nâng cấp!`, 'warning');
      return;
    }
    g.atp -= cost;
    t.level += 1;
    t.totalInvested += cost;
    setAtp(g.atp);
    soundEngine.playUpgrade();
    g.shockwaves.push({ x: t.x, y: t.y, radius: 12, maxRadius: 55, color: '#fde047', alpha: 0.95 });
    g.floatingTexts.push({ x: t.x, y: t.y - 24, text: `CẤP ${t.level}!`, color: '#fde047', alpha: 1, vy: -32 });
    setSelectedTowerId(null);
  };

  const sellSelectedTower = () => {
    const g = gameRef.current;
    if (!selectedTowerId) return;
    const idx = g.towers.findIndex((tw) => tw.id === selectedTowerId);
    if (idx === -1) return;
    const t = g.towers[idx];
    const refund = Math.round(t.totalInvested * 0.7);
    g.atp += refund;
    setAtp(g.atp);
    g.towers.splice(idx, 1);
    g.floatingTexts.push({ x: t.x, y: t.y - 16, text: `+${refund} ATP`, color: '#34d399', alpha: 1, vy: -28 });
    setSelectedTowerId(null);
  };

  // Tương tác chuột / chạm trên Canvas
  const getCanvasCoords = (e: React.MouseEvent<HTMLCanvasElement>): Point | null => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * CANVAS_W,
      y: ((e.clientY - rect.top) / rect.height) * CANVAS_H
    };
  };

  const handleCanvasMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (screenMode !== 'playing') return;
    gameRef.current.mousePos = getCanvasCoords(e);
  };

  // Xử lý một điểm chạm/click. Trên cảm ứng: chạm để xem trước, bấm "Đặt tháp" để xác nhận.
  const handleCanvasPoint = (pt: Point, confirmed = false) => {
    if (screenMode !== 'playing' || gameRef.current.gameStatus !== 'playing') return;
    const g = gameRef.current;
    const lvl = LEVELS[g.levelIdx];

    if (g.placingType) {
      if (pointerTypeRef.current === 'touch' && !confirmed) {
        g.mousePos = pt;
        setTouchPending(true);
        return;
      }
      const cfg = TOWER_CONFIGS[g.placingType];
      if (!isPlacementValid(pt.x, pt.y, lvl.path, g.towers)) {
        showToast('Vị trí không hợp lệ! Hãy đặt ngoài lòng mạch máu và không đè tháp khác.', 'warning');
        return;
      }
      if (g.atp < cfg.cost) {
        showToast('Không đủ năng lượng ATP!', 'warning');
        return;
      }
      g.atp -= cfg.cost;
      setAtp(g.atp);
      g.towers.push({
        id: `t-${Date.now()}-${Math.random()}`,
        x: pt.x,
        y: pt.y,
        type: g.placingType,
        level: 1,
        totalInvested: cfg.cost,
        cooldown: 0,
        atpTimer: 5.0,
        pulseAnim: 1,
        angle: 0
      });
      g.shockwaves.push({ x: pt.x, y: pt.y, radius: 10, maxRadius: 52, color: cfg.color, alpha: 0.9 });
      soundEngine.playPlace();
      setPlacingType(null);
      return;
    }

    // Chọn tháp đã đặt để nâng cấp / bán
    // Vùng chọn tháp tối thiểu ~24px trên màn hình để ngón tay dễ chạm
    const rect = canvasRef.current?.getBoundingClientRect();
    const scale = rect && rect.width > 0 ? rect.width / CANVAS_W : 1;
    const hitR = Math.max(26, 24 / scale);
    const clickedTower = g.towers.find((t) => Math.hypot(t.x - pt.x, t.y - pt.y) <= hitR);
    setSelectedTowerId(clickedTower ? clickedTower.id : null);
  };
  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const pt = getCanvasCoords(e);
    if (pt) handleCanvasPoint(pt);
  };

  // ============================================================================
  // 6. VÒNG LẶP 60FPS & RENDER HI-DPI CANVAS
  // ============================================================================
  useEffect(() => {
    let animId: number;
    let lastTime = performance.now();
    let uiAcc = 0;

    const spawnParticles = (x: number, y: number, color: string, count = 12) => {
      const g = gameRef.current;
      for (let i = 0; i < count; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = 40 + Math.random() * 140;
        g.particles.push({
          x,
          y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          radius: 2 + Math.random() * 3.5,
          color,
          alpha: 1,
          life: 0.4 + Math.random() * 0.3,
          maxLife: 0.7
        });
      }
    };

    const damageEnemy = (enemy: EnemyEntity, rawDmg: number, ignoreArmor: boolean, fromTower: boolean) => {
      const g = gameRef.current;
      const cfg = ENEMY_CONFIGS[enemy.type];
      let dmg = rawDmg;

      if (fromTower && g.vaccineActive > 0) dmg *= 1.35;
      if (!ignoreArmor && cfg.armor > 0) {
        dmg = Math.max(4, dmg - cfg.armor);
      }

      enemy.hp -= dmg;
      enemy.hitFlash = 0.12;

      if (enemy.hp <= 0) {
        const idx = g.enemies.indexOf(enemy);
        if (idx !== -1) {
          g.enemies.splice(idx, 1);
          g.atp += cfg.reward;
          g.kills += 1;
          soundEngine.playPop();
          spawnParticles(enemy.x, enemy.y, cfg.color, enemy.type === 'boss' ? 40 : 12);
          if (enemy.type === 'boss') {
            g.shakeTime = 0.55;
            g.shakeIntensity = 12;
            g.shockwaves.push({ x: enemy.x, y: enemy.y, radius: 20, maxRadius: 240, color: '#ef4444', alpha: 1, lineWidth: 6 });
          }
          g.floatingTexts.push({
            x: enemy.x,
            y: enemy.y - 12,
            text: `+${cfg.reward} ATP`,
            color: '#fde047',
            alpha: 1,
            vy: -32
          });
        }
      }
    };

    const update = (dt: number) => {
      const g = gameRef.current;
      g.time += dt;

      // Hồng cầu & Bọt huyết tương luôn chuyển động (kể cả ở Title Screen)
      g.rbcs.forEach((rbc) => {
        rbc.x += rbc.speed * dt;
        rbc.angle += rbc.rotSpeed * dt;
        if (rbc.x > CANVAS_W + 40) {
          rbc.x = -40;
          rbc.y = Math.random() * CANVAS_H;
        }
      });
      g.bubbles.forEach((b) => {
        b.x += b.speed * dt;
        b.y += Math.sin(g.time * 2 + b.x * 0.02) * 8 * dt;
        if (b.x > CANVAS_W + 10) {
          b.x = -10;
          b.y = Math.random() * CANVAS_H;
        }
      });

      if (g.shakeTime > 0) g.shakeTime = Math.max(0, g.shakeTime - dt);
      if (g.heartFlash > 0) g.heartFlash = Math.max(0, g.heartFlash - dt * 2.5);
      if (g.screenFlash.alpha > 0) g.screenFlash.alpha = Math.max(0, g.screenFlash.alpha - dt * 1.8);

      if (g.screenMode !== 'playing' || g.isPaused || g.gameStatus !== 'playing') return;

      const lvl = LEVELS[g.levelIdx];
      const sdt = dt * g.gameSpeed;

      if (g.vaccineCd > 0) g.vaccineCd = Math.max(0, g.vaccineCd - sdt);
      if (g.vaccineActive > 0) g.vaccineActive = Math.max(0, g.vaccineActive - sdt);
      if (g.antibioticCd > 0) g.antibioticCd = Math.max(0, g.antibioticCd - sdt);

      // Spawn enemies
      if (g.spawnQueue.length > 0) {
        for (let i = g.spawnQueue.length - 1; i >= 0; i--) {
          g.spawnQueue[i].timeLeft -= sdt;
          if (g.spawnQueue[i].timeLeft <= 0) {
            const item = g.spawnQueue.splice(i, 1)[0];
            const ecfg = ENEMY_CONFIGS[item.type];
            const start = lvl.path[0];
            g.enemies.push({
              id: `e-${Date.now()}-${Math.random()}`,
              type: item.type,
              x: start.x,
              y: start.y,
              hp: ecfg.hp,
              maxHp: ecfg.hp,
              speed: ecfg.speed,
              pathIndex: 1,
              distanceTraveled: 0,
              slowTimer: 0,
              hitFlash: 0,
              wobblePhase: Math.random() * Math.PI * 2
            });
          }
        }
      }

      // Move enemies
      for (let i = g.enemies.length - 1; i >= 0; i--) {
        const e = g.enemies[i];
        e.wobblePhase += sdt * 7;
        if (e.slowTimer > 0) e.slowTimer = Math.max(0, e.slowTimer - sdt);
        if (e.hitFlash > 0) e.hitFlash = Math.max(0, e.hitFlash - sdt);

        const targetPt = lvl.path[e.pathIndex];
        if (!targetPt) continue;
        const dx = targetPt.x - e.x;
        const dy = targetPt.y - e.y;
        const dist = Math.hypot(dx, dy);
        const moveStep = e.speed * (e.slowTimer > 0 ? 0.58 : 1) * sdt;

        if (dist <= moveStep) {
          e.x = targetPt.x;
          e.y = targetPt.y;
          e.distanceTraveled += dist;
          e.pathIndex += 1;
          if (e.pathIndex >= lvl.path.length) {
            const heartDmg = e.type === 'boss' ? 10 : e.type === 'superbug' ? 3 : 1;
            g.hp = Math.max(0, g.hp - heartDmg);
            g.enemies.splice(i, 1);
            g.heartFlash = 1;
            g.shakeTime = 0.25;
            g.shakeIntensity = 6;
            soundEngine.playHeartThud();
            if (g.hp <= 0) {
              g.gameStatus = 'lost';
              setHp(0);
              setGameStatus('lost');
            }
          }
        } else {
          e.x += (dx / dist) * moveStep;
          e.y += (dy / dist) * moveStep;
          e.distanceTraveled += moveStep;
        }
      }

      // Check wave clear / victory
      if (g.waveInProgress && g.spawnQueue.length === 0 && g.enemies.length === 0) {
        g.waveInProgress = false;
        if (g.wave >= lvl.waves.length) {
          g.gameStatus = 'won';
          soundEngine.playVictory();
          const earnedStars = g.hp >= 17 ? 3 : g.hp >= 10 ? 2 : 1;
          setLevelStars((prev) => ({ ...prev, [g.levelIdx]: Math.max(prev[g.levelIdx] || 0, earnedStars) }));
          setGameStatus('won');
          const name = playerNameRef.current.trim();
          if (name.length >= 2) {
            postScore({ name, level: g.levelIdx, hp: g.hp, kills: g.kills, seconds: g.time })
              .then((r) => setScoreResult(r))
              .catch((e: Error) => setScoreError(e.message));
          }
        } else {
          g.atp += 30;
          g.floatingTexts.push({
            x: CANVAS_W / 2,
            y: 90,
            text: `Hoàn thành Đợt ${g.wave}! +30 ATP`,
            color: '#34d399',
            alpha: 1,
            vy: -18
          });
        }
      }

      // Towers logic
      g.towers.forEach((t) => {
        const cfg = TOWER_CONFIGS[t.type];
        const lvMult = 1 + (t.level - 1) * 0.45;
        const range = cfg.range * (1 + (t.level - 1) * 0.12);
        if (t.pulseAnim > 0) t.pulseAnim = Math.max(0, t.pulseAnim - sdt * 3.5);
        t.angle += sdt * (t.type === 'tcell' ? 1.4 : 0.8);

        let speedBuff = g.vaccineActive > 0 ? 1.3 : 1;
        if (t.type !== 'memory') {
          const nearMemory = g.towers.some(
            (m) => m.type === 'memory' && Math.hypot(m.x - t.x, m.y - t.y) <= TOWER_CONFIGS.memory.range * (1 + (m.level - 1) * 0.12)
          );
          if (nearMemory) speedBuff *= 1.28;
        }

        if (t.type === 'memory') {
          t.atpTimer -= sdt;
          if (t.atpTimer <= 0 && g.waveInProgress) {
            const gen = 12 + (t.level - 1) * 6;
            g.atp += gen;
            t.atpTimer = 5.0;
            t.pulseAnim = 1;
            g.floatingTexts.push({ x: t.x, y: t.y - 22, text: `+${gen} ATP`, color: '#fde047', alpha: 1, vy: -26 });
          }
          return;
        }

        t.cooldown -= sdt * speedBuff;
        if (t.cooldown > 0) return;

        const inRange = g.enemies.filter((e) => Math.hypot(e.x - t.x, e.y - t.y) <= range);
        if (inRange.length === 0) return;
        inRange.sort((a, b) => b.distanceTraveled - a.distanceTraveled);
        const target = inRange[0];

        if (t.type === 'macrophage') {
          t.cooldown = cfg.fireRate;
          t.pulseAnim = 1;
          soundEngine.playMacrophage();
          g.shockwaves.push({ x: t.x, y: t.y, radius: 14, maxRadius: range, color: cfg.secondaryColor, alpha: 0.85, lineWidth: 3.5 });
          inRange.forEach((e) => {
            const bonus = e.type === 'bacteria' ? 1.35 : 1;
            damageEnemy(e, cfg.damage * lvMult * bonus, false, true);
          });
        } else if (t.type === 'bcell') {
          t.cooldown = cfg.fireRate;
          t.pulseAnim = 1;
          soundEngine.playAntibody();
          g.projectiles.push({
            id: `p-${Date.now()}-${Math.random()}`,
            x: t.x,
            y: t.y,
            targetId: target.id,
            speed: 410,
            damage: cfg.damage * lvMult,
            type: 'antibody',
            color: cfg.secondaryColor,
            angle: Math.atan2(target.y - t.y, target.x - t.x),
            spin: 0,
            trail: []
          });
        } else if (t.type === 'tcell') {
          t.cooldown = cfg.fireRate;
          t.pulseAnim = 1;
          soundEngine.playLaser();
          g.projectiles.push({
            id: `l-${Date.now()}-${Math.random()}`,
            x: t.x,
            y: t.y,
            targetId: target.id,
            speed: 0,
            damage: 0,
            type: 'tcell_laser',
            color: cfg.color,
            angle: 0,
            spin: 0,
            life: 0.18,
            targetX: target.x,
            targetY: target.y,
            trail: []
          });
          const bonus = target.type === 'superbug' || target.type === 'boss' ? 1.3 : 1;
          damageEnemy(target, cfg.damage * lvMult * bonus, true, true);
          spawnParticles(target.x, target.y, '#fda4af', 7);
          if (target.type === 'superbug' || target.type === 'boss') {
            g.floatingTexts.push({ x: target.x, y: target.y - 24, text: 'XUYÊN GIÁP!', color: '#fda4af', alpha: 0.9, vy: -20 });
          }
        }
      });

      // Projectiles
      for (let i = g.projectiles.length - 1; i >= 0; i--) {
        const p = g.projectiles[i];
        if (p.type === 'tcell_laser') {
          p.life = (p.life || 0) - sdt;
          if (p.life <= 0) g.projectiles.splice(i, 1);
          continue;
        }
        const target = g.enemies.find((e) => e.id === p.targetId);
        if (!target) {
          g.projectiles.splice(i, 1);
          continue;
        }
        p.trail.push({ x: p.x, y: p.y });
        if (p.trail.length > 6) p.trail.shift();
        p.spin += sdt * 14;

        const dx = target.x - p.x;
        const dy = target.y - p.y;
        const dist = Math.hypot(dx, dy);
        if (dist <= p.speed * sdt + 8) {
          const isVirus = ENEMY_CONFIGS[target.type].isVirus;
          target.slowTimer = Math.max(target.slowTimer, 2.5);
          damageEnemy(target, p.damage * (isVirus ? 1.4 : 1), false, true);
          spawnParticles(target.x, target.y, '#67e8f9', 6);
          g.projectiles.splice(i, 1);
        } else {
          p.x += (dx / dist) * p.speed * sdt;
          p.y += (dy / dist) * p.speed * sdt;
        }
      }

      // Particles, shockwaves, texts
      for (let i = g.particles.length - 1; i >= 0; i--) {
        const pt = g.particles[i];
        pt.x += pt.vx * sdt;
        pt.y += pt.vy * sdt;
        pt.life -= sdt;
        pt.alpha = Math.max(0, pt.life / pt.maxLife);
        if (pt.life <= 0) g.particles.splice(i, 1);
      }
      for (let i = g.shockwaves.length - 1; i >= 0; i--) {
        const sw = g.shockwaves[i];
        sw.radius += (sw.maxRadius - sw.radius) * Math.min(1, sdt * 7.5);
        sw.alpha -= sdt * 2.1;
        if (sw.alpha <= 0) g.shockwaves.splice(i, 1);
      }
      for (let i = g.floatingTexts.length - 1; i >= 0; i--) {
        const ft = g.floatingTexts[i];
        ft.y += ft.vy * sdt;
        ft.alpha -= sdt * 0.95;
        if (ft.alpha <= 0) g.floatingTexts.splice(i, 1);
      }

      // Sync UI every 100ms
      uiAcc += dt;
      if (uiAcc >= 0.1) {
        uiAcc = 0;
        setHp(g.hp);
        setAtp(g.atp);
        setKillsCount(g.kills);
        setVaccineCd(Math.ceil(g.vaccineCd));
        setVaccineActiveTimer(Math.ceil(g.vaccineActive));
        setAntibioticCd(Math.ceil(g.antibioticCd));
        const boss = g.enemies.find((e) => e.type === 'boss');
        setBossInfo(boss ? { hp: Math.max(0, Math.ceil(boss.hp)), maxHp: boss.maxHp } : null);
      }
    };

    const draw = () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const cssW = canvas.getBoundingClientRect().width || CANVAS_W;
      const dpr = Math.min(2.5, Math.max(1, (cssW * (window.devicePixelRatio || 1)) / CANVAS_W));
      const targetW = Math.round(CANVAS_W * dpr);
      const targetH = Math.round(CANVAS_H * dpr);
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }

      ctx.save();
      ctx.scale(dpr, dpr);

      const g = gameRef.current;
      const lvl = LEVELS[g.levelIdx];

      // Screen shake
      if (g.shakeTime > 0) {
        const sx = (Math.random() - 0.5) * g.shakeIntensity;
        const sy = (Math.random() - 0.5) * g.shakeIntensity;
        ctx.translate(sx, sy);
      }

      // 1. Nền mạch máu Crimson-Navy có chiều sâu
      const bgGrad = ctx.createRadialGradient(CANVAS_W * 0.5, CANVAS_H * 0.45, 50, CANVAS_W * 0.5, CANVAS_H * 0.5, 620);
      bgGrad.addColorStop(0, '#3a0b20');
      bgGrad.addColorStop(0.55, '#1c0615');
      bgGrad.addColorStop(1, '#09030f');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

      // 2. Tế bào Hồng cầu 3D biconcave (2 lớp parallax) & Bọt huyết tương
      g.rbcs.forEach((rbc) => {
        ctx.save();
        ctx.translate(rbc.x, rbc.y);
        ctx.rotate(rbc.angle);
        ctx.fillStyle = `rgba(225, 29, 72, ${rbc.alpha})`;
        ctx.beginPath();
        ctx.ellipse(0, 0, rbc.rx, rbc.ry, 0, 0, Math.PI * 2);
        ctx.fill();
        // Lõm giữa biconcave
        ctx.fillStyle = `rgba(90, 10, 35, ${rbc.alpha * 1.15})`;
        ctx.beginPath();
        ctx.ellipse(0, 0, rbc.rx * 0.48, rbc.ry * 0.48, 0, 0, Math.PI * 2);
        ctx.fill();
        // Specular highlight
        ctx.fillStyle = `rgba(255, 200, 215, ${rbc.alpha * 0.65})`;
        ctx.beginPath();
        ctx.ellipse(-rbc.rx * 0.25, -rbc.ry * 0.25, rbc.rx * 0.22, rbc.ry * 0.14, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      });

      g.bubbles.forEach((b) => {
        ctx.fillStyle = `rgba(103, 232, 249, ${b.alpha})`;
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
        ctx.fill();
      });

      // Nếu đang ở Title Screen thì chỉ vẽ nền mạch máu sống động
      if (g.screenMode === 'title') {
        ctx.restore();
        return;
      }

      // 3. Đường mạch máu uốn lượn phát sáng
      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      lvl.path.forEach((pt, idx) => (idx === 0 ? ctx.moveTo(pt.x, pt.y) : ctx.lineTo(pt.x, pt.y)));
      // Viền ngoài phát sáng
      ctx.strokeStyle = 'rgba(244, 63, 94, 0.28)';
      ctx.lineWidth = PATH_HALF_WIDTH * 2 + 12;
      ctx.stroke();
      // Thành mạch tối
      ctx.strokeStyle = '#3b091c';
      ctx.lineWidth = PATH_HALF_WIDTH * 2;
      ctx.stroke();
      // Lòng mạch
      ctx.strokeStyle = '#5c1028';
      ctx.lineWidth = PATH_HALF_WIDTH * 2 - 12;
      ctx.stroke();
      // Dòng chảy hướng đi (chevrons / dash)
      ctx.strokeStyle = 'rgba(251, 113, 133, 0.26)';
      ctx.setLineDash([14, 22]);
      ctx.lineDashOffset = -g.time * 42;
      ctx.lineWidth = 4;
      ctx.stroke();
      ctx.restore();

      // Nút sinh học tại các khúc cua
      lvl.path.slice(1, -1).forEach((pt) => {
        ctx.fillStyle = 'rgba(251, 113, 133, 0.22)';
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 12, 0, Math.PI * 2);
        ctx.fill();
      });

      // 4. Trái Tim cơ quan đích với nhịp đập & sóng ECG lan tỏa
      const heartPt = lvl.path[lvl.path.length - 1];
      const beatFreq = g.hp <= 6 ? 8 : 4.5;
      const beatScale = 1 + Math.pow(Math.max(0, Math.sin(g.time * beatFreq)), 4) * 0.16;

      // Vòng sóng lan tỏa từ Trái Tim
      const rippleR = 26 + ((g.time * 28) % 34);
      ctx.save();
      ctx.strokeStyle = g.heartFlash > 0 ? 'rgba(239,68,68,0.8)' : 'rgba(244, 63, 94, 0.35)';
      ctx.lineWidth = 2;
      ctx.globalAlpha = Math.max(0, 1 - (rippleR - 26) / 34);
      ctx.beginPath();
      ctx.arc(heartPt.x + 8, heartPt.y, rippleR, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      ctx.save();
      ctx.translate(heartPt.x + 8, heartPt.y);
      ctx.scale(beatScale, beatScale);
      ctx.shadowColor = g.heartFlash > 0 ? '#ffffff' : '#f43f5e';
      ctx.shadowBlur = 24;
      ctx.fillStyle = g.heartFlash > 0 ? '#fecdd3' : '#e11d48';
      ctx.beginPath();
      ctx.moveTo(0, 16);
      ctx.bezierCurveTo(-28, -8, -24, -32, 0, -14);
      ctx.bezierCurveTo(24, -32, 28, -8, 0, 16);
      ctx.fill();
      // Highlight buồng tim
      ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
      ctx.beginPath();
      ctx.ellipse(-8, -10, 5, 3, -0.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // 5. Tia kết nối năng lượng của Tế Bào Nhớ (Memory Cell Tethers)
      g.towers
        .filter((t) => t.type === 'memory')
        .forEach((mem) => {
          const mRange = TOWER_CONFIGS.memory.range * (1 + (mem.level - 1) * 0.12);
          g.towers.forEach((other) => {
            if (other.id !== mem.id && other.type !== 'memory' && Math.hypot(other.x - mem.x, other.y - mem.y) <= mRange) {
              ctx.save();
              ctx.strokeStyle = 'rgba(250, 204, 21, 0.38)';
              ctx.lineWidth = 2;
              ctx.setLineDash([5, 6]);
              ctx.lineDashOffset = -g.time * 30;
              ctx.beginPath();
              ctx.moveTo(mem.x, mem.y);
              ctx.lineTo(other.x, other.y);
              ctx.stroke();
              ctx.restore();
            }
          });
        });

      // 6. Vòng tầm bắn của tháp đang chọn
      if (g.selectedTowerId) {
        const sel = g.towers.find((t) => t.id === g.selectedTowerId);
        if (sel) {
          const cfg = TOWER_CONFIGS[sel.type];
          const range = cfg.range * (1 + (sel.level - 1) * 0.12);
          ctx.save();
          ctx.beginPath();
          ctx.arc(sel.x, sel.y, range, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(255, 255, 255, 0.06)';
          ctx.fill();
          ctx.strokeStyle = cfg.secondaryColor;
          ctx.lineWidth = 1.5;
          ctx.setLineDash([6, 4]);
          ctx.stroke();
          ctx.restore();
        }
      }

      // 7. Vẽ các Tháp Miễn Dịch (Procedural Sprites)
      g.towers.forEach((t) => {
        const cfg = TOWER_CONFIGS[t.type];
        const scale = 1 + (t.level - 1) * 0.08 + t.pulseAnim * 0.16;
        ctx.save();
        ctx.translate(t.x, t.y);
        ctx.scale(scale, scale);
        ctx.shadowColor = cfg.color;
        ctx.shadowBlur = 16;

        // Vòng hào quang nâng cấp (Lv 2 & Lv 3)
        if (t.level >= 2) {
          ctx.strokeStyle = cfg.secondaryColor;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(0, 0, 24, t.angle, t.angle + Math.PI * 1.3);
          ctx.stroke();
        }
        if (t.level === 3) {
          ctx.strokeStyle = '#fde047';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(0, 0, 27, -t.angle, -t.angle + Math.PI * 1.5);
          ctx.stroke();
        }

        if (t.type === 'macrophage') {
          // Amoeba chân giả uốn lượn
          ctx.fillStyle = cfg.color;
          ctx.beginPath();
          for (let a = 0; a <= Math.PI * 2; a += 0.25) {
            const r = 18 + Math.sin(a * 5 + g.time * 4) * 3;
            const px = Math.cos(a) * r;
            const py = Math.sin(a) * r;
            if (a === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = '#064e3b';
          ctx.beginPath();
          ctx.arc(0, 0, 8, 0, Math.PI * 2);
          ctx.fill();
        } else if (t.type === 'bcell') {
          // Tế bào B phát sáng + kháng thể Y quay quanh
          ctx.fillStyle = cfg.color;
          ctx.beginPath();
          ctx.arc(0, 0, 18, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#164e63';
          ctx.beginPath();
          ctx.arc(0, 0, 8, 0, Math.PI * 2);
          ctx.fill();
          // 2 kháng thể quỹ đạo
          for (let k = 0; k < 2; k++) {
            const a = t.angle * 2 + k * Math.PI;
            ctx.fillStyle = '#e0f2fe';
            ctx.beginPath();
            ctx.arc(Math.cos(a) * 21, Math.sin(a) * 21, 3, 0, Math.PI * 2);
            ctx.fill();
          }
        } else if (t.type === 'tcell') {
          // Lục giác sắc nhọn với lõi năng lượng
          ctx.rotate(t.angle * 0.4);
          ctx.fillStyle = cfg.color;
          ctx.beginPath();
          for (let k = 0; k < 6; k++) {
            const a = (k * Math.PI) / 3;
            const px = Math.cos(a) * 20;
            const py = Math.sin(a) * 20;
            if (k === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = '#4c0519';
          ctx.beginPath();
          ctx.arc(0, 0, 8, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#fecdd3';
          ctx.beginPath();
          ctx.arc(0, 0, 3.5, 0, Math.PI * 2);
          ctx.fill();
        } else {
          // Tế bào Nhớ hình sao pha lê vàng
          ctx.rotate(t.angle * 0.5);
          ctx.fillStyle = cfg.color;
          ctx.beginPath();
          for (let k = 0; k < 10; k++) {
            const r = k % 2 === 0 ? 20 : 10;
            const a = (k * Math.PI) / 5;
            const px = Math.cos(a) * r;
            const py = Math.sin(a) * r;
            if (k === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = '#fef08a';
          ctx.beginPath();
          ctx.arc(0, 0, 5, 0, Math.PI * 2);
          ctx.fill();
        }

        // Chấm cấp độ
        ctx.shadowBlur = 0;
        ctx.rotate(0);
        for (let lv = 0; lv < t.level; lv++) {
          ctx.fillStyle = '#fde047';
          ctx.beginPath();
          ctx.arc(-7 + lv * 7, 25, 2.8, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      });

      // 8. Vẽ Mầm bệnh (Distinct Animated Pathogens)
      g.enemies.forEach((e) => {
        const cfg = ENEMY_CONFIGS[e.type];
        ctx.save();
        ctx.translate(e.x, e.y + Math.sin(e.wobblePhase) * 2);

        const fill = e.hitFlash > 0 ? '#ffffff' : e.slowTimer > 0 ? '#67e8f9' : cfg.color;
        ctx.fillStyle = fill;
        ctx.shadowColor = cfg.color;
        ctx.shadowBlur = 12;

        if (e.type === 'bacteria') {
          // Trực khuẩn hình que + đuôi roi vẫy
          ctx.beginPath();
          ctx.roundRect(-14, -7, 26, 14, 7);
          ctx.fill();
          ctx.strokeStyle = cfg.accentColor;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(-14, 0);
          ctx.quadraticCurveTo(-20, Math.sin(e.wobblePhase * 2) * 7, -26, 0);
          ctx.stroke();
        } else if (e.type === 'influenza') {
          // Virus Cúm gai xoay
          ctx.beginPath();
          ctx.arc(0, 0, cfg.radius - 2, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = fill;
          ctx.lineWidth = 2.2;
          for (let s = 0; s < 8; s++) {
            const a = (s * Math.PI) / 4 + g.time * 2.2;
            ctx.beginPath();
            ctx.moveTo(Math.cos(a) * (cfg.radius - 3), Math.sin(a) * (cfg.radius - 3));
            ctx.lineTo(Math.cos(a) * (cfg.radius + 5), Math.sin(a) * (cfg.radius + 5));
            ctx.stroke();
          }
        } else if (e.type === 'dengue') {
          // Đa giác sắc nhọn cam
          ctx.rotate(g.time * 2.5);
          ctx.beginPath();
          for (let k = 0; k < 6; k++) {
            const a = (k * Math.PI) / 3;
            const px = Math.cos(a) * cfg.radius;
            const py = Math.sin(a) * cfg.radius;
            if (k === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.closePath();
          ctx.fill();
        } else if (e.type === 'superbug') {
          // Siêu vi khuẩn MRSA giáp dày
          ctx.beginPath();
          ctx.arc(0, 0, cfg.radius, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#e2e8f0';
          ctx.lineWidth = 3.5;
          ctx.setLineDash([8, 4]);
          ctx.stroke();
        } else {
          // BOSS đa tầng xoay
          ctx.beginPath();
          ctx.arc(0, 0, cfg.radius, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#fca5a5';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(0, 0, cfg.radius + 7, g.time * 2, g.time * 2 + Math.PI * 1.4);
          ctx.stroke();
          ctx.fillStyle = '#450a0a';
          ctx.beginPath();
          ctx.arc(0, 0, 12, 0, Math.PI * 2);
          ctx.fill();
        }

        // Thanh máu mầm bệnh
        ctx.shadowBlur = 0;
        ctx.setLineDash([]);
        ctx.rotate(0);
        const bw = cfg.radius * 2.3;
        const ratio = Math.max(0, e.hp / e.maxHp);
        ctx.fillStyle = 'rgba(0,0,0,0.7)';
        ctx.fillRect(-bw / 2, -cfg.radius - 13, bw, 5);
        ctx.fillStyle = ratio > 0.5 ? '#4ade80' : ratio > 0.25 ? '#facc15' : '#ef4444';
        ctx.fillRect(-bw / 2, -cfg.radius - 13, bw * ratio, 5);
        ctx.restore();
      });

      // 9. Đạn Kháng thể chữ Y (với vệt băng) & Laser T-Cell
      g.projectiles.forEach((p) => {
        ctx.save();
        if (p.type === 'tcell_laser' && p.targetX !== undefined && p.targetY !== undefined) {
          ctx.strokeStyle = '#fda4af';
          ctx.shadowColor = '#f43f5e';
          ctx.shadowBlur = 16;
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(p.targetX, p.targetY);
          ctx.stroke();
        } else {
          // Frost trail
          if (p.trail.length > 1) {
            ctx.strokeStyle = 'rgba(103, 232, 249, 0.4)';
            ctx.lineWidth = 3;
            ctx.beginPath();
            p.trail.forEach((pt, idx) => (idx === 0 ? ctx.moveTo(pt.x, pt.y) : ctx.lineTo(pt.x, pt.y)));
            ctx.stroke();
          }
          ctx.translate(p.x, p.y);
          ctx.rotate(p.spin);
          ctx.strokeStyle = '#e0f2fe';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.moveTo(-6, 0);
          ctx.lineTo(2, 0);
          ctx.lineTo(8, -5);
          ctx.moveTo(2, 0);
          ctx.lineTo(8, 5);
          ctx.stroke();
        }
        ctx.restore();
      });

      // 10. Sóng xung kích, hạt nổ, chữ bay
      g.shockwaves.forEach((sw) => {
        ctx.save();
        ctx.beginPath();
        ctx.arc(sw.x, sw.y, sw.radius, 0, Math.PI * 2);
        ctx.strokeStyle = sw.color;
        ctx.globalAlpha = Math.max(0, sw.alpha);
        ctx.lineWidth = sw.lineWidth || 3;
        ctx.stroke();
        ctx.restore();
      });

      g.particles.forEach((pt) => {
        ctx.save();
        ctx.globalAlpha = pt.alpha;
        ctx.fillStyle = pt.color;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      });

      g.floatingTexts.forEach((ft) => {
        ctx.save();
        ctx.globalAlpha = Math.max(0, ft.alpha);
        ctx.fillStyle = ft.color;
        ctx.font = 'bold 13px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(ft.text, ft.x, ft.y);
        ctx.restore();
      });

      // 11. Vòng xem trước khi đang đặt tháp (Free Placement Preview)
      if (g.placingType && g.mousePos) {
        const cfg = TOWER_CONFIGS[g.placingType];
        const valid = isPlacementValid(g.mousePos.x, g.mousePos.y, lvl.path, g.towers);
        ctx.save();
        ctx.beginPath();
        ctx.arc(g.mousePos.x, g.mousePos.y, cfg.range, 0, Math.PI * 2);
        ctx.fillStyle = valid ? 'rgba(6, 182, 212, 0.14)' : 'rgba(244, 63, 94, 0.18)';
        ctx.fill();
        ctx.strokeStyle = valid ? '#22d3ee' : '#f43f5e';
        ctx.lineWidth = 2;
        ctx.setLineDash([6, 4]);
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(g.mousePos.x, g.mousePos.y, 18, 0, Math.PI * 2);
        ctx.fillStyle = valid ? cfg.color : '#ef4444';
        ctx.globalAlpha = 0.7;
        ctx.fill();
        ctx.restore();
      }

      // Flash toàn màn hình
      if (g.screenFlash.alpha > 0) {
        ctx.save();
        ctx.globalAlpha = g.screenFlash.alpha;
        ctx.fillStyle = g.screenFlash.color;
        ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
        ctx.restore();
      }

      ctx.restore();
    };

    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      update(dt);
      draw();
      animId = requestAnimationFrame(loop);
    };
    animId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animId);
  }, []);

  const currentLevel = LEVELS[levelIdx];
  const selectedTower = selectedTowerId ? gameRef.current.towers.find((t) => t.id === selectedTowerId) : null;
  const upgradeCost =
    selectedTower && selectedTower.level < 3
      ? Math.round(TOWER_CONFIGS[selectedTower.type].cost * (selectedTower.level === 1 ? 0.85 : 1.3))
      : 0;
  const sellValue = selectedTower ? Math.round(selectedTower.totalInvested * 0.7) : 0;
  const earnedStars = hp >= 17 ? 3 : hp >= 10 ? 2 : 1;

  // ============================================================================
  // 7. GIAO DIỆN GLASSMORPHISM MEDICAL SCI-FI
  // ============================================================================
  return (
    <div
      className="game-root min-h-[100dvh] bg-[#09030f] text-slate-100 flex flex-col items-center justify-center py-1.5 sm:py-4 font-sans select-none relative overflow-hidden"
      style={{ paddingLeft: 'max(var(--pad), env(safe-area-inset-left))', paddingRight: 'max(var(--pad), env(safe-area-inset-right))' }}
    >
      {/* Khung chính */}
      <div className={`game-frame ${screenMode === 'playing' ? 'is-playing' : ''} w-full flex flex-col gap-1.5 sm:gap-2.5 z-10`}>
        {portraitPhone && screenMode === 'playing' && !hideRotateHint && (
          <div className="flex items-center justify-between gap-2 text-[11px] bg-cyan-950/70 border border-cyan-400/40 text-cyan-200 rounded-xl px-3 py-1.5">
            <span>Xoay ngang điện thoại để màn chơi to và dễ thao tác hơn.</span>
            <button onClick={() => setHideRotateHint(true)} className="font-bold text-cyan-100 cursor-pointer">
              Đóng
            </button>
          </div>
        )}
        {/* ==================== TOP HUD (KHI ĐANG CHƠI) ==================== */}
        {screenMode === 'playing' && (
          <header className="hud-bar bg-slate-900/75 backdrop-blur-xl border border-rose-500/30 rounded-2xl px-2 sm:px-3.5 py-1.5 sm:py-2 flex flex-wrap items-center justify-between gap-1.5 sm:gap-2.5 shadow-xl shadow-rose-950/40">
            <div className="flex items-center gap-2.5">
              <button
                onClick={() => setScreenMode('title')}
                className="p-2 rounded-xl bg-slate-800/80 hover:bg-slate-700 border border-slate-700 text-slate-300 cursor-pointer"
                title="Về màn hình chính"
              >
                <Home className="w-4 h-4" />
              </button>
              <div>
                <h1 className="text-xs sm:text-sm font-extrabold text-white leading-tight">{currentLevel.name}</h1>
                <p className="text-[11px] text-rose-300 font-medium">
                  Đợt {wave}/{currentLevel.waves.length} • Đã diệt: {killsCount}
                </p>
              </div>
            </div>

            {/* Chỉ số Sinh tồn + Mini SVG ECG */}
            <div className="flex items-center gap-2.5 flex-wrap">
              <div className="flex items-center gap-2 bg-rose-950/70 border border-rose-500/40 px-3 py-1 rounded-xl">
                <Heart className={`w-4 h-4 text-rose-400 fill-rose-500 ${hp <= 6 ? 'animate-ping' : 'animate-pulse'}`} />
                <span className="text-xs sm:text-sm font-black text-white">{hp}/20</span>
                {/* Mini SVG ECG */}
                <svg width="38" height="16" viewBox="0 0 40 16" className="hidden sm:block">
                  <polyline
                    points="0,9 10,9 14,2 18,14 22,6 26,9 40,9"
                    fill="none"
                    stroke={hp <= 6 ? '#f43f5e' : '#34d399'}
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </div>

              <div className="flex items-center gap-1.5 bg-amber-950/60 border border-amber-500/40 px-3 py-1 rounded-xl">
                <Zap className="w-4 h-4 text-amber-400 fill-amber-400" />
                <span className="text-xs sm:text-sm font-black text-amber-300">{atp} ATP</span>
              </div>

              {/* Thanh Nguy cơ Kháng thuốc */}
              <div className="flex flex-col min-w-[96px] sm:min-w-[125px] bg-slate-800/80 border border-slate-700 px-2.5 py-1 rounded-xl">
                <div className="flex justify-between text-[10px] font-bold">
                  <span className="text-slate-300 flex items-center gap-1">
                    <AlertTriangle className="w-3 h-3 text-amber-400" /> Kháng thuốc
                  </span>
                  <span className={resistance >= 70 ? 'text-rose-400 animate-pulse' : 'text-amber-300'}>
                    {resistance}%
                  </span>
                </div>
                <div className="w-full h-1.5 bg-slate-700 rounded-full overflow-hidden mt-1">
                  <div
                    className={`h-full transition-all duration-300 ${resistance >= 70 ? 'bg-rose-500' : 'bg-amber-400'}`}
                    style={{ width: `${resistance}%` }}
                  />
                </div>
              </div>
            </div>

            {/* Điều khiển nhanh */}
            <div className="flex items-center gap-1.5">
              <button
                onClick={startNextWave}
                disabled={gameStatus !== 'playing' || wave >= currentLevel.waves.length}
                className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-rose-500 to-orange-500 hover:from-rose-400 hover:to-orange-400 disabled:opacity-40 text-white font-extrabold text-xs shadow-md cursor-pointer"
              >
                <span className="hidden sm:inline">
                  {wave === 0 ? 'Bắt đầu Đợt 1' : wave < currentLevel.waves.length ? 'Gọi Đợt Sớm' : 'Đợt Cuối'}
                </span>
                <span className="sm:hidden">{wave === 0 ? 'Bắt đầu' : wave < currentLevel.waves.length ? 'Gọi sớm' : 'Cuối'}</span>
              </button>
              <button
                onClick={() => setGameSpeed(gameSpeed === 1 ? 2 : 1)}
                className={`px-2.5 py-1.5 rounded-xl text-xs font-bold border cursor-pointer ${
                  gameSpeed === 2 ? 'bg-cyan-500/20 border-cyan-400 text-cyan-300' : 'bg-slate-800 border-slate-700 text-slate-300'
                }`}
              >
                <FastForward className="w-3.5 h-3.5 inline mr-0.5" />
                {gameSpeed}x
              </button>
              <button
                onClick={() => setIsPaused(!isPaused)}
                className="p-2 sm:p-1.5 rounded-xl bg-slate-800 border border-slate-700 text-slate-200 cursor-pointer"
              >
                {isPaused ? <Play className="w-4 h-4 text-emerald-400" /> : <Pause className="w-4 h-4" />}
              </button>
              <button
                onClick={() => setIsMuted(!isMuted)}
                className="p-2 sm:p-1.5 rounded-xl bg-slate-800 border border-slate-700 text-slate-200 cursor-pointer"
              >
                {isMuted ? <VolumeX className="w-4 h-4 text-rose-400" /> : <Volume2 className="w-4 h-4 text-emerald-400" />}
              </button>
              <button
                onClick={() => setShowWiki(true)}
                className="px-2.5 py-2 sm:py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold flex items-center gap-1 cursor-pointer"
              >
                <BookOpen className="w-3.5 h-3.5" /> <span className="hidden sm:inline">Wiki</span>
              </button>
              {canFullscreen && (
                <button
                  onClick={toggleFullscreen}
                  title="Toàn màn hình"
                  className="p-2 sm:p-1.5 rounded-xl bg-slate-800 border border-slate-700 text-slate-200 cursor-pointer"
                >
                  {isFullscreen ? <Minimize className="w-4 h-4" /> : <Maximize className="w-4 h-4" />}
                </button>
              )}
            </div>
          </header>
        )}

        {/* ==================== KHUNG CANVAS CHÍNH ==================== */}
        <div className="game-stage relative w-full aspect-[1000/560] bg-[#09030f] rounded-3xl overflow-hidden border-2 border-rose-500/35 shadow-[0_0_50px_rgba(225,29,72,0.2)]">
          <canvas
            ref={canvasRef}
            onPointerDown={(e) => {
              pointerTypeRef.current = e.pointerType;
            }}
            onPointerMove={(e) => {
              pointerTypeRef.current = e.pointerType;
              if (e.pointerType !== 'touch') handleCanvasMouseMove(e);
              else if (e.buttons > 0 && gameRef.current.placingType) {
                const pt = getCanvasCoords(e);
                if (pt) {
                  gameRef.current.mousePos = pt;
                  setTouchPending(true);
                }
              }
            }}
            onClick={handleCanvasClick}
            onContextMenu={(e) => {
              e.preventDefault();
              setPlacingType(null);
              setSelectedTowerId(null);
            }}
            className={`w-full h-full block touch-none ${placingType ? 'cursor-crosshair' : 'cursor-pointer'}`}
          />

          {/* ==================== MÀN HÌNH TIÊU ĐỀ (ANIMATED TITLE SCREEN) ==================== */}
          {screenMode === 'title' && (
            <div className="title-overlay inset-0 z-20 flex flex-col items-center p-3 sm:p-5 bg-slate-950/70 backdrop-blur-[2px]">
              <div className="my-auto w-full flex flex-col items-center">
              <div className="text-center mb-3 sm:mb-6">
                <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-rose-500/20 border border-rose-400/40 text-rose-300 text-xs font-bold mb-3">
                  <Sparkles className="w-3.5 h-3.5" /> EdTech • HealthTech Tower Defense
                </div>
                <h1 className="text-3xl sm:text-5xl font-black tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-rose-400 via-pink-200 to-cyan-300 drop-shadow-lg">
                  BioGuard
                </h1>
                <p className="text-sm sm:text-base font-bold text-slate-200 mt-1">
                  Đại Chiến Hệ Miễn Dịch
                </p>
              </div>

              {/* Chọn 3 Màn chơi */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 sm:gap-3 w-full max-w-3xl mb-3 sm:mb-5">
                {LEVELS.map((lvl, idx) => (
                  <button
                    key={lvl.id}
                    onClick={() => startLevel(idx)}
                    className="group bg-slate-900/80 hover:bg-slate-800/90 backdrop-blur-md border border-rose-500/30 hover:border-cyan-400/60 rounded-2xl p-4 text-left transition-all hover:-translate-y-1 shadow-xl cursor-pointer"
                  >
                    <div className="flex justify-between items-center mb-1.5">
                      <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-rose-500/20 text-rose-300">
                        {lvl.difficulty}
                      </span>
                      <div className="flex gap-0.5">
                        {[1, 2, 3].map((s) => (
                          <Star
                            key={s}
                            className={`w-3.5 h-3.5 ${
                              s <= (levelStars[idx] || 0) ? 'text-amber-400 fill-amber-400' : 'text-slate-700'
                            }`}
                          />
                        ))}
                      </div>
                    </div>
                    <h3 className="text-sm font-extrabold text-white group-hover:text-cyan-300 transition-colors">
                      {lvl.name}
                    </h3>
                    <p className="text-[11px] text-slate-400 mt-1 leading-snug">{lvl.subtitle}</p>
                  </button>
                ))}
              </div>

              <div className="flex flex-col sm:flex-row items-center gap-2.5">
                <input
                  value={playerName}
                  onChange={(e) => setPlayerName(e.target.value.slice(0, 20))}
                  placeholder="Nhập tên để lên bảng xếp hạng"
                  maxLength={20}
                  className="px-4 py-2.5 rounded-2xl bg-slate-900/90 border border-slate-600 focus:border-cyan-400 outline-none text-white text-xs w-60 text-center"
                />
                <button
                  onClick={openBoard}
                  className="px-5 py-2.5 rounded-2xl bg-amber-500/90 hover:bg-amber-400 text-slate-950 font-bold text-xs flex items-center gap-2 shadow-lg cursor-pointer"
                >
                  <Trophy className="w-4 h-4" /> Bảng Xếp Hạng
                </button>
                <button
                  onClick={() => setShowWiki(true)}
                  className="px-5 py-2.5 rounded-2xl bg-indigo-600/90 hover:bg-indigo-500 text-white font-bold text-xs flex items-center gap-2 shadow-lg cursor-pointer"
                >
                  <BookOpen className="w-4 h-4" /> Bio-Wiki
                </button>
              </div>
              </div>
            </div>
          )}

          {/* Thanh Máu BOSS trên cùng */}
          {screenMode === 'playing' && bossInfo && (
            <div className="absolute top-3 left-1/2 -translate-x-1/2 z-20 w-[75%] max-w-md bg-slate-950/90 border border-rose-500/60 rounded-2xl px-4 py-2 shadow-xl">
              <div className="flex justify-between items-center text-xs font-black text-rose-400 mb-1">
                <span className="flex items-center gap-1.5">
                  <Flame className="w-4 h-4" /> BOSS: CƠN BÃO CYTOKINE
                </span>
                <span>
                  {bossInfo.hp} / {bossInfo.maxHp}
                </span>
              </div>
              <div className="w-full h-2.5 bg-slate-800 rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-rose-600 to-orange-400 transition-all duration-150"
                  style={{ width: `${(bossInfo.hp / bossInfo.maxHp) * 100}%` }}
                />
              </div>
            </div>
          )}

          {/* Banner Cảnh báo BOSS */}
          {bossBanner && (
            <div className="absolute inset-x-0 top-1/3 z-30 bg-rose-950/90 border-y-2 border-rose-500 py-3 text-center animate-pulse">
              <p className="text-xl sm:text-2xl font-black text-rose-300 tracking-widest">
                ⚠️ CẢNH BÁO BOSS: CƠN BÃO CYTOKINE ĐANG XÂM NHẬP! ⚠️
              </p>
            </div>
          )}

          {/* Toast thông báo */}
          {screenMode === 'playing' && toast && (
            <div
              className={`game-toast absolute top-3 left-1/2 -translate-x-1/2 z-20 px-4 py-2 rounded-xl border text-xs font-semibold shadow-xl backdrop-blur-md flex items-center gap-2 max-w-[90%] ${
                toast.type === 'warning'
                  ? 'bg-rose-950/90 border-rose-500 text-rose-200'
                  : toast.type === 'success'
                  ? 'bg-emerald-950/90 border-emerald-500 text-emerald-200'
                  : 'bg-slate-900/90 border-cyan-500/60 text-cyan-200'
              }`}
            >
              <Info className="w-4 h-4 shrink-0" />
              <span>{toast.text}</span>
            </div>
          )}

          {/* Gợi ý đang ở chế độ đặt tháp */}
          {screenMode === 'playing' && placingType && !touchPending && (
            <div className="pointer-events-none absolute bottom-1.5 sm:bottom-3 left-1/2 -translate-x-1/2 z-20 max-w-[96%] bg-cyan-950/90 border border-cyan-400/60 text-cyan-200 px-3 sm:px-4 py-1 sm:py-1.5 rounded-full text-[10px] sm:text-xs font-bold flex items-center gap-2">
              <Crosshair className="w-3.5 h-3.5 shrink-0" />
              <span>
                {TOWER_CONFIGS[placingType].name}:{' '}
                <span className="[@media(pointer:coarse)]:hidden">nhấp vào vị trí xanh để đặt (chuột phải để hủy)</span>
                <span className="hidden [@media(pointer:coarse)]:inline">chạm bản đồ để xem trước</span>
              </span>
            </div>
          )}

          {/* TOWER INSPECTOR PANEL */}
          {screenMode === 'playing' && placingType && touchPending && gameStatus === 'playing' && (
            <div className="place-bar absolute bottom-1.5 sm:bottom-3 left-1/2 -translate-x-1/2 z-30 flex items-center justify-center gap-2 bg-slate-900/95 border border-cyan-400/50 rounded-2xl px-2.5 py-2 shadow-2xl">
              <span className="text-[11px] text-cyan-200 hidden sm:inline">Kéo để chỉnh vị trí</span>
              <button
                onClick={() => {
                  const mp = gameRef.current.mousePos;
                  if (mp) handleCanvasPoint(mp, true);
                }}
                className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-emerald-500 to-cyan-500 text-slate-950 font-extrabold text-xs cursor-pointer"
              >
                Đặt tháp
              </button>
              <button
                onClick={() => setPlacingType(null)}
                className="px-3 py-2 rounded-xl bg-slate-800 border border-slate-600 text-slate-200 font-bold text-xs cursor-pointer"
              >
                Hủy
              </button>
            </div>
          )}

          {screenMode === 'playing' && selectedTower && (
            <div className="tower-sheet absolute bottom-1.5 sm:bottom-3 left-1/2 -translate-x-1/2 z-30 bg-slate-900/95 backdrop-blur-xl border border-cyan-400/40 rounded-2xl p-2 sm:p-3.5 shadow-2xl w-[96%] max-w-lg">
              <div className="flex items-start justify-between gap-2 mb-2">
                <div className="flex items-center gap-2.5">
                  <TowerIconSVG type={selectedTower.type} size={34} />
                  <div>
                    <h4 className="text-sm font-extrabold text-white">
                      {TOWER_CONFIGS[selectedTower.type].name}{' '}
                      <span className="text-amber-300 text-xs">Cấp {selectedTower.level}/3</span>
                    </h4>
                    <p className="hidden sm:block text-[11px] text-cyan-300 italic">{TOWER_CONFIGS[selectedTower.type].bioFact}</p>
                  </div>
                </div>
                <button onClick={() => setSelectedTowerId(null)} className="text-slate-400 hover:text-white cursor-pointer">
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="flex items-center justify-end gap-2 mt-2">
                {selectedTower.level < 3 ? (
                  <button
                    onClick={upgradeSelectedTower}
                    disabled={atp < upgradeCost}
                    className="px-3.5 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-slate-950 font-bold text-xs flex items-center gap-1.5 cursor-pointer"
                  >
                    <ArrowUpCircle className="w-4 h-4" /> Nâng cấp ({upgradeCost} ATP)
                  </button>
                ) : (
                  <span className="px-3 py-1.5 rounded-xl bg-amber-500/20 text-amber-300 font-bold text-xs">
                    Cấp tối đa
                  </span>
                )}
                <button
                  onClick={sellSelectedTower}
                  className="px-3 py-1.5 rounded-xl bg-rose-500/20 hover:bg-rose-500/30 border border-rose-500/40 text-rose-300 font-bold text-xs flex items-center gap-1.5 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" /> Bán (+{sellValue} ATP)
                </button>
              </div>
            </div>
          )}

          {/* MÀN HÌNH THẮNG / THUA */}
          {screenMode === 'playing' && gameStatus !== 'playing' && (
            <div className="fixed inset-0 z-40 bg-slate-950/90 backdrop-blur-md flex items-center justify-center p-3 sm:p-4">
              <div className="bg-slate-900 border border-rose-500/40 rounded-3xl p-4 sm:p-6 max-w-md w-full max-h-[92dvh] overflow-y-auto text-center space-y-3 sm:space-y-4 shadow-2xl">
                {gameStatus === 'won' ? (
                  <>
                    <div className="flex justify-center gap-2">
                      {[1, 2, 3].map((s) => (
                        <Star
                          key={s}
                          className={`w-9 h-9 ${s <= earnedStars ? 'text-amber-400 fill-amber-400' : 'text-slate-700'}`}
                        />
                      ))}
                    </div>
                    <h2 className="text-2xl font-black text-emerald-400">BẢO VỆ CƠ THỂ THÀNH CÔNG!</h2>
                  </>
                ) : (
                  <>
                    <Activity className="w-12 h-12 text-rose-500 mx-auto" />
                    <h2 className="text-2xl font-black text-rose-400">HỆ MIỄN DỊCH THẤT THỦ!</h2>
                  </>
                )}

                <div className="grid grid-cols-2 gap-2 text-xs bg-slate-800/70 p-3 rounded-2xl">
                  <div>
                    <p className="text-slate-400">Mầm bệnh đã diệt</p>
                    <p className="text-base font-bold text-white">{killsCount}</p>
                  </div>
                  <div>
                    <p className="text-slate-400">Nguy cơ Kháng thuốc</p>
                    <p className="text-base font-bold text-amber-300">{resistance}%</p>
                  </div>
                </div>

                {gameStatus === 'won' && (
                  <div className="text-xs bg-amber-500/10 border border-amber-400/40 rounded-2xl p-3 text-amber-200">
                    {scoreResult ? (
                      <>
                        Điểm màn này: <b>{scoreResult.score}</b> • Hạng <b>#{scoreResult.rank}</b>/{scoreResult.total}
                      </>
                    ) : scoreError ? (
                      <>Không gửi được điểm: {scoreError}</>
                    ) : playerName.trim().length < 2 ? (
                      <>Quay về màn hình chính và nhập tên để lưu điểm lên bảng xếp hạng.</>
                    ) : (
                      <>Đang gửi điểm...</>
                    )}
                  </div>
                )}

                <div className="bg-indigo-950/60 border border-indigo-500/40 rounded-2xl p-3.5 text-left">
                  <p className="text-xs font-bold text-indigo-300 mb-1 flex items-center gap-1.5">
                    <BookOpen className="w-3.5 h-3.5" /> Bài Học Y Khoa:
                  </p>
                  <p className="text-xs text-slate-200 leading-relaxed">{currentLevel.medicalLesson}</p>
                </div>

                <div className="flex gap-2.5">
                  <button
                    onClick={() => startLevel(levelIdx)}
                    className="flex-1 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <RotateCcw className="w-4 h-4" /> Chơi lại
                  </button>
                  {gameStatus === 'won' && levelIdx < LEVELS.length - 1 && (
                    <button
                      onClick={() => startLevel(levelIdx + 1)}
                      className="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-cyan-500 text-slate-950 font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      Màn tiếp theo <ChevronRight className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* ==================== BOTTOM TACTICAL DOCK (KHI ĐANG CHƠI) ==================== */}
        {screenMode === 'playing' && (
          <footer className="dock bg-slate-900/75 backdrop-blur-xl border border-rose-500/30 rounded-2xl p-1.5 sm:p-2.5 flex flex-wrap items-center justify-between gap-2.5 shadow-xl">
            {/* 4 Thẻ Tháp Miễn Dịch */}
            <div className="dock-towers grid grid-cols-4 gap-1.5 sm:gap-2 flex-1 min-w-[250px]">
              {(Object.values(TOWER_CONFIGS) as TowerConfig[]).map((cfg) => {
                const isSelected = placingType === cfg.id;
                const canAfford = atp >= cfg.cost;
                return (
                  <button
                    key={cfg.id}
                    onClick={() => {
                      setSelectedTowerId(null);
                      setPlacingType(isSelected ? null : cfg.id);
                    }}
                    className={`relative p-1.5 sm:p-2 rounded-xl border text-left transition flex flex-col sm:flex-row items-center gap-0.5 sm:gap-2 cursor-pointer ${
                      isSelected
                        ? 'bg-cyan-500/20 border-cyan-400 ring-2 ring-cyan-400/40'
                        : canAfford
                        ? 'bg-slate-800/80 hover:bg-slate-800 border-slate-700'
                        : 'bg-slate-900/60 border-slate-800 opacity-55'
                    }`}
                  >
                    <span className="hidden sm:block absolute top-1 right-1.5 text-[9px] font-bold text-slate-500">[{cfg.keyShortcut}]</span>
                    <TowerIconSVG type={cfg.id} size={30} />
                    <div className="min-w-0 text-center sm:text-left">
                      <p className="text-[10px] sm:text-xs font-bold text-white truncate">{cfg.shortName}</p>
                      <p className="text-[10px] text-amber-300 font-bold">{cfg.cost} ATP</p>
                      <p className="hidden sm:block text-[9px] text-slate-400 truncate">{cfg.role}</p>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* 2 Kỹ năng Chủ động */}
            <div className="dock-skills flex items-center gap-2">
              <button
                onClick={useVaccineSkill}
                disabled={vaccineCd > 0 || gameStatus !== 'playing'}
                className={`px-3 py-2.5 rounded-xl font-bold text-xs flex items-center gap-1.5 border transition cursor-pointer ${
                  vaccineCd > 0
                    ? 'bg-slate-800 border-slate-700 text-slate-500 cursor-not-allowed'
                    : 'bg-amber-500/20 hover:bg-amber-500/30 border-amber-400 text-amber-200 shadow-md'
                }`}
              >
                <Syringe className="w-4 h-4 text-amber-400" />
                <span>{vaccineCd > 0 ? `${vaccineCd}s` : vaccineActiveTimer > 0 ? `Đang bật (${vaccineActiveTimer}s)` : 'Vắc-xin'}</span>
              </button>

              <button
                onClick={useAntibioticSkill}
                disabled={antibioticCd > 0 || gameStatus !== 'playing'}
                className={`px-3 py-2.5 rounded-xl font-bold text-xs flex items-center gap-1.5 border transition cursor-pointer ${
                  antibioticCd > 0
                    ? 'bg-slate-800 border-slate-700 text-slate-500 cursor-not-allowed'
                    : 'bg-emerald-500/20 hover:bg-emerald-500/30 border-emerald-400 text-emerald-200 shadow-md'
                }`}
              >
                <Pill className="w-4 h-4 text-emerald-400" />
                <span>{antibioticCd > 0 ? `${antibioticCd}s` : 'Kháng Sinh'}</span>
              </button>
            </div>
          </footer>
        )}
      </div>

      {/* ==================== MODAL BẢNG XẾP HẠNG ==================== */}
      {showBoard && (
        <div className="fixed inset-0 z-50 bg-slate-950/90 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-amber-400/40 rounded-3xl p-5 max-w-md w-full shadow-2xl">
            <div className="flex justify-between items-center mb-3">
              <h2 className="text-lg font-black text-amber-300 flex items-center gap-2">
                <Trophy className="w-5 h-5" /> Bảng Xếp Hạng
              </h2>
              <button onClick={() => setShowBoard(false)} className="text-slate-400 hover:text-white cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            {boardError ? (
              <p className="text-xs text-rose-300">{boardError}</p>
            ) : !boardRows ? (
              <p className="text-xs text-slate-400">Đang tải...</p>
            ) : boardRows.length === 0 ? (
              <p className="text-xs text-slate-400">Chưa có ai trên bảng. Hãy thắng một màn để là người đầu tiên!</p>
            ) : (
              <ol className="space-y-1.5 max-h-80 overflow-y-auto">
                {boardRows.map((r, i) => (
                  <li
                    key={r.name}
                    className={`flex items-center justify-between text-xs px-3 py-2 rounded-xl ${
                      i === 0 ? 'bg-amber-500/20 text-amber-200' : 'bg-slate-800/70 text-slate-200'
                    }`}
                  >
                    <span className="font-bold">
                      #{i + 1} {r.name}
                    </span>
                    <span className="flex items-center gap-3">
                      <span className="text-slate-400">{r.levels}/3 màn</span>
                      <span className="flex items-center gap-0.5">
                        <Star className="w-3 h-3 text-amber-400 fill-amber-400" /> {r.stars}
                      </span>
                      <b>{r.score}</b>
                    </span>
                  </li>
                ))}
              </ol>
            )}
          </div>
        </div>
      )}

      {/* ==================== MODAL BÁCH KHOA MIỄN DỊCH (BIO-WIKI) ==================== */}
      {showWiki && (
        <div className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-indigo-500/40 rounded-3xl max-w-2xl w-full max-h-[88dvh] flex flex-col overflow-hidden shadow-2xl">
            <div className="p-4 border-b border-slate-800 flex items-center justify-between">
              <h2 className="text-base font-extrabold text-white flex items-center gap-2">
                <BookOpen className="w-5 h-5 text-indigo-400" /> Bách Khoa Miễn Dịch (Bio-Wiki)
              </h2>
              <button
                onClick={() => setShowWiki(false)}
                className="p-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex gap-2 px-4 pt-3">
              {[
                { id: 'towers', label: 'Tế Bào Miễn Dịch' },
                { id: 'enemies', label: 'Mầm Bệnh' },
                { id: 'science', label: 'Khoa Học Y Tế' }
              ].map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setWikiTab(tab.id as 'towers' | 'enemies' | 'science')}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                    wikiTab === tab.id ? 'bg-indigo-600 text-white' : 'bg-slate-800 text-slate-400 hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="p-4 overflow-y-auto space-y-3 text-xs">
              {wikiTab === 'towers' &&
                Object.values(TOWER_CONFIGS).map((t) => (
                  <div key={t.id} className="bg-slate-800/70 border border-slate-700 rounded-2xl p-3.5 flex gap-3 items-start">
                    <TowerIconSVG type={t.id} size={40} />
                    <div className="flex-1">
                      <div className="flex justify-between items-center mb-1">
                        <span className="font-bold text-sm" style={{ color: t.secondaryColor }}>
                          {t.name} ({t.role})
                        </span>
                        <span className="text-amber-300 font-bold">{t.cost} ATP</span>
                      </div>
                      <p className="text-slate-300 leading-relaxed">{t.desc}</p>
                      <p className="text-cyan-300 italic mt-1">{t.bioFact}</p>
                    </div>
                  </div>
                ))}

              {wikiTab === 'enemies' &&
                Object.values(ENEMY_CONFIGS).map((e) => (
                  <div key={e.id} className="bg-slate-800/70 border border-slate-700 rounded-2xl p-3.5">
                    <div className="flex justify-between items-center mb-1">
                      <span className="font-bold text-sm" style={{ color: e.color }}>
                        {e.name}
                      </span>
                      <span className="text-slate-400">
                        HP: {e.hp} • Giáp: {e.armor}
                      </span>
                    </div>
                    <p className="text-slate-300 leading-relaxed">{e.desc}</p>
                  </div>
                ))}

              {wikiTab === 'science' && (
                <div className="space-y-3">
                  <div className="bg-amber-950/40 border border-amber-500/40 rounded-2xl p-4">
                    <h3 className="text-sm font-bold text-amber-300 mb-1 flex items-center gap-1.5">
                      <Syringe className="w-4 h-4" /> Vắc-xin hoạt động như thế nào?
                    </h3>
                    <p className="text-slate-200 leading-relaxed">
                      Vắc-xin đưa phiên bản suy yếu hoặc mảnh protein của mầm bệnh vào cơ thể để huấn luyện Hệ Miễn Dịch
                      tạo ra Tế bào Nhớ. Khi mầm bệnh thật xâm nhập, cơ thể phản ứng nhanh và mạnh hơn gấp nhiều lần.
                    </p>
                  </div>
                  <div className="bg-rose-950/40 border border-rose-500/40 rounded-2xl p-4">
                    <h3 className="text-sm font-bold text-rose-300 mb-1 flex items-center gap-1.5">
                      <Pill className="w-4 h-4" /> Hiểm họa Kháng Kháng Sinh (AMR)
                    </h3>
                    <p className="text-slate-200 leading-relaxed">
                      Thuốc kháng sinh CHỈ tiêu diệt Vi khuẩn, hoàn toàn vô dụng với Virus (Cúm, Sốt xuất huyết). Lạm dụng
                      kháng sinh làm tăng chỉ số Kháng thuốc — khi chạm 100%, vi khuẩn sẽ đột biến thành Siêu vi khuẩn
                      MRSA cực kỳ nguy hiểm!
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}