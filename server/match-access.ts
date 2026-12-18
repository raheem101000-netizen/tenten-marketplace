import { storage } from "./storage.js";

/** Players in the match, the tournament organizer, the server owner, or a site admin. */
export async function canAccessMatch(userId: string, matchId: string): Promise<boolean> {
  const match = await storage.getMatch(matchId);
  if (!match) return false;

  const user = await storage.getUser(userId);
  if (user?.isAdmin || user?.role === "admin") return true;

  const participantIds = new Set<string>();

  if (match.team1Id) {
    const team1Members = await storage.getMembersByTeam(match.team1Id);
    for (const member of team1Members) participantIds.add(member.userId);
  }

  if (match.team2Id) {
    const team2Members = await storage.getMembersByTeam(match.team2Id);
    for (const member of team2Members) participantIds.add(member.userId);
  }

  if (participantIds.has(userId)) return true;

  const tournament = await storage.getTournament(match.tournamentId);
  if (!tournament) return false;

  if (tournament.organizerId === userId) return true;

  if (tournament.serverId) {
    const server = await storage.getServer(tournament.serverId);
    if (server?.ownerId === userId) return true;
  }

  return false;
}
