export interface ScorePayload {
  name: string;
  level: number; // 0..2
  hp: number;
  kills: number;
  seconds: number;
}
export interface ScoreResult {
  score: number;
  stars: number;
  rank: number | null;
  total: number;
}
export interface LeaderRow {
  name: string;
  score: number;
  stars: number;
  levels: number;
}

export async function postScore(p: ScorePayload): Promise<ScoreResult> {
  const r = await fetch('/api/scores', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(p)
  });
  if (!r.ok) throw new Error((await r.json().catch(() => ({}))).error || 'Lỗi gửi điểm');
  return r.json();
}

export async function fetchLeaderboard(): Promise<LeaderRow[]> {
  const r = await fetch('/api/leaderboard');
  if (!r.ok) throw new Error('Không tải được bảng xếp hạng');
  return (await r.json()).rows;
}
