/**
 * Who may see or change what.
 *
 * Every write route checks its rule here, so the rules live in one place:
 * - site admin (users.isAdmin or role "admin") may do anything;
 * - a server's owner may do anything in that server; members may do what
 *   their role's permissions (or explicit permissions) allow;
 * - a tournament may be managed by its organizer, the owner of its server,
 *   or server staff with manage_tournaments.
 */
import { and, eq } from "drizzle-orm";
import { db } from "./db.js";
import { storage } from "./storage.js";
import {
  channelCategories,
  chatMessages,
  friendRequests,
  groupParticipants,
  serverBans,
  serverInvites,
  serverRoles,
  threadMessages,
  type Channel,
  type MessageThread,
  type Server,
  type Tournament,
  type User,
} from "../shared/schema.js";
import { canAccessMatch } from "./match-access.js";

export const isSiteAdmin = (user: Pick<User, "isAdmin" | "role"> | null | undefined) =>
  !!user && (!!user.isAdmin || user.role === "admin");

export async function isAdminId(userId: string | undefined): Promise<boolean> {
  if (!userId) return false;
  return isSiteAdmin(await storage.getUser(userId));
}

// ---------- servers ----------

export async function isServerMember(serverId: string, userId: string | undefined) {
  if (!userId) return false;
  return !!(await storage.getServerMember(serverId, userId));
}

export async function isBannedFromServer(serverId: string, userId: string) {
  const [ban] = await db
    .select({ id: serverBans.id })
    .from(serverBans)
    .where(and(eq(serverBans.serverId, serverId), eq(serverBans.userId, userId)))
    .limit(1);
  return !!ban;
}

/**
 * Owner, admin, or a member holding any of the given permissions
 * (manage_server always counts).
 */
export async function canManageServer(
  server: Server | string | undefined,
  userId: string | undefined,
  ...perms: string[]
): Promise<boolean> {
  if (!userId || !server) return false;
  const s = typeof server === "string" ? await storage.getServer(server) : server;
  if (!s) return false;
  if (s.ownerId === userId) return true;
  if (await isAdminId(userId)) return true;
  const effective = await storage.getEffectivePermissions(s.id, userId);
  return ["manage_server", ...perms].some((p) => effective.includes(p));
}

/** Public servers are open to everyone; private ones to members, staff and admins. */
export async function canViewServer(server: Server | undefined, userId: string | undefined) {
  if (!server) return false;
  if (server.isPublic !== 0) return true;
  if (!userId) return false;
  if (server.ownerId === userId) return true;
  if (await isServerMember(server.id, userId)) return true;
  return isAdminId(userId);
}

/**
 * A channel is visible if its server is. The tournament dashboard and public
 * channels are open to everyone who can see the server; a private channel only
 * to the server owner, staff with manage_channels, the channel's own members
 * and site admins (never to guests).
 */
export async function canViewChannel(channel: Channel | undefined, userId: string | undefined) {
  if (!channel) return false;
  const server = await storage.getServer(channel.serverId);
  if (!(await canViewServer(server, userId))) return false;
  if (channel.type === "tournament_dashboard" || !channel.isPrivate) return true;
  if (!userId) return false;
  if (server!.ownerId === userId) return true;
  if ((await storage.getEffectivePermissions(server!.id, userId)).includes("manage_channels")) return true;
  if (await storage.isChannelMember(channel.id, userId)) return true;
  return isAdminId(userId);
}

/** Channels list: drop private channels the viewer may not see. */
export async function visibleChannels<T extends Channel>(
  serverId: string,
  list: T[],
  userId: string | undefined,
): Promise<T[]> {
  if (!list.some((c) => c.isPrivate)) return list;
  const server = await storage.getServer(serverId);
  const insider =
    !!userId &&
    (server?.ownerId === userId ||
      (await isServerMember(serverId, userId)) ||
      (await isAdminId(userId)));
  return insider ? list : list.filter((c) => !c.isPrivate);
}

/** Server lists: guests see public servers; users also their own servers; admins all. */
export async function visibleServers<T extends Server>(list: T[], userId: string | undefined) {
  if (!userId) return list.filter((s) => s.isPublic !== 0);
  if (await isAdminId(userId)) return list;
  const mine = new Set((await storage.getServersByUser(userId)).map((s) => s.id));
  return list.filter((s) => s.isPublic !== 0 || s.ownerId === userId || mine.has(s.id));
}

// ---------- tournaments ----------

export async function canManageTournament(
  tournament: Tournament | string | undefined,
  userId: string | undefined,
): Promise<boolean> {
  if (!userId || !tournament) return false;
  const t = typeof tournament === "string" ? await storage.getTournament(tournament) : tournament;
  if (!t) return false;
  if (t.organizerId === userId) return true;
  if (t.serverId && (await canManageServer(t.serverId, userId, "manage_tournaments"))) return true;
  return isAdminId(userId);
}

