import { randomUUID } from "crypto";
import type { Team, Match, InsertMatch } from "../shared/schema.js";

export type BracketMatch = InsertMatch & { id: string };
export interface BracketGenerationResult { matches: BracketMatch[]; }

function shuffleArray<T>(array: T[]): T[] {
  const shuffled = [...array];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

function nextPow2(n: number): number {
  if (n <= 1) return 2;
  return Math.pow(2, Math.ceil(Math.log2(n)));
}

function getRoundName(round: number, totalRounds: number): string {
  const distance = totalRounds - round;
  const names = ["Final", "Semi-finals", "Quarter-finals", "Round of 16", "Round of 32", "Round of 64"];
  return distance < names.length ? names[distance] : `Round ${round}`;
}

/**
 * Standard bracket seedings: [1,2] → [1,4,3,2] → [1,8,5,4,3,6,7,2] …
 * Seeds > participantCount are BYE slots.
 * Top seeds (1, 2, 3 …) receive BYEs first because their paired positions
 * fall on BYE slots in the seedings array.
 */
function generateSeedings(bracketSize: number): number[] {
  let seeds = [1, 2];
  while (seeds.length < bracketSize) {
    const n = seeds.length * 2;
    const next: number[] = [];
    for (const s of seeds) { next.push(s); next.push(n + 1 - s); }
    seeds = next;
  }
  return seeds;
}

/**
 * Builds all bracket match rows for a single-elimination tournament.
 *
 * BYE handling (silent — no BYE match rows):
 *   - bracketSize = nextPow2(n), byes = bracketSize - n
 *   - BYE R1 pairs: no match row created; real team written directly into
 *     the R2 slot (team1Id or team2Id) at generation time.
 *   - Real R1 pairs: match row created (both teams set, status=pending).
 *   - R2+ placeholder matches: team slots null until filled by progressWinner.
 *   - prevMatch1Id/prevMatch2Id are null when the feeder was a BYE slot.
 *
 * matchIndex encodes the bracket position so the renderer can compute
 * vertical positions from the formula:
 *   centerY(r=1, i) = (i + 0.5) * UNIT_H
 *   centerY(r>1, i) = (i * 2^(r-1) + 2^(r-2)) * UNIT_H
 */
export function buildBracketSlots(tournamentId: string, teams: Team[]): BracketMatch[] {
  const n = teams.length;
  if (n < 2) return [];

  const bracketSize = nextPow2(n);
  const totalRounds = Math.log2(bracketSize);
  const seedings = generateSeedings(bracketSize);
  const teamBySeed = (seed: number): Team | null =>
    seed >= 1 && seed <= n ? (teams[seed - 1] ?? null) : null;

  // Pre-assign IDs: idMap[r][i] for round r (1-indexed), match i (0-indexed)
  const idMap: Record<number, Record<number, string>> = {};
  for (let r = 1; r <= totalRounds; r++) {
    idMap[r] = {};
    const count = bracketSize / Math.pow(2, r);
    for (let i = 0; i < count; i++) idMap[r][i] = randomUUID();
  }

  const result: BracketMatch[] = [];
  // BYE recipients to pre-fill into R2 slots
  const r2Prefill: Record<number, { team1?: Team; team2?: Team }> = {};
  const r1Count = bracketSize / 2;

  // ── R1 pairs ──────────────────────────────────────────────────────────────
  for (let pairIdx = 0; pairIdx < r1Count; pairIdx++) {
    const teamA = teamBySeed(seedings[pairIdx * 2]);
    const teamB = teamBySeed(seedings[pairIdx * 2 + 1]);
    const r2Idx = Math.floor(pairIdx / 2);
    const r2Slot = pairIdx % 2 === 0 ? "team1" : "team2";

    if (teamA && teamB) {
      result.push({
        id: idMap[1][pairIdx],
        tournamentId,
        round: 1,
        matchIndex: pairIdx,
        matchPosition: pairIdx,
        side: null,
        team1Id: teamA.id,
        team2Id: teamB.id,
        winnerId: null,
        status: "pending",
        team1Score: null, team2Score: null,
        roundName: getRoundName(1, totalRounds),
        isBye: 0,
        matchType: "auto" as const,
        nextMatchId: totalRounds > 1 ? idMap[2][r2Idx] : null,
        prevMatch1Id: null,
        prevMatch2Id: null,
      });
    } else if (totalRounds > 1) {
      // BYE pair — write real team into R2 slot
      const realTeam = teamA ?? teamB;
      if (!realTeam) continue;
      if (!r2Prefill[r2Idx]) r2Prefill[r2Idx] = {};
      (r2Prefill[r2Idx] as any)[r2Slot] = realTeam;
    }
  }

  // ── R2+ matches ───────────────────────────────────────────────────────────
  for (let r = 2; r <= totalRounds; r++) {
    const count = bracketSize / Math.pow(2, r);
    for (let i = 0; i < count; i++) {
      const f1Idx = i * 2;
      const f2Idx = i * 2 + 1;

      let prevMatch1Id: string | null;
      let prevMatch2Id: string | null;

      if (r === 2) {
        // feeder indices are R1 pair indices — null if that pair was a BYE
        const p1a = teamBySeed(seedings[f1Idx * 2]);
        const p1b = teamBySeed(seedings[f1Idx * 2 + 1]);
        prevMatch1Id = (p1a && p1b) ? idMap[1][f1Idx] : null;

        const p2a = teamBySeed(seedings[f2Idx * 2]);
        const p2b = teamBySeed(seedings[f2Idx * 2 + 1]);
        prevMatch2Id = (p2a && p2b) ? idMap[1][f2Idx] : null;
      } else {
        // R3+: all previous-round matches exist (BYEs never propagate past R2)
        prevMatch1Id = idMap[r - 1][f1Idx];
        prevMatch2Id = idMap[r - 1][f2Idx];
      }

      const prefill = r === 2 ? (r2Prefill[i] ?? {}) : {};
      const team1Id = (prefill as any).team1?.id ?? null;
      const team2Id = (prefill as any).team2?.id ?? null;

      result.push({
        id: idMap[r][i],
        tournamentId,
        round: r,
        matchIndex: i,
        matchPosition: i,
        side: null,
        team1Id,
        team2Id,
        winnerId: null,
        status: "pending",
        team1Score: null, team2Score: null,
        roundName: getRoundName(r, totalRounds),
        isBye: 0,
        matchType: "auto" as const,
        nextMatchId: r < totalRounds ? idMap[r + 1][Math.floor(i / 2)] : null,
        prevMatch1Id,
        prevMatch2Id,
      });
    }
  }

  return result;
}

/** Alias kept so existing routes.ts import sites need no change. */
export function generateSingleEliminationBracket(
  tournamentId: string,
  teams: Team[]
): BracketGenerationResult {
  return { matches: buildBracketSlots(tournamentId, teams) };
}

// ── Round Robin ────────────────────────────────────────────────────────────────
export function generateRoundRobinBracket(
  tournamentId: string,
  teams: Team[]
): { matches: BracketMatch[] } {
  const out: BracketMatch[] = [];
  let round = 1;
  if (teams.length < 2) return { matches: out };
  const teamCount = teams.length;
  const hasOddTeams = teamCount % 2 === 1;
  const eff = hasOddTeams ? teamCount + 1 : teamCount;
  for (let r = 0; r < eff - 1; r++) {
    for (let i = 0; i < eff / 2; i++) {
      let home = (r + i) % (eff - 1);
      let away = (eff - 1 - i + r) % (eff - 1);
      if (i === 0) away = eff - 1;
      const homeTeam = teams[home];
      const awayTeam = teams[away];
      if (homeTeam && awayTeam) {
        out.push({
          id: randomUUID(), tournamentId,
          team1Id: homeTeam.id, team2Id: awayTeam.id,
          round, matchIndex: null as any, matchPosition: null as any,
          side: null as any, nextMatchId: null,
          status: "pending", winnerId: null,
          team1Score: null, team2Score: null, roundName: null as any, isBye: 0,
        });
      }
    }
    round++;
  }
  return { matches: out };
}

// ── Swiss System ──────────────────────────────────────────────────────────────
export function generateSwissSystemRound(
  tournamentId: string,
  teams: Team[],
  round: number,
  previousMatches: Match[]
): { matches: BracketMatch[] } {
  const out: BracketMatch[] = [];
  if (teams.length < 2) return { matches: out };

  if (round === 1) {
    const shuffled = shuffleArray(teams);
    for (let i = 0; i < shuffled.length; i += 2) {
      if (i + 1 < shuffled.length) {
        out.push({
          id: randomUUID(), tournamentId,
          team1Id: shuffled[i].id, team2Id: shuffled[i + 1].id,
          round, matchIndex: null as any, matchPosition: null as any,
          side: null as any, nextMatchId: null,
          status: "pending", winnerId: null,
          team1Score: null, team2Score: null, roundName: null as any, isBye: 0,
        });
      }
    }
  } else {
    const sorted = [...teams].sort((a, b) => {
      const ap = a.points ?? 0, bp = b.points ?? 0;
      const aw = a.wins ?? 0, bw = b.wins ?? 0;
      const al = a.losses ?? 0, bl = b.losses ?? 0;
      if (bp !== ap) return bp - ap;
      if (bw !== aw) return bw - aw;
      return al - bl;
    });
    const paired = new Set<string>();
    const prevOpponents = new Map<string, Set<string>>();
    for (const m of previousMatches) {
      if (!m.team1Id || !m.team2Id) continue;
      if (!prevOpponents.has(m.team1Id)) prevOpponents.set(m.team1Id, new Set());
      if (!prevOpponents.has(m.team2Id)) prevOpponents.set(m.team2Id, new Set());
      prevOpponents.get(m.team1Id)!.add(m.team2Id);
      prevOpponents.get(m.team2Id)!.add(m.team1Id);
    }
    for (let i = 0; i < sorted.length; i++) {
      const t1 = sorted[i];
      if (paired.has(t1.id)) continue;
      let t2: Team | null = null;
      for (let j = i + 1; j < sorted.length; j++) {
        const c = sorted[j];
        if (paired.has(c.id)) continue;
        const opp = prevOpponents.get(t1.id);
        if (!opp || !opp.has(c.id)) { t2 = c; break; }
      }
      if (t2) {
        out.push({
          id: randomUUID(), tournamentId,
          team1Id: t1.id, team2Id: t2.id,
          round, matchIndex: null as any, matchPosition: null as any,
          side: null as any, nextMatchId: null,
          status: "pending", winnerId: null,
          team1Score: null, team2Score: null, roundName: null as any, isBye: 0,
        });
        paired.add(t1.id);
        paired.add(t2.id);
      }
    }
  }
  return { matches: out };
}
