import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import MatchCard from "./MatchCard";
import type { Match, Team } from "@shared/schema";

// ── Types ─────────────────────────────────────────────────────────────────────

interface TeamMember {
  userId: string;
  username: string;
  displayName?: string;
  avatarUrl?: string | null;
}

interface TeamWithMembers extends Team {
  members?: TeamMember[];
  teamLogoUrl?: string | null;
}

interface BracketViewProps {
  matches: Match[];
  teams: TeamWithMembers[];
  format: "single_elimination" | "round_robin" | "swiss";
  onMatchClick?: (matchId: string) => void;
}

// ── Layout constants ───────────────────────────────────────────────────────────

const CARD_W = 152;   // match card width (px)
const CARD_H = 50;    // match card height (px) — 2 rows × 25px
const GAP_W  = 32;    // connector gap between columns (px)
const COL_W  = CARD_W + GAP_W;  // total column stride
const UNIT_H = 68;    // vertical space per R1 bracket slot (px)
const LABEL_H = 26;   // round label row height (px)

// ── Position helpers ───────────────────────────────────────────────────────────

/**
 * Vertical centre of a match in the bracket grid.
 *   round=1, idx i → (i + 0.5) × UNIT_H
 *   round r>1, idx i → (i × 2^(r-1) + 2^(r-2)) × UNIT_H
 */
function cY(round: number, matchIndex: number): number {
  if (round === 1) return (matchIndex + 0.5) * UNIT_H;
  return (matchIndex * Math.pow(2, round - 1) + Math.pow(2, round - 2)) * UNIT_H;
}

/** Virtual centre-Y for a BYE slot (R1 pair that has no real match row). */
function byeY(r2MatchIndex: number, slot: "team1" | "team2"): number {
  const pairIdx = r2MatchIndex * 2 + (slot === "team2" ? 1 : 0);
  return (pairIdx + 0.5) * UNIT_H;
}

function roundLabel(round: number, totalRounds: number): string {
  const dist = totalRounds - round;
  const names = ["Final", "Semi-finals", "Quarter-finals", "Round of 16", "Round of 32", "Round of 64"];
  return dist < names.length ? names[dist] : `Round ${round}`;
}

// ── Slot card ──────────────────────────────────────────────────────────────────

function SlotCard({
  match,
  team1Name,
  team2Name,
  onClick,
}: {
  match: Match;
  team1Name: string;
  team2Name: string;
  onClick?: () => void;
}) {
  const won1 = !!match.winnerId && match.winnerId === match.team1Id;
  const won2 = !!match.winnerId && match.winnerId === match.team2Id;
  const clickable = !!(match.team1Id && match.team2Id && onClick);

  return (
    <div
      onClick={clickable ? onClick : undefined}
      style={{ width: CARD_W, height: CARD_H }}
      className={`flex flex-col rounded border overflow-hidden select-none bg-card ${
        clickable ? "cursor-pointer hover:border-primary/50 hover:bg-accent/30" : ""
      } ${match.winnerId ? "border-border/60" : "border-border/40"}`}
    >
      {/* Team 1 row */}
      <div
        className={`flex-1 flex items-center px-2 border-b border-border/30 text-xs truncate ${
          won1 ? "font-semibold text-primary bg-primary/5" : "text-foreground/80"
        }`}
      >
        <span className="truncate">{team1Name}</span>
        {won1 && match.team1Score != null && (
          <span className="ml-auto pl-1 font-mono tabular-nums shrink-0">{match.team1Score}</span>
        )}
      </div>
      {/* Team 2 row */}
      <div
        className={`flex-1 flex items-center px-2 text-xs truncate ${
          won2 ? "font-semibold text-primary bg-primary/5" : "text-foreground/80"
        }`}
      >
        <span className="truncate">{team2Name}</span>
        {won2 && match.team2Score != null && (
          <span className="ml-auto pl-1 font-mono tabular-nums shrink-0">{match.team2Score}</span>
        )}
      </div>
    </div>
  );
}

// ── Connector line helpers ─────────────────────────────────────────────────────

function HLine({ x, y, w }: { x: number; y: number; w: number }) {
  return (
    <div
      className="absolute bg-border/50"
      style={{ left: x, top: LABEL_H + y - 0.5, width: w, height: 1 }}
    />
  );
}

function VLine({ x, y1, y2 }: { x: number; y1: number; y2: number }) {
  const top = Math.min(y1, y2);
  const h = Math.abs(y2 - y1);
  if (h < 1) return null;
  return (
    <div
      className="absolute bg-border/50"
      style={{ left: x - 0.5, top: LABEL_H + top, width: 1, height: h }}
    />
  );
}

// ── Single-elimination bracket ─────────────────────────────────────────────────