/** Private tournaments are hidden from guests (logged-in users see them as before). */
export const canViewTournament = (t: Tournament | undefined, userId: string | undefined) =>
  !!t && (t.visibility !== "private" || !!userId);

// ---------- teams ----------

/** A team id may be a tournament team or a team profile. */
export async function canManageTeam(teamId: string, userId: string | undefined) {
  if (!userId) return false;
  const profile = await storage.getTeamProfile(teamId);
  if (profile) return profile.ownerId === userId || isAdminId(userId);
  const team = await storage.getTeam(teamId);
  if (team) return canManageTournament(team.tournamentId, userId);
  return false;
}

// ---------- message threads ----------

export async function canAccessThread(thread: MessageThread | undefined, userId: string | undefined) {
  if (!thread || !userId) return false;
  if (thread.userId === userId || thread.participantId === userId || thread.createdBy === userId)
    return true;
  if (thread.isGroup) {
    const [p] = await db
      .select({ id: groupParticipants.id })
      .from(groupParticipants)
      .where(and(eq(groupParticipants.threadId, thread.id), eq(groupParticipants.userId, userId)))
      .limit(1);
    if (p) return true;
  }
  if (thread.matchId && (await canAccessMatch(userId, thread.matchId))) return true;
  return isAdminId(userId);
}

// ---------- single-row lookups storage lacks ----------

export const getCategory = async (id: string) =>
  (await db.select().from(channelCategories).where(eq(channelCategories.id, id)).limit(1))[0];
export const getRole = async (id: string) =>
  (await db.select().from(serverRoles).where(eq(serverRoles.id, id)).limit(1))[0];
export const getInvite = async (id: string) =>
  (await db.select().from(serverInvites).where(eq(serverInvites.id, id)).limit(1))[0];
export const getThreadMessage = async (id: string) =>
  (await db.select().from(threadMessages).where(eq(threadMessages.id, id)).limit(1))[0];
export const getChatMessage = async (id: string) =>
  (await db.select().from(chatMessages).where(eq(chatMessages.id, id)).limit(1))[0];
export const getFriendRequest = async (id: string) =>
  (await db.select().from(friendRequests).where(eq(friendRequests.id, id)).limit(1))[0];

// ---------- user data in responses ----------

/** Never sent to anyone, not even the account's owner. */
const SECRET_KEYS = [
  "passwordHash",
  "password",
  "passwordResetToken",
  "passwordResetExpiry",
  "verificationToken",
  "verificationTokenExpiry",
];
/** Sent only to the account's owner and to admins. */
const PRIVATE_USER_KEYS = [
  "email",
  "isAdmin",
  "isBanned",
  "isDisabled",
  "canHostTournaments",
  "canIssueAchievements",
  "emailVerified",
];

const looksLikeUser = (o: Record<string, unknown>) =>
  "passwordHash" in o || ("username" in o && "email" in o);

/**
 * Copies a response body with every user row cleaned: secrets always go;
 * email and admin flags go unless the viewer is that user or an admin.
 */
export function scrubUsers(body: unknown, viewerId: string | undefined, viewerIsAdmin: boolean) {
  const seen = new WeakMap<object, unknown>();
  const walk = (v: unknown): unknown => {
    if (v === null || typeof v !== "object") return v;
    if (v instanceof Date || Buffer.isBuffer(v)) return v;
    if (seen.has(v)) return seen.get(v);
    if (Array.isArray(v)) {
      const out: unknown[] = [];
      seen.set(v, out);
      for (const x of v) out.push(walk(x));
      return out;
    }
    const o = v as Record<string, unknown>;
    const out: Record<string, unknown> = {};
    seen.set(v, out);
    const userRow = looksLikeUser(o);
    const hidePrivate = userRow && !viewerIsAdmin && o.id !== viewerId;
    for (const [k, val] of Object.entries(o)) {
      if (SECRET_KEYS.includes(k)) continue;
      if (hidePrivate && PRIVATE_USER_KEYS.includes(k)) continue;
      if (hidePrivate && k === "role" && val === "admin") continue;
      out[k] = walk(val);
    }
    return out;
  };
  return walk(body);
}

/** True if any user row in the body would need the viewer's admin status to decide. */
export function needsAdminCheck(body: unknown, viewerId: string | undefined): boolean {
  const stack: unknown[] = [body];
  const seen = new Set<object>();
  while (stack.length) {
    const v = stack.pop();
    if (v === null || typeof v !== "object" || seen.has(v as object)) continue;
    seen.add(v as object);
    if (Array.isArray(v)) {
      stack.push(...v);
      continue;
    }
    const o = v as Record<string, unknown>;
    if (looksLikeUser(o) && o.id !== viewerId) return true;
    stack.push(...Object.values(o));
  }
  return false;
}