function SingleEliminationBracket({
  matches,
  teams,
  onMatchClick,
}: {
  matches: Match[];
  teams: TeamWithMembers[];
  onMatchClick?: (id: string) => void;
}) {
  if (matches.length === 0) return null;

  const totalRounds = Math.max(...matches.map((m) => m.round));
  const bracketSize = Math.pow(2, totalRounds);
  const r1Count = bracketSize / 2;   // number of virtual R1 slot positions
  const totalH = r1Count * UNIT_H;
  const totalW = totalRounds * COL_W;

  const teamMap = new Map(teams.map((t) => [t.id, t]));
  const matchMap = new Map(matches.map((m) => [m.id, m]));

  function teamName(id: string | null | undefined, fallback = "TBD"): string {
    if (!id) return fallback;
    return teamMap.get(id)?.name ?? fallback;
  }

  // ── Connectors ──────────────────────────────────────────────────────────────
  // Draw connecting lines for every round-2+ match.
  const connectors: React.ReactNode[] = [];

  for (const match of matches) {
    if (match.round < 2) continue;

    const mIdx = match.matchIndex ?? 0;
    const colX = (match.round - 1) * COL_W;   // left edge of this match's card
    const midX = colX - GAP_W / 2;             // vertical spine x
    const feederRightX = colX - GAP_W;         // right edge of feeder cards

    const mCY = cY(match.round, mIdx);

    // feeder1: team1 slot (upper)
    const f1Match = match.prevMatch1Id ? matchMap.get(match.prevMatch1Id) : null;
    const y1 = f1Match
      ? cY(f1Match.round, f1Match.matchIndex ?? 0)
      : byeY(mIdx, "team1");

    // feeder2: team2 slot (lower)
    const f2Match = match.prevMatch2Id ? matchMap.get(match.prevMatch2Id) : null;
    const y2 = f2Match
      ? cY(f2Match.round, f2Match.matchIndex ?? 0)
      : byeY(mIdx, "team2");

    // Only draw if at least one real feeder exists
    if (!f1Match && !f2Match) continue;

    const key = match.id;

    // Horizontal stub from real feeder1 card to midX
    if (f1Match) {
      connectors.push(<HLine key={`h1-${key}`} x={feederRightX} y={y1} w={GAP_W / 2} />);
    }
    // Horizontal stub from real feeder2 card to midX
    if (f2Match) {
      connectors.push(<HLine key={`h2-${key}`} x={feederRightX} y={y2} w={GAP_W / 2} />);
    }
    // Vertical spine from y1 to y2 at midX
    connectors.push(<VLine key={`v-${key}`} x={midX} y1={y1} y2={y2} />);
    // Horizontal from midX to current match
    connectors.push(<HLine key={`hm-${key}`} x={midX} y={mCY} w={GAP_W / 2} />);
  }

  // ── Round labels ─────────────────────────────────────────────────────────────
  const labels: React.ReactNode[] = [];
  for (let r = 1; r <= totalRounds; r++) {
    const x = (r - 1) * COL_W;
    const isLast = r === totalRounds;
    labels.push(
      <div
        key={`lbl-${r}`}
        className="absolute text-xs font-semibold truncate"
        style={{
          left: x,
          top: 0,
          width: CARD_W,
          height: LABEL_H,
          lineHeight: `${LABEL_H}px`,
          color: isLast ? "var(--color-amber-500, #f59e0b)" : undefined,
        }}
      >
        {roundLabel(r, totalRounds)}
      </div>
    );
  }

  // ── Match cards ───────────────────────────────────────────────────────────────
  const cards = matches.map((match) => {
    const mIdx = match.matchIndex ?? 0;
    const x = (match.round - 1) * COL_W;
    const cy = cY(match.round, mIdx);
    const top = LABEL_H + cy - CARD_H / 2;
    const isClickable = !!(match.team1Id && match.team2Id && onMatchClick);

    return (
      <div key={match.id} style={{ position: "absolute", left: x, top, width: CARD_W }}>
        <SlotCard
          match={match}
          team1Name={teamName(match.team1Id)}
          team2Name={teamName(match.team2Id)}
          onClick={isClickable ? () => onMatchClick!(match.id) : undefined}
        />
      </div>
    );
  });

  return (
    <div className="w-full overflow-x-auto pb-4">
      <div
        style={{
          position: "relative",
          width: totalW,
          height: totalH + LABEL_H,
          minWidth: totalW,
        }}
      >
        {labels}
        {connectors}
        {cards}
      </div>
    </div>
  );
}

// ── Main export ────────────────────────────────────────────────────────────────

export default function BracketView({ matches, teams, format, onMatchClick }: BracketViewProps) {
  const getTeam = (id: string | null | undefined) => teams.find((t) => t.id === id);

  // Round-robin / Swiss: column-per-round cards
  if (format === "round_robin" || format === "swiss") {
    if (matches.length === 0) return null;
    const rounds = Math.max(...matches.map((m) => m.round));
    return (
      <div className="space-y-6">
        {Array.from({ length: rounds }, (_, i) => i + 1).map((round) => {
          const roundMatches = matches.filter((m) => m.round === round);
          return (
            <Card key={round}>
              <CardHeader>
                <CardTitle className="font-display flex items-center justify-between">
                  <span>Round {round}</span>
                  <Badge variant="outline">{roundMatches.length} matches</Badge>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {roundMatches.map((match) => (
                    <div key={match.id} onClick={() => onMatchClick?.(match.id)} className="cursor-pointer">
                      <MatchCard match={match} team1={getTeam(match.team1Id)} team2={getTeam(match.team2Id)} />
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    );
  }

  // Single elimination
  if (matches.length === 0) return null;
  return (
    <SingleEliminationBracket matches={matches} teams={teams} onMatchClick={onMatchClick} />
  );
}
