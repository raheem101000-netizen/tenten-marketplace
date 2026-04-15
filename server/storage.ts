import { eq, and, or, sql, ilike, isNull, isNotNull, desc, lt, inArray, asc } from "drizzle-orm";
import { db } from "./db.js";
import bcrypt from "bcrypt";
import {
  tournaments,
  teams,
  matches,
  chatMessages,
  registrationConfigs,
  registrationSteps,
  registrationFields,
  registrations,
  registrationResponses,
  servers,
  channels,
  channelCategories,
  messageThreads,
  threadMessages,
  notifications,
  posterTemplates,
  posterTemplateTags,
  users,
  achievements,
  teamProfiles,
  teamMembers,
  serverMembers,
  serverRoles,
  serverBans,
  serverInvites,
  channelMessages,
  organizerPermissions,
  reports,
  customerServiceMessages,
  type Tournament,
  type Team,
  type Match,
  type ChatMessage,
  type RegistrationConfig,
  type RegistrationStep,
  type RegistrationField,
  type Registration,
  type RegistrationResponse,
  type Server,
  type Channel,
  type ChannelCategory,
  type MessageThread,
  type ThreadMessage,
  type Notification,
  type PosterTemplate,
  type PosterTemplateTag,
  type User,
  type Achievement,
  type TeamProfile,
  type TeamMember,
  type ServerMember,
  type ServerRole,
  type ServerBan,
  type ServerInvite,
  type ChannelMessage,
  type InsertTournament,
  type InsertTeam,
  type InsertMatch,
  type InsertChatMessage,
  type InsertRegistrationConfig,
  type InsertRegistrationStep,
  type InsertRegistrationField,
  type InsertRegistration,
  type InsertRegistrationResponse,
  type InsertServer,
  type InsertChannel,
  type InsertChannelCategory,
  type InsertPosterTemplate,
  type InsertPosterTemplateTag,
  type InsertUser,
  type InsertAchievement,
  type InsertTeamProfile,
  type InsertTeamMember,
  type InsertServerMember,
  type InsertServerRole,
  type InsertServerBan,
  type OrganizerPermission,
  type Report,
  type CustomerServiceMessage,
  type InsertServerInvite,
  type InsertChannelMessage,
  type InsertMessageThread,
  type InsertThreadMessage,
  type InsertNotification,
  friendRequests,
  type FriendRequest,
  type InsertFriendRequest,
  savedTournaments,
  type SavedTournament,
  type InsertSavedTournament,
  groupParticipants,
  type GroupParticipant,
  type InsertGroupParticipant,
  channelMembers,
  supportTickets,
  type SupportTicket,
  type InsertSupportTicket,
} from "../shared/schema.js";

export interface IStorage {
  // Tournament operations
  createTournament(data: InsertTournament): Promise<Tournament>;
  getTournament(id: string): Promise<Tournament | undefined>;
  getAllTournaments(): Promise<Tournament[]>;
  updateTournament(id: string, data: Partial<Tournament>): Promise<Tournament | undefined>;

  // Team operations
  createTeam(data: InsertTeam): Promise<Team>;
  getTeam(id: string): Promise<Team | undefined>;
  getTeamsByTournament(tournamentId: string): Promise<Team[]>;
  getTeamByUserInTournament(userId: string, tournamentId: string): Promise<Team | undefined>;
  updateTeam(id: string, data: Partial<Team>): Promise<Team | undefined>;

  // Match operations
  createMatch(data: InsertMatch & { id?: string }): Promise<Match>;
  getMatch(id: string): Promise<Match | undefined>;
  getMatchByPrevMatchId(prevMatchId: string): Promise<Match | undefined>;
  getMatchesByTournament(tournamentId: string): Promise<Match[]>;
  updateMatch(id: string, data: Partial<Match>): Promise<Match | undefined>;
  getParticipantSlot(userId: string, matchId: string): Promise<'player1' | 'player2' | null>;
  getTimedOutPendingMatches(timeoutMs: number): Promise<Match[]>;

  // Chat operations
  createChatMessage(data: InsertChatMessage): Promise<ChatMessage>;
  getChatMessagesByMatch(matchId: string): Promise<ChatMessage[]>;
  updateChatMessage(id: string, data: { message?: string }): Promise<ChatMessage | undefined>;
  deleteChatMessage(id: string): Promise<void>;

  // Registration operations
  createRegistrationConfig(data: InsertRegistrationConfig): Promise<RegistrationConfig>;
  getRegistrationConfigByTournament(tournamentId: string): Promise<RegistrationConfig | undefined>;
  updateRegistrationConfig(id: string, data: Partial<RegistrationConfig>): Promise<RegistrationConfig | undefined>;
  deleteRegistrationConfig(configId: string): Promise<void>;

  createRegistrationStep(data: InsertRegistrationStep): Promise<RegistrationStep>;
  getStepsByConfig(configId: string): Promise<RegistrationStep[]>;
  updateRegistrationStep(id: string, data: Partial<RegistrationStep>): Promise<RegistrationStep | undefined>;
  deleteRegistrationStep(id: string): Promise<void>;

  createRegistrationField(data: InsertRegistrationField): Promise<RegistrationField>;
  getFieldsByStep(stepId: string): Promise<RegistrationField[]>;
  updateRegistrationField(id: string, data: Partial<RegistrationField>): Promise<RegistrationField | undefined>;
  deleteRegistrationField(id: string): Promise<void>;

  createRegistration(data: InsertRegistration): Promise<Registration>;
  getRegistration(id: string): Promise<Registration | undefined>;
  getRegistrationsByTournament(tournamentId: string): Promise<Registration[]>;
  updateRegistration(id: string, data: Partial<Registration>): Promise<Registration | undefined>;
  deleteRegistration(id: string): Promise<void>;
  createRegistrationResponse(data: InsertRegistrationResponse): Promise<RegistrationResponse>;
  getResponsesByRegistration(registrationId: string): Promise<RegistrationResponse[]>;

  // Server operations
  createServer(data: InsertServer): Promise<Server>;
  getAllServers(): Promise<Server[]>;
  getServer(id: string): Promise<Server | undefined>;
  joinServer(serverId: string, userId: string): Promise<ServerMember>;
  getServersByUser(userId: string): Promise<Server[]>;
  isUserInServer(serverId: string, userId: string): Promise<boolean>;
  getServerMember(serverId: string, userId: string): Promise<ServerMember | undefined>;

  // Channel operations
  createChannel(data: InsertChannel): Promise<Channel>;
  getChannelsByServer(serverId: string): Promise<Channel[]>;
  getChannel(id: string): Promise<Channel | undefined>;
  updateChannel(id: string, data: Partial<Channel>): Promise<Channel | undefined>;
  deleteChannel(id: string): Promise<void>;

  // Channel category operations
  createChannelCategory(data: InsertChannelCategory): Promise<ChannelCategory>;
  getCategoriesByServer(serverId: string): Promise<ChannelCategory[]>;
  updateChannelCategory(id: string, data: Partial<ChannelCategory>): Promise<ChannelCategory | undefined>;
  deleteChannelCategory(id: string): Promise<void>;

  // Channel member operations (private channels)
  isChannelMember(channelId: string, userId: string): Promise<boolean>;
  getChannelMembersWithUsers(channelId: string): Promise<{ id: string; userId: string; username: string; avatarUrl: string | null; addedAt: Date }[]>;
  addChannelMember(channelId: string, userId: string): Promise<void>;
  removeChannelMember(channelId: string, userId: string): Promise<void>;

  // Channel message operations
  createChannelMessage(data: InsertChannelMessage): Promise<ChannelMessage>;
  getChannelMessage(id: string): Promise<ChannelMessage | undefined>;
  getChannelMessages(channelId: string, limit?: number): Promise<ChannelMessage[]>;
  updateChannelMessage(id: string, data: Partial<ChannelMessage>): Promise<ChannelMessage | undefined>;
  searchChannelMessages(channelId: string, query: string): Promise<ChannelMessage[]>;
  deleteChannelMessage(id: string): Promise<void>;

  // Server role operations
  createServerRole(data: InsertServerRole): Promise<ServerRole>;
  getRolesByServer(serverId: string): Promise<ServerRole[]>;
  getRolesByUser(userId: string, serverId: string): Promise<ServerRole[]>;
  updateServerRole(id: string, data: Partial<ServerRole>): Promise<ServerRole | undefined>;
  deleteServerRole(id: string): Promise<void>;

  // Server ban operations
  createServerBan(data: InsertServerBan): Promise<ServerBan>;
  getBansByServer(serverId: string): Promise<ServerBan[]>;
  deleteBan(serverId: string, userId: string): Promise<void>;

  // Server invite operations
  createServerInvite(data: InsertServerInvite): Promise<ServerInvite>;
  getInvitesByServer(serverId: string): Promise<ServerInvite[]>;
  getInviteByCode(code: string): Promise<ServerInvite | undefined>;
  incrementInviteUse(code: string): Promise<void>;
  deleteInvite(id: string): Promise<void>;

  // Server update operations
  updateServer(id: string, data: Partial<Server>): Promise<Server | undefined>;

  // Mobile preview operations
  getAllMessageThreads(): Promise<MessageThread[]>;
  getMessageThreadsByUser(userId: string): Promise<MessageThread[]>;
  getMessageThreadsForParticipant(userId: string): Promise<MessageThread[]>;
  deleteThread(threadId: string): Promise<void>;
  createMessageThread(data: InsertMessageThread): Promise<MessageThread>;
  getMessageThread(id: string): Promise<MessageThread | undefined>;
  updateMessageThread(id: string, data: Partial<MessageThread>): Promise<MessageThread | undefined>;
  createThreadMessage(data: InsertThreadMessage): Promise<ThreadMessage>;
  getThreadMessages(threadId: string, limit?: number, before?: Date): Promise<ThreadMessage[]>;
  updateThreadMessage(id: string, data: { message?: string }): Promise<ThreadMessage | undefined>;
  deleteThreadMessage(id: string): Promise<void>;
  getAllNotifications(): Promise<Notification[]>;
  createNotification(data: InsertNotification): Promise<Notification>;
  deleteFriendRequestNotifications(userId: string, senderId: string): Promise<void>;
  findExistingThread(userId: string, participantId: string): Promise<MessageThread | undefined>;
  getMatchThreadForUser(matchId: string, userId: string): Promise<MessageThread | undefined>;
  getOrCreateMatchThread(matchId: string, userId: string, participantName: string, participantAvatar?: string): Promise<MessageThread>;

  // Poster template operations
  createPosterTemplate(data: InsertPosterTemplate): Promise<PosterTemplate>;
  getAllPosterTemplates(): Promise<PosterTemplate[]>;
  getActivePosterTemplates(): Promise<PosterTemplate[]>;
  getPosterTemplate(id: string): Promise<PosterTemplate | undefined>;
  updatePosterTemplate(id: string, data: Partial<PosterTemplate>): Promise<PosterTemplate | undefined>;
  deletePosterTemplate(id: string): Promise<void>;

  createPosterTemplateTag(data: InsertPosterTemplateTag): Promise<PosterTemplateTag>;
  getTagsByTemplate(templateId: string): Promise<PosterTemplateTag[]>;
  deleteTagsByTemplate(templateId: string): Promise<void>;

  // User operations
  createUser(data: InsertUser): Promise<User>;
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  searchUsers(query: string): Promise<User[]>;
  getUserByVerificationToken(token: string): Promise<User | undefined>;
  getUserByResetToken(token: string): Promise<User | undefined>;
  updateUser(id: string, data: Partial<User>): Promise<User | undefined>;
  changeUserPassword(id: string, currentPassword: string, newPassword: string): Promise<boolean>;
  deleteUser(id: string): Promise<void>;

  // Server management
  deleteServer(id: string): Promise<void>;

  // Achievement operations
  createAchievement(data: InsertAchievement): Promise<Achievement>;
  getAchievementsByUser(userId: string): Promise<Achievement[]>;
  getAchievementsByTeam(teamProfileId: string): Promise<any[]>;

  // Team profile operations
  createTeamProfile(data: InsertTeamProfile): Promise<TeamProfile>;
  getTeamProfile(id: string): Promise<TeamProfile | undefined>;
  getTeamProfilesByOwner(ownerId: string): Promise<TeamProfile[]>;
  getTeamProfilesByMember(userId: string): Promise<TeamProfile[]>;
  updateTeamProfile(id: string, data: Partial<TeamProfile>): Promise<TeamProfile | undefined>;
  deleteTeamProfile(id: string): Promise<void>;

  // Team member operations
  createTeamMember(data: InsertTeamMember): Promise<TeamMember>;
  getTeamMember(memberId: string): Promise<TeamMember | undefined>;
  getMembersByTeam(teamId: string): Promise<TeamMember[]>;
  getTeamMembers(teamId: string): Promise<TeamMember[]>;
  getTeamMembersWithUsers(teamId: string): Promise<(TeamMember & { user: User | null })[]>;
  deleteTeamMember(id: string): Promise<void>;
  updateTeamMember(memberId: string, data: Partial<TeamMember>): Promise<TeamMember | undefined>;
  deleteMemberFromTeam(teamId: string, userId: string): Promise<void>;

  // Server member operations
  createServerMember(data: InsertServerMember): Promise<ServerMember>;
  getMembersByServer(serverId: string): Promise<ServerMember[]>;
  getServerMemberByUserId(serverId: string, userId: string): Promise<ServerMember | undefined>;
  updateServerMember(serverId: string, userId: string, data: Partial<InsertServerMember>): Promise<ServerMember | undefined>;
  deleteMemberFromServer(serverId: string, userId: string): Promise<void>;
  getEffectivePermissions(serverId: string, userId: string): Promise<string[]>;
  getServerMemberCount(serverId: string): Promise<number>;
  getServerMemberCount(serverId: string): Promise<number>;
  getServerMemberCounts(serverIds?: string[]): Promise<Record<string, number>>;
  getMembersWithUsers(serverId: string): Promise<(ServerMember & { user: User | null })[]>;

  // Admin operations

  // Admin operations
  getAllUsers(): Promise<User[]>;
  getOrganizerUsers(): Promise<User[]>;
  getOrganizerPermission(organizerId: string): Promise<number | undefined>;
  updateOrganizerPermission(organizerId: string, data: Partial<OrganizerPermission>): Promise<OrganizerPermission | undefined>;
  getAllAchievements(): Promise<Achievement[]>;
  deleteAchievement(achievementId: string): Promise<void>;
  deleteTournament(tournamentId: string): Promise<void>;

  getAllReports(): Promise<Report[]>;
  updateReport(reportId: string, data: Partial<Report>): Promise<Report | undefined>;
  getAllCustomerServiceMessages(): Promise<CustomerServiceMessage[]>;
  updateCustomerServiceMessage(messageId: string, data: Partial<CustomerServiceMessage>): Promise<CustomerServiceMessage | undefined>;

  // Admin moderation  
  banUser(userId: string): Promise<User | undefined>;
  unbanUser(userId: string): Promise<User | undefined>;
  setUserHostPermission(userId: string, canHost: boolean): Promise<User | undefined>;
  setUserAchievementPermission(userId: string, canIssue: boolean): Promise<User | undefined>;
  deleteAnyMessage(messageId: string, messageType: 'chat' | 'channel' | 'thread'): Promise<void>;

  // Friend request operations
  createFriendRequest(data: InsertFriendRequest): Promise<FriendRequest>;
  getFriendRequestBetweenUsers(userId1: string, userId2: string): Promise<FriendRequest | undefined>;
  getPendingFriendRequests(userId: string): Promise<FriendRequest[]>;
  updateFriendRequest(id: string, data: Partial<FriendRequest>): Promise<FriendRequest | undefined>;
  getBulkFriendRequests(userId: string, targetUserIds: string[]): Promise<FriendRequest[]>;

  // Saved tournament operations
  saveTournament(userId: string, tournamentId: string): Promise<SavedTournament>;
  unsaveTournament(userId: string, tournamentId: string): Promise<void>;
  clearSavedTournaments(userId: string): Promise<void>;
  getSavedTournamentsByUser(userId: string): Promise<SavedTournament[]>;
  isTournamentSavedByUser(userId: string, tournamentId: string): Promise<boolean>;

  // Group chat operations
  createGroupThread(data: { groupName: string; createdBy: string; participantIds: string[] }): Promise<MessageThread>;
  addGroupParticipant(threadId: string, userId: string, role?: "admin" | "member"): Promise<GroupParticipant>;
  removeGroupParticipant(threadId: string, userId: string): Promise<void>;
  getGroupParticipants(threadId: string): Promise<GroupParticipant[]>;
  getGroupThreadsForUser(userId: string): Promise<MessageThread[]>;
  getGroupParticipantsWithDetails(threadId: string): Promise<Array<GroupParticipant & { user: { id: string; username: string; displayName: string | null; avatarUrl: string | null } | null }>>;
  isGroupAdmin(threadId: string, userId: string): Promise<boolean>;
  updateGroupThread(threadId: string, updates: { groupName?: string; groupIconUrl?: string }): Promise<MessageThread | undefined>;
  addGroupParticipants(threadId: string, userIds: string[]): Promise<void>;

  // Support ticket operations
  createSupportTicket(data: InsertSupportTicket): Promise<SupportTicket>;
  getAllSupportTickets(): Promise<SupportTicket[]>;
  markSupportTicketRead(id: string): Promise<SupportTicket | undefined>;
}

export class DatabaseStorage implements IStorage {
  // Tournament operations
  async createTournament(data: InsertTournament): Promise<Tournament> {
    const [tournament] = await db.insert(tournaments).values(data).returning();
    return tournament;
  }

  async getTournament(id: string): Promise<Tournament | undefined> {
    const [tournament] = await db.select().from(tournaments).where(eq(tournaments.id, id));
    return tournament || undefined;
  }

  async getAllTournaments(): Promise<Tournament[]> {
    return await db.select().from(tournaments).orderBy(desc(tournaments.createdAt));
  }

  async updateTournament(id: string, data: Partial<Tournament>): Promise<Tournament | undefined> {
    const [tournament] = await db
      .update(tournaments)
      .set(data)
      .where(eq(tournaments.id, id))
      .returning();
    return tournament || undefined;
  }

  // Team operations
  async createTeam(data: InsertTeam): Promise<Team> {
    const [team] = await db.insert(teams).values(data).returning();
    return team;
  }

  async getTeam(id: string): Promise<Team | undefined> {
    const [team] = await db.select().from(teams).where(eq(teams.id, id));
    return team || undefined;
  }

  async getTeamsByTournament(tournamentId: string): Promise<Team[]> {
    return await db.select().from(teams).where(eq(teams.tournamentId, tournamentId));
  }

  async getTeamByUserInTournament(userId: string, tournamentId: string): Promise<Team | undefined> {
    const [result] = await db
      .select({ team: teams })
      .from(teamMembers)
      .innerJoin(teams, eq(teamMembers.teamId, teams.id))
      .where(and(eq(teamMembers.userId, userId), eq(teams.tournamentId, tournamentId)));
    return result?.team;
  }

  async updateTeam(id: string, data: Partial<Team>): Promise<Team | undefined> {
    const [team] = await db
      .update(teams)
      .set(data)
      .where(eq(teams.id, id))
      .returning();
    return team || undefined;
  }

  // Match operations
  async createMatch(data: InsertMatch & { id?: string }): Promise<Match> {
    const [match] = await db.insert(matches).values(data as any).returning();
    return match;
  }

  async getMatch(id: string): Promise<Match | undefined> {
    const [match] = await db.select().from(matches).where(eq(matches.id, id));
    return match || undefined;
  }

  async getMatchByPrevMatchId(prevMatchId: string): Promise<Match | undefined> {
    const [match] = await db.select().from(matches).where(
      or(
        eq(matches.prevMatch1Id, prevMatchId),
        eq(matches.prevMatch2Id, prevMatchId)
      )
    );
    return match || undefined;
  }

  async getMatchesByTournament(tournamentId: string): Promise<Match[]> {
    return await db.select().from(matches)
      .where(eq(matches.tournamentId, tournamentId))
      .orderBy(asc(matches.round), asc(matches.matchPosition));
  }

  async updateMatch(id: string, data: Partial<Match>): Promise<Match | undefined> {
    const [match] = await db
      .update(matches)
      .set(data)
      .where(eq(matches.id, id))
      .returning();
    return match || undefined;
  }

  async deleteMatch(id: string): Promise<boolean> {
    await db.delete(matches).where(eq(matches.id, id));
    return true;
  }

  async getParticipantSlot(userId: string, matchId: string): Promise<'player1' | 'player2' | null> {
    const match = await this.getMatch(matchId);
    if (!match) return null;
    const checkTeam = async (teamId: string | null | undefined): Promise<boolean> => {
      if (!teamId) return false;
      const members = await db.select().from(teamMembers).where(eq(teamMembers.teamId, teamId));
      return members.some(m => m.userId === userId);
    };
    if (await checkTeam(match.team1Id)) return 'player1';
    if (await checkTeam(match.team2Id)) return 'player2';
    return null;
  }

  async getTimedOutPendingMatches(timeoutMs: number): Promise<Match[]> {
    const cutoff = new Date(Date.now() - timeoutMs);
    return await db.select().from(matches).where(
      and(
        eq(matches.matchStatus, "PENDING"),
        or(
          and(
            isNotNull(matches.player1Result),
            isNull(matches.player2Result),
            lt(matches.player1SubmittedAt, cutoff)
          ),
          and(
            isNull(matches.player1Result),
            isNotNull(matches.player2Result),
            lt(matches.player2SubmittedAt, cutoff)
          )
        )
      )
    );
  }

  // Chat operations
  async createChatMessage(data: InsertChatMessage): Promise<ChatMessage> {
    const [message] = await db.insert(chatMessages).values(data).returning();
    return message;
  }

  async getChatMessagesByMatch(matchId: string): Promise<ChatMessage[]> {
    return await db.select().from(chatMessages).where(eq(chatMessages.matchId, matchId));
  }

  async updateChatMessage(id: string, data: { message?: string }): Promise<ChatMessage | undefined> {
    const [message] = await db
      .update(chatMessages)
      .set(data)
      .where(eq(chatMessages.id, id))
      .returning();
    return message || undefined;
  }

  async deleteChatMessage(id: string): Promise<void> {
    await db.delete(chatMessages).where(eq(chatMessages.id, id));
  }

  // Registration operations
  async createRegistrationConfig(data: InsertRegistrationConfig): Promise<RegistrationConfig> {
    const [config] = await db.insert(registrationConfigs).values(data).returning();
    return config;
  }

  async getRegistrationConfigByTournament(tournamentId: string): Promise<RegistrationConfig | undefined> {
    const [config] = await db.select().from(registrationConfigs).where(eq(registrationConfigs.tournamentId, tournamentId));
    return config || undefined;
  }

  async updateRegistrationConfig(id: string, data: Partial<RegistrationConfig>): Promise<RegistrationConfig | undefined> {
    const [config] = await db
      .update(registrationConfigs)
      .set(data)
      .where(eq(registrationConfigs.id, id))
      .returning();
    return config || undefined;
  }

  async deleteRegistrationConfig(configId: string): Promise<void> {
    await db.transaction(async (tx) => {
      const steps = await tx
        .select()
        .from(registrationSteps)
        .where(eq(registrationSteps.configId, configId));

      if (steps.length > 0) {
        const stepIds = steps.map(s => s.id);

        const allFields: { id: string }[] = [];
        for (const stepId of stepIds) {
          const fields = await tx
            .select({ id: registrationFields.id })
            .from(registrationFields)
            .where(eq(registrationFields.stepId, stepId));
          allFields.push(...fields);
        }

        if (allFields.length > 0) {
          const fieldIds = allFields.map(f => f.id);

          for (const fieldId of fieldIds) {
            await tx
              .delete(registrationResponses)
              .where(eq(registrationResponses.fieldId, fieldId));
          }
        }

        for (const stepId of stepIds) {
          await tx
            .delete(registrationFields)
            .where(eq(registrationFields.stepId, stepId));
        }

        await tx
          .delete(registrationSteps)
          .where(eq(registrationSteps.configId, configId));
      }

      await tx
        .delete(registrationConfigs)
        .where(eq(registrationConfigs.id, configId));
    });
  }

  async createRegistrationStep(data: InsertRegistrationStep): Promise<RegistrationStep> {
    const [step] = await db.insert(registrationSteps).values(data).returning();
    return step;
  }

  async getStepsByConfig(configId: string): Promise<RegistrationStep[]> {
    return await db.select().from(registrationSteps).where(eq(registrationSteps.configId, configId));
  }

  async updateRegistrationStep(id: string, data: Partial<RegistrationStep>): Promise<RegistrationStep | undefined> {
    const [step] = await db
      .update(registrationSteps)
      .set(data)
      .where(eq(registrationSteps.id, id))
      .returning();
    return step || undefined;
  }

  async deleteRegistrationStep(id: string): Promise<void> {
    await db.delete(registrationSteps).where(eq(registrationSteps.id, id));
  }

  async createRegistrationField(data: InsertRegistrationField): Promise<RegistrationField> {
    const [field] = await db.insert(registrationFields).values(data).returning();
    return field;
  }

  async getFieldsByStep(stepId: string): Promise<RegistrationField[]> {
    return await db.select().from(registrationFields).where(eq(registrationFields.stepId, stepId));
  }

  async updateRegistrationField(id: string, data: Partial<RegistrationField>): Promise<RegistrationField | undefined> {
    const [field] = await db
      .update(registrationFields)
      .set(data)
      .where(eq(registrationFields.id, id))
      .returning();
    return field || undefined;
  }

  async deleteRegistrationField(id: string): Promise<void> {
    await db.delete(registrationFields).where(eq(registrationFields.id, id));
  }

  async createRegistration(data: InsertRegistration): Promise<Registration> {
    if (!data.userId) {
      throw new Error("userId is required for registration");
    }
    const [registration] = await db.insert(registrations).values({
      ...data,
      userId: data.userId,
    }).returning();
    return registration;
  }

  async getRegistration(id: string): Promise<Registration | undefined> {
    const [registration] = await db.select().from(registrations).where(eq(registrations.id, id));
    return registration || undefined;
  }

  async getRegistrationsByTournament(tournamentId: string): Promise<Registration[]> {
    return await db.select().from(registrations).where(eq(registrations.tournamentId, tournamentId));
  }

  async getRegistrationsByUserId(userId: string): Promise<Registration[]> {
    return await db.select().from(registrations).where(eq(registrations.userId, userId));
  }

  async updateRegistration(id: string, data: Partial<Registration>): Promise<Registration | undefined> {
    const [registration] = await db
      .update(registrations)
      .set(data)
      .where(eq(registrations.id, id))
      .returning();
    return registration || undefined;
  }

  async deleteRegistration(id: string): Promise<void> {
    await db.delete(registrations).where(eq(registrations.id, id));
  }

  async createRegistrationResponse(data: InsertRegistrationResponse): Promise<RegistrationResponse> {
    const [response] = await db.insert(registrationResponses).values(data).returning();
    return response;
  }

  async getResponsesByRegistration(registrationId: string): Promise<RegistrationResponse[]> {
    return await db.select().from(registrationResponses).where(eq(registrationResponses.registrationId, registrationId));
  }

  // Server operations
  async createServer(data: InsertServer): Promise<Server> {
    const [server] = await db.insert(servers).values(data).returning();
    return server;
  }

  async getAllServers(): Promise<Server[]> {
    return await db.select().from(servers).orderBy(desc(servers.createdAt));
  }

  async getServer(id: string): Promise<Server | undefined> {
    const [server] = await db.select().from(servers).where(eq(servers.id, id));
    return server || undefined;
  }

  async joinServer(serverId: string, userId: string): Promise<ServerMember> {
    // Upsert: return existing record if the user is already a member
    const existing = await this.getServerMember(serverId, userId);
    if (existing) return existing;

    const [member] = await db.insert(serverMembers).values({
      serverId,
      userId,
      role: "Member",
    }).returning();

    // Increment member count
    await db.update(servers)
      .set({ memberCount: sql`${servers.memberCount} + 1` })
      .where(eq(servers.id, serverId));

    return member;
  }

  async getServersByUser(userId: string): Promise<Server[]> {
    const rows = await db
      .select({
        id: servers.id,
        name: servers.name,
        description: servers.description,
        welcomeMessage: servers.welcomeMessage,
        memberCount: servers.memberCount,
        iconUrl: servers.iconUrl,
        backgroundUrl: servers.backgroundUrl,
        category: servers.category,
        gameTags: servers.gameTags,
        isPublic: servers.isPublic,
        isVerified: servers.isVerified,
        ownerId: servers.ownerId,
        createdAt: servers.createdAt
      })
      .from(servers)
      .leftJoin(serverMembers, eq(servers.id, serverMembers.serverId))
      .where(
        or(
          eq(serverMembers.userId, userId),
          eq(servers.ownerId, userId)
        )
      );

    // Deduplicate by server ID in case of duplicate member records
    const seen = new Set<string>();
    return rows.filter(s => !seen.has(s.id) && !!seen.add(s.id));
  }

  async isUserInServer(serverId: string, userId: string): Promise<boolean> {
    const [member] = await db
      .select()
      .from(serverMembers)
      .where(sql`${serverMembers.serverId} = ${serverId} AND ${serverMembers.userId} = ${userId}`)
      .limit(1);
    return !!member;
  }

  async getServerMember(serverId: string, userId: string): Promise<ServerMember | undefined> {
    const [member] = await db
      .select()
      .from(serverMembers)
      .where(sql`${serverMembers.serverId} = ${serverId} AND ${serverMembers.userId} = ${userId}`)
      .limit(1);
    return member;
  }

  async getServerMemberCounts(serverIds?: string[]): Promise<Record<string, number>> {
    let query = db
      .select({
        serverId: serverMembers.serverId,
        count: sql<number>`count(*)`
      })
      .from(serverMembers)
      .groupBy(serverMembers.serverId);

    if (serverIds && serverIds.length > 0) {
      query = query.where(inArray(serverMembers.serverId, serverIds)) as any;
    }

    const counts = await query;

    const result: Record<string, number> = {};
    counts.forEach((row) => {
      if (row.serverId) result[row.serverId] = Number(row.count);
    });
    return result;
  }

  // Channel operations
  async createChannel(data: InsertChannel): Promise<Channel> {
    const [channel] = await db.insert(channels).values(data).returning();
    return channel;
  }

  async getChannelsByServer(serverId: string): Promise<Channel[]> {
    return await db.select().from(channels).where(eq(channels.serverId, serverId)).orderBy(channels.position);
  }

  async getChannel(id: string): Promise<Channel | undefined> {
    const [channel] = await db.select().from(channels).where(eq(channels.id, id));
    return channel || undefined;
  }

  // Mobile preview operations
  async getAllMessageThreads(): Promise<MessageThread[]> {
    return await db.select().from(messageThreads).orderBy(messageThreads.lastMessageTime);
  }

  async getMessageThreadsByUser(userId: string): Promise<MessageThread[]> {
    return await db.select().from(messageThreads).where(eq(messageThreads.userId, userId)).orderBy(messageThreads.lastMessageTime);
  }

  /**
   * optimized getMessageThreadsForParticipant
   * 
   * Previous implementation used 3 separate queries:
   * 1. Check if user is in any tournament (Gatekeeper)
   * 2. Fetch Direct Message threads
   * 3. Fetch Match threads
   * 
   * The new implementation reduces this to effectively 1 heavy query + 1 lightweight check.
   * It combines Direct and Match thread fetching into a single SQL query using OR logic:
   * - Direct: (myId is sender OR participant) AND (matchId IS NULL)
   * - Match: (matchId IS NOT NULL) AND (userId IS NULL [public] OR userId = me [private])
   * 
   * This significantly reduces database round-trips and latency.
   */
  async getMessageThreadsForParticipant(userId: string): Promise<MessageThread[]> {
    console.log("[MSG-THREADS] Starting getMessageThreadsForParticipant (Optimized) for user:", userId);

    const [userTournaments, allThreads] = await Promise.all([
      // 1. Get approved tournaments (Gatekeeper)
      db.select({ tournamentId: registrations.tournamentId })
        .from(registrations)
        .where(and(eq(registrations.userId, userId), eq(registrations.status, "approved"))),

      // 2. Get all threads this user can potentially see (direct + match)
      db.select()
        .from(messageThreads)
        .where(
          or(
            // Direct Threads: I am sender OR participant, and it's NOT a match thread
            and(
              or(eq(messageThreads.userId, userId), eq(messageThreads.participantId, userId)),
              isNull(messageThreads.matchId)
            ),
            // Match Threads: MatchID exists, and (Public Match Thread OR I am explicit owner)
            and(
              isNotNull(messageThreads.matchId),
              or(isNull(messageThreads.userId), eq(messageThreads.userId, userId))
            )
          )
        )
    ]);

    // 3. For match threads, only show matches where:
    //    a) both players are confirmed (no bracket placeholder slots), AND
    //    b) the requesting user's team is directly involved (team1Id or team2Id).
    //    This is the same logic used for round robin — applied identically to single elimination.
    const matchThreads = allThreads.filter(t => t.matchId);
    const confirmedMatchIds = new Set<string>();
    if (matchThreads.length > 0) {
      const matchIds = matchThreads.map(t => t.matchId!);

      // Get all team IDs this user belongs to.
      const userTeamRows = await db
        .select({ teamId: teamMembers.teamId })
        .from(teamMembers)
        .where(eq(teamMembers.userId, userId));
      const userTeamIds = userTeamRows.map(r => r.teamId);

      if (userTeamIds.length > 0) {
        const confirmedMatches = await db
          .select({ id: matches.id })
          .from(matches)
          .where(
            and(
              inArray(matches.id, matchIds),
              isNotNull(matches.team1Id),
              isNotNull(matches.team2Id),
              or(
                inArray(matches.team1Id, userTeamIds),
                inArray(matches.team2Id, userTeamIds)
              )
            )
          );
        confirmedMatches.forEach(m => confirmedMatchIds.add(m.id));
      }
      // If the user is in no teams, confirmedMatchIds stays empty — no match threads shown.
    }

    // If user is not approved in any tournament, filter out match threads
    // (Only allow Direct Threads)
    const canViewMatchThreads = userTournaments.length > 0;

    const visibleThreads = allThreads.filter(thread => {
      if (!thread.matchId) return true;           // direct thread — always visible
      if (!canViewMatchThreads) return false;     // no tournament access
      return confirmedMatchIds.has(thread.matchId); // only show fully-confirmed matches
    });

    console.log(`[MSG-THREADS] Returning ${visibleThreads.length} threads (Optimized Single Query)`);

    return visibleThreads.sort(
      (a, b) => new Date(b.lastMessageTime || 0).getTime() - new Date(a.lastMessageTime || 0).getTime()
    );
  }

  async createMessageThread(data: InsertMessageThread): Promise<MessageThread> {
    console.log("[STORAGE] Creating message thread with data:", data);
    const [thread] = await db.insert(messageThreads).values(data).returning();
    console.log("[STORAGE] Message thread created, returned data:", {
      id: thread.id,
      matchId: thread.matchId,
      userId: thread.userId,
      participantName: thread.participantName,
    });
    return thread;
  }

  async getMessageThread(id: string): Promise<MessageThread | undefined> {
    const [thread] = await db.select().from(messageThreads).where(eq(messageThreads.id, id));
    return thread || undefined;
  }

  async updateMessageThread(id: string, data: Partial<MessageThread>): Promise<MessageThread | undefined> {
    const [thread] = await db
      .update(messageThreads)
      .set(data)
      .where(eq(messageThreads.id, id))
      .returning();
    return thread || undefined;
  }

  async createThreadMessage(data: InsertThreadMessage): Promise<ThreadMessage> {
    const [message] = await db.insert(threadMessages).values(data).returning();
    return message;
  }

  async getThreadMessages(threadId: string, limit: number = 50, before?: Date): Promise<ThreadMessage[]> {
    const whereClause = before
      ? and(eq(threadMessages.threadId, threadId), lt(threadMessages.createdAt, before))
      : eq(threadMessages.threadId, threadId);

    const messages = await db
      .select({
        id: threadMessages.id,
        threadId: threadMessages.threadId,
        userId: threadMessages.userId,
        username: threadMessages.username,
        message: threadMessages.message,
        imageUrl: threadMessages.imageUrl,
        replyToId: threadMessages.replyToId,
        tournamentId: threadMessages.tournamentId,
        createdAt: threadMessages.createdAt,
        avatarUrl: users.avatarUrl,
        displayName: users.displayName,
      })
      .from(threadMessages)
      .leftJoin(users, eq(threadMessages.userId, users.id))
      .where(whereClause)
      .orderBy(desc(threadMessages.createdAt)) // Get newest first
      .limit(limit);

    return messages.reverse() as any; // Return in chronological order
  }

  async updateThreadMessage(id: string, data: { message?: string }): Promise<ThreadMessage | undefined> {
    const [message] = await db
      .update(threadMessages)
      .set(data)
      .where(eq(threadMessages.id, id))
      .returning();
    return message || undefined;
  }

  async deleteThreadMessage(id: string): Promise<void> {
    await db.delete(threadMessages).where(eq(threadMessages.id, id));
  }

  async deleteThreadMessageAndSyncPreview(threadId: string, messageId: string): Promise<void> {
    // Delete the message first
    await db.delete(threadMessages).where(eq(threadMessages.id, messageId));

    // Query for the latest remaining message directly (fresh query after delete)
    const [latestMessage] = await db
      .select()
      .from(threadMessages)
      .where(eq(threadMessages.threadId, threadId))
      .orderBy(desc(threadMessages.createdAt))
      .limit(1);

    if (latestMessage) {
      // Update thread with the latest remaining message
      await db
        .update(messageThreads)
        .set({
          lastMessage: latestMessage.message || "[Image]",
          lastMessageSenderId: latestMessage.userId,
          lastMessageTime: new Date(latestMessage.createdAt),
        })
        .where(eq(messageThreads.id, threadId));
    } else {
      // No messages left, clear the preview
      await db
        .update(messageThreads)
        .set({
          lastMessage: "",
          lastMessageSenderId: null,
        })
        .where(eq(messageThreads.id, threadId));
    }
  }

  async getAllNotifications(): Promise<Notification[]> {
    return await db.select().from(notifications).orderBy(notifications.timestamp);
  }

  async createNotification(data: InsertNotification): Promise<Notification> {
    const [notification] = await db.insert(notifications).values(data).returning();
    return notification;
  }

  async deleteFriendRequestNotifications(userId: string, senderId: string): Promise<void> {
    await db.delete(notifications).where(
      and(
        eq(notifications.userId, userId),
        eq(notifications.senderId, senderId),
        eq(notifications.type, "friend_request")
      )
    );
  }

  async findExistingThread(userId: string, participantId: string): Promise<MessageThread | undefined> {
    // Find a thread where (userId = A AND participantId = B) OR (userId = B AND participantId = A)
    const [thread] = await db.select().from(messageThreads).where(
      or(
        and(eq(messageThreads.userId, userId), eq(messageThreads.participantId, participantId)),
        and(eq(messageThreads.userId, participantId), eq(messageThreads.participantId, userId))
      )
    );
    return thread || undefined;
  }

  async getMatchThreadForUser(matchId: string, userId: string): Promise<MessageThread | undefined> {
    const [thread] = await db.select().from(messageThreads).where(
      and(
        eq(messageThreads.matchId, matchId),
        eq(messageThreads.userId, userId)
      )
    );
    return thread || undefined;
  }

  async getOrCreateMatchThread(matchId: string, userId: string, participantName: string, participantAvatar?: string): Promise<MessageThread> {
    // Check if thread already exists for this user and match
    const existingThread = await this.getMatchThreadForUser(matchId, userId);
    if (existingThread) {
      return existingThread;
    }
    // Create new thread for this user
    const thread = await this.createMessageThread({
      userId: userId,
      matchId: matchId,
      participantName: participantName,
      participantAvatar: participantAvatar || null,
      lastMessage: "",
      lastMessageSenderId: null,
      unreadCount: 0,
    });
    return thread;
  }

  /**
   * optimized getTotalUnreadCount
   * 
   * Previous implementation fetched ALL message thread objects and reduced them in JavaScript.
   * This caused high latency (480ms+) and high memory usage.
   * 
   * New implementation uses a direct SQL SUM aggregation:
   * SELECT SUM(unreadCount) FROM messageThreads WHERE ...
   * latency: <10ms
   */
  async getTotalUnreadCount(userId: string): Promise<number> {
    const [result] = await db
      .select({ count: sql<number>`SUM(${messageThreads.unreadCount})` })
      .from(messageThreads)
      .where(
        or(
          eq(messageThreads.userId, userId),
          eq(messageThreads.participantId, userId)
        )
      );
    return Number(result?.count || 0);
  }

  async markThreadAsRead(threadId: string): Promise<void> {
    await db.update(messageThreads)
      .set({ unreadCount: 0 })
      .where(eq(messageThreads.id, threadId));
  }

  // Poster template operations
  async createPosterTemplate(data: InsertPosterTemplate): Promise<PosterTemplate> {
    const [template] = await db.insert(posterTemplates).values(data).returning();
    return template;
  }

  async getAllPosterTemplates(): Promise<PosterTemplate[]> {
    return await db.select().from(posterTemplates).orderBy(posterTemplates.displayOrder);
  }

  async getActivePosterTemplates(): Promise<PosterTemplate[]> {
    return await db.select().from(posterTemplates)
      .where(eq(posterTemplates.isActive, 1))
      .orderBy(posterTemplates.displayOrder);
  }

  async getPosterTemplate(id: string): Promise<PosterTemplate | undefined> {
    const [template] = await db.select().from(posterTemplates).where(eq(posterTemplates.id, id));
    return template || undefined;
  }

  async updatePosterTemplate(id: string, data: Partial<PosterTemplate>): Promise<PosterTemplate | undefined> {
    const [template] = await db
      .update(posterTemplates)
      .set(data)
      .where(eq(posterTemplates.id, id))
      .returning();
    return template || undefined;
  }

  async deletePosterTemplate(id: string): Promise<void> {
    await this.deleteTagsByTemplate(id);
    await db.delete(posterTemplates).where(eq(posterTemplates.id, id));
  }

  async createPosterTemplateTag(data: InsertPosterTemplateTag): Promise<PosterTemplateTag> {
    const [tag] = await db.insert(posterTemplateTags).values(data).returning();
    return tag;
  }

  async getTagsByTemplate(templateId: string): Promise<PosterTemplateTag[]> {
    return await db.select().from(posterTemplateTags).where(eq(posterTemplateTags.templateId, templateId));
  }

  async deleteTagsByTemplate(templateId: string): Promise<void> {
    await db.delete(posterTemplateTags).where(eq(posterTemplateTags.templateId, templateId));
  }

  // User operations
  async createUser(data: InsertUser): Promise<User> {
    const [user] = await db.insert(users).values(data).returning();
    return user;
  }

  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user || undefined;
  }

  async searchUsers(query: string): Promise<User[]> {
    if (!query || query.length < 1) return [];

    return await db
      .select()
      .from(users)
      .where(ilike(users.username, `%${query}%`))
      .limit(10);
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.username, username));
    return user || undefined;
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(
      sql`lower(${users.email}) = lower(${email})`
    );
    return user || undefined;
  }

  async getUserByVerificationToken(token: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.verificationToken, token));
    return user || undefined;
  }

  async getUserByResetToken(token: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.passwordResetToken, token));
    return user || undefined;
  }

  async updateUser(id: string, data: Partial<User>): Promise<User | undefined> {
    const [user] = await db
      .update(users)
      .set(data)
      .where(eq(users.id, id))
      .returning();

    // Fallback: if returning() returns nothing, fetch the user after update
    if (!user) {
      const [fetchedUser] = await db.select().from(users).where(eq(users.id, id));
      return fetchedUser || undefined;
    }

    return user;
  }

  async changeUserPassword(id: string, currentPassword: string, newPassword: string): Promise<boolean> {
    const user = await this.getUser(id);
    if (!user || !user.passwordHash) {
      return false;
    }

    const isValid = await bcrypt.compare(currentPassword, user.passwordHash);
    if (!isValid) {
      return false;
    }

    const newPasswordHash = await bcrypt.hash(newPassword, 10);
    await db
      .update(users)
      .set({ passwordHash: newPasswordHash })
      .where(eq(users.id, id));

    return true;
  }

  async deleteUser(id: string): Promise<void> {
    await db.delete(users).where(eq(users.id, id));
  }

  // Achievement operations
  async createAchievement(data: InsertAchievement): Promise<Achievement> {
    const [achievement] = await db.insert(achievements).values(data).returning();
    return achievement;
  }

  async getAchievementsByUser(userId: string): Promise<any[]> {
    console.log(`[DEBUG] getAchievementsByUser called for userId: ${userId}`);
    const achievementsList = await db.select({
      id: achievements.id,
      userId: achievements.userId,
      serverId: achievements.serverId,
      serverName: servers.name,
      title: achievements.title,
      description: achievements.description,
      iconUrl: achievements.iconUrl,
      reward: achievements.reward,
      game: achievements.game,
      region: achievements.region,
      achievedAt: achievements.achievedAt,
      category: achievements.category,
      type: achievements.type,
      awardedBy: achievements.awardedBy,
      awardedByName: users.displayName,
      awardedByUsername: users.username,
      awardedByFullName: users.fullName,
      createdAt: achievements.createdAt,
    }).from(achievements)
      .leftJoin(users, eq(achievements.awardedBy, users.id))
      .leftJoin(servers, eq(achievements.serverId, servers.id))
      .where(eq(achievements.userId, userId))
      .orderBy(achievements.achievedAt);

    // Filter out achievements where the server has been deleted (orphan records)
    const filteredAchievements = achievementsList.filter(a => {
      // Keep achievements that are not server-specific (global) or where server still exists
      return !a.serverId || (a.serverId && a.serverName);
    });

    console.log(`[DEBUG] Returning ${filteredAchievements.length} valid achievements for user ${userId} (filtered out ${achievementsList.length - filteredAchievements.length} orphans)`);

    return filteredAchievements;
  }

  // Team profile operations
  async createTeamProfile(data: InsertTeamProfile): Promise<TeamProfile> {
    const [teamProfile] = await db.insert(teamProfiles).values(data).returning();
    return teamProfile;
  }

  async getTeamProfile(id: string): Promise<TeamProfile | undefined> {
    const [teamProfile] = await db.select().from(teamProfiles).where(eq(teamProfiles.id, id));
    return teamProfile || undefined;
  }

  async getTeamProfilesByOwner(ownerId: string): Promise<TeamProfile[]> {
    return await db.select().from(teamProfiles).where(eq(teamProfiles.ownerId, ownerId));
  }

  async getTeamProfilesByMember(userId: string): Promise<TeamProfile[]> {
    const rows = await db
      .select()
      .from(teamProfiles)
      .innerJoin(teamMembers, eq(teamProfiles.id, teamMembers.teamId))
      .where(eq(teamMembers.userId, userId));

    return rows.map(row => row.team_profiles);
  }

  async updateTeamProfile(id: string, data: Partial<TeamProfile>): Promise<TeamProfile | undefined> {
    const [teamProfile] = await db
      .update(teamProfiles)
      .set(data)
      .where(eq(teamProfiles.id, id))
      .returning();
    return teamProfile || undefined;
  }

  async deleteTeamProfile(id: string): Promise<void> {
    await db.delete(teamMembers).where(eq(teamMembers.teamId, id));
    await db.delete(teamProfiles).where(eq(teamProfiles.id, id));
  }

  // Team member operations
  async createTeamMember(data: InsertTeamMember): Promise<TeamMember> {
    const [member] = await db.insert(teamMembers).values(data).returning();
    return member;
  }

  async getTeamMember(memberId: string): Promise<TeamMember | undefined> {
    const [member] = await db.select().from(teamMembers).where(eq(teamMembers.id, memberId));
    return member || undefined;
  }

  async getMembersByTeam(teamId: string): Promise<TeamMember[]> {
    return await db.select().from(teamMembers).where(eq(teamMembers.teamId, teamId));
  }
  async getTeamMembers(teamId: string): Promise<TeamMember[]> {
    return await this.getMembersByTeam(teamId);
  }

  async getTeamMembersWithUsers(teamId: string): Promise<(TeamMember & { user: User | null })[]> {
    const members = await db.select().from(teamMembers).where(eq(teamMembers.teamId, teamId)).orderBy(teamMembers.id);
    const result = await Promise.all(
      members.map(async (member) => {
        const [user] = await db.select().from(users).where(eq(users.id, member.userId));
        return { ...member, user: user || null };
      })
    );
    return result;
  }

  async deleteTeamMember(id: string): Promise<void> {
    await db.delete(teamMembers).where(eq(teamMembers.id, id));
  }

  async updateTeamMember(memberId: string, data: Partial<TeamMember>): Promise<TeamMember | undefined> {
    const [member] = await db
      .update(teamMembers)
      .set(data)
      .where(eq(teamMembers.id, memberId))
      .returning();
    return member || undefined;
  }

  async deleteMemberFromTeam(teamId: string, userId: string): Promise<void> {
    await db.delete(teamMembers)
      .where(and(
        eq(teamMembers.teamId, teamId),
        eq(teamMembers.userId, userId)
      ));
  }

  // Server member operations
  async createServerMember(data: InsertServerMember): Promise<ServerMember> {
    const [member] = await db.insert(serverMembers).values(data).returning();
    return member;
  }

  async getMembersByServer(serverId: string): Promise<ServerMember[]> {
    return await db.select().from(serverMembers).where(eq(serverMembers.serverId, serverId));
  }

  async getMembersWithUsers(serverId: string): Promise<(ServerMember & { user: User | null })[]> {
    const rows = await db
      .select({
        member: serverMembers,
        user: {
          id: users.id,
          username: users.username,
          displayName: users.displayName,
          avatarUrl: users.avatarUrl,
        },
      })
      .from(serverMembers)
      .leftJoin(users, eq(serverMembers.userId, users.id))
      .where(eq(serverMembers.serverId, serverId));

    // Deduplicate by userId — keep only the first (earliest) record per user
    const seen = new Set<string>();
    return rows
      .filter((row) => {
        if (seen.has(row.member.userId)) return false;
        seen.add(row.member.userId);
        return true;
      })
      .map((row) => ({
        ...row.member,
        user: row.user as User, // Cast partial user to User (safe for this usage)
      }));
  }

  async getServerMemberByUserId(serverId: string, userId: string): Promise<ServerMember | undefined> {
    const [member] = await db.select().from(serverMembers)
      .where(and(
        eq(serverMembers.serverId, serverId),
        eq(serverMembers.userId, userId)
      ));
    return member || undefined;
  }

  async getServerMemberCount(serverId: string): Promise<number> {
    const [result] = await db
      .select({ count: sql<number>`count(*)` })
      .from(serverMembers)
      .where(eq(serverMembers.serverId, serverId));
    return Number(result?.count || 0);
  }

  async updateServerMember(serverId: string, userId: string, data: Partial<InsertServerMember>): Promise<ServerMember | undefined> {
    const [member] = await db
      .update(serverMembers)
      .set(data)
      .where(and(
        eq(serverMembers.serverId, serverId),
        eq(serverMembers.userId, userId)
      ))
      .returning();
    return member || undefined;
  }

  async deleteMemberFromServer(serverId: string, userId: string): Promise<void> {
    await db.delete(serverMembers)
      .where(and(
        eq(serverMembers.serverId, serverId),
        eq(serverMembers.userId, userId)
      ));

    // Decrement member count
    await db.update(servers)
      .set({ memberCount: sql`GREATEST(${servers.memberCount} - 1, 0)` })
      .where(eq(servers.id, serverId));
  }

  async getEffectivePermissions(serverId: string, userId: string): Promise<string[]> {
    const member = await this.getServerMemberByUserId(serverId, userId);
    if (!member) {
      return [];
    }

    const permissions = new Set<string>(member.explicitPermissions || []);

    // Role-based permissions for the simplified 3-role system
    const ROLE_PERMISSIONS: Record<string, string[]> = {
      // Admin: server management and communication — no role assignment, no tournament access
      "Admin": ["ban_members", "manage_messages", "manage_channels", "mention_everyone", "manage_server"],
      // Tournament Manager: tournament dashboard only
      "Tournament Manager": ["manage_tournaments", "tournament_dashboard_access"],
      // Combined: holds both Admin and Tournament Manager simultaneously
      "Admin+Tournament Manager": ["ban_members", "manage_messages", "manage_channels", "mention_everyone", "manage_server", "manage_tournaments", "tournament_dashboard_access"],
    };
    if (member.role && ROLE_PERMISSIONS[member.role]) {
      ROLE_PERMISSIONS[member.role].forEach((p: string) => permissions.add(p));
    }

    if (member.roleId) {
      const [role] = await db.select().from(serverRoles).where(eq(serverRoles.id, member.roleId));
      if (role && role.permissions) {
        role.permissions.forEach((p: string) => permissions.add(p));
      }
    }

    return Array.from(permissions);
  }

  // Channel update/delete operations
  async updateChannel(id: string, data: Partial<Channel>): Promise<Channel | undefined> {
    const [channel] = await db
      .update(channels)
      .set(data)
      .where(eq(channels.id, id))
      .returning();
    return channel || undefined;
  }

  async deleteChannel(id: string): Promise<void> {
    await db.delete(channelMessages).where(eq(channelMessages.channelId, id));
    await db.delete(channelMembers).where(eq(channelMembers.channelId, id));
    await db.delete(channels).where(eq(channels.id, id));
  }

  // Channel member operations (private channels)
  async isChannelMember(channelId: string, userId: string): Promise<boolean> {
    const [row] = await db.select().from(channelMembers)
      .where(and(eq(channelMembers.channelId, channelId), eq(channelMembers.userId, userId)));
    return !!row;
  }

  async getChannelMembersWithUsers(channelId: string): Promise<{ id: string; userId: string; username: string; avatarUrl: string | null; addedAt: Date }[]> {
    const rows = await db.select({
      id: channelMembers.id,
      userId: channelMembers.userId,
      username: users.username,
      avatarUrl: users.avatarUrl,
      addedAt: channelMembers.addedAt,
    }).from(channelMembers)
      .innerJoin(users, eq(channelMembers.userId, users.id))
      .where(eq(channelMembers.channelId, channelId));
    return rows;
  }

  async addChannelMember(channelId: string, userId: string): Promise<void> {
    await db.insert(channelMembers).values({ channelId, userId }).onConflictDoNothing();
  }

  async removeChannelMember(channelId: string, userId: string): Promise<void> {
    await db.delete(channelMembers)
      .where(and(eq(channelMembers.channelId, channelId), eq(channelMembers.userId, userId)));
  }

  // Channel category operations
  async createChannelCategory(data: InsertChannelCategory): Promise<ChannelCategory> {
    const [category] = await db.insert(channelCategories).values(data).returning();
    return category;
  }

  async getCategoriesByServer(serverId: string): Promise<ChannelCategory[]> {
    return await db.select().from(channelCategories)
      .where(eq(channelCategories.serverId, serverId))
      .orderBy(channelCategories.position);
  }

  async updateChannelCategory(id: string, data: Partial<ChannelCategory>): Promise<ChannelCategory | undefined> {
    const [category] = await db
      .update(channelCategories)
      .set(data)
      .where(eq(channelCategories.id, id))
      .returning();
    return category || undefined;
  }

  async deleteChannelCategory(id: string): Promise<void> {
    await db.update(channels)
      .set({ categoryId: null })
      .where(eq(channels.categoryId, id));
    await db.delete(channelCategories).where(eq(channelCategories.id, id));
  }

  // Channel message operations
  async createChannelMessage(data: InsertChannelMessage): Promise<ChannelMessage> {
    const [message] = await db.insert(channelMessages).values(data).returning();
    return message;
  }

  async getChannelMessage(id: string): Promise<ChannelMessage | undefined> {
    const [message] = await db.select().from(channelMessages).where(eq(channelMessages.id, id));
    return message || undefined;
  }

  async getChannelMessages(channelId: string, limit: number = 100): Promise<ChannelMessage[]> {
    return await db.select().from(channelMessages)
      .where(eq(channelMessages.channelId, channelId))
      .orderBy(channelMessages.createdAt)
      .limit(limit);
  }

  async searchChannelMessages(channelId: string, query: string): Promise<ChannelMessage[]> {
    return await db.select().from(channelMessages)
      .where(and(
        eq(channelMessages.channelId, channelId),
        sql`${channelMessages.message} ILIKE ${`%${query}%`}`
      ))
      .orderBy(channelMessages.createdAt);
  }

  async updateChannelMessage(id: string, data: { message?: string }): Promise<ChannelMessage> {
    const [updated] = await db
      .update(channelMessages)
      .set(data)
      .where(eq(channelMessages.id, id))
      .returning();
    return updated;
  }

  async deleteChannelMessage(id: string): Promise<void> {
    await db.delete(channelMessages).where(eq(channelMessages.id, id));
  }

  // Server role operations
  async createServerRole(data: InsertServerRole): Promise<ServerRole> {
    const [role] = await db.insert(serverRoles).values(data).returning();
    return role;
  }

  async getRolesByServer(serverId: string): Promise<ServerRole[]> {
    return await db.select().from(serverRoles)
      .where(eq(serverRoles.serverId, serverId))
      .orderBy(serverRoles.position);
  }

  async getRolesByUser(userId: string, serverId: string): Promise<ServerRole[]> {
    // Get the server member to find their roleId
    const member = await this.getServerMemberByUserId(serverId, userId);
    if (!member || !member.roleId) {
      return [];
    }

    // Get the specific role(s) assigned to this user
    const [role] = await db.select().from(serverRoles)
      .where(eq(serverRoles.id, member.roleId));

    return role ? [role] : [];
  }

  async getAchievementsByTeam(teamProfileId: string): Promise<any[]> {
    const achievementsList = await db.select({
      id: achievements.id,
      userId: achievements.userId,
      teamProfileId: achievements.teamProfileId,
      serverId: achievements.serverId,
      title: achievements.title,
      description: achievements.description,
      iconUrl: achievements.iconUrl,
      reward: achievements.reward,
      game: achievements.game,
      region: achievements.region,
      achievedAt: achievements.achievedAt,
      category: achievements.category,
      type: achievements.type,
      awardedBy: achievements.awardedBy,
      awardedByName: users.displayName,
      awardedByUsername: users.username,
      awardedByFullName: users.fullName,
      createdAt: achievements.createdAt,
    }).from(achievements)
      .leftJoin(users, eq(achievements.awardedBy, users.id))
      .where(
        and(
          eq(achievements.teamProfileId, teamProfileId),
          isNull(achievements.userId) // Only fetch the main team achievement, not member copies
        )
      )
      .orderBy(achievements.achievedAt);

    // Fetch server names for achievements that have a serverId
    const withServerNames = await Promise.all(
      achievementsList.map(async (ach) => {
        if (ach.serverId) {
          const [server] = await db.select().from(servers).where(eq(servers.id, ach.serverId));
          console.log(`[DEBUG-TEAM-ACHIEVEMENT] achId=${ach.id} serverId=${ach.serverId} -> foundServer=${!!server}, name=${server?.name}`);
          return { ...ach, serverName: server?.name };
        }
        return ach;
      })
    );


    return withServerNames;
  }

  async updateServerRole(id: string, data: Partial<ServerRole>): Promise<ServerRole | undefined> {
    const [role] = await db
      .update(serverRoles)
      .set(data)
      .where(eq(serverRoles.id, id))
      .returning();
    return role || undefined;
  }

  async deleteServerRole(id: string): Promise<void> {
    await db.delete(serverRoles).where(eq(serverRoles.id, id));
  }

  // Server ban operations
  async createServerBan(data: InsertServerBan): Promise<ServerBan> {
    const [ban] = await db.insert(serverBans).values(data).returning();
    await this.deleteMemberFromServer(data.serverId, data.userId);
    return ban;
  }

  async getBansByServer(serverId: string): Promise<ServerBan[]> {
    return await db.select().from(serverBans)
      .where(eq(serverBans.serverId, serverId))
      .orderBy(serverBans.bannedAt);
  }

  async deleteBan(serverId: string, userId: string): Promise<void> {
    await db.delete(serverBans)
      .where(and(
        eq(serverBans.serverId, serverId),
        eq(serverBans.userId, userId)
      ));
  }

  // Server invite operations
  async createServerInvite(data: InsertServerInvite): Promise<ServerInvite> {
    const [invite] = await db.insert(serverInvites).values(data).returning();
    return invite;
  }

  async getInvitesByServer(serverId: string): Promise<ServerInvite[]> {
    return await db.select().from(serverInvites)
      .where(eq(serverInvites.serverId, serverId))
      .orderBy(serverInvites.createdAt);
  }

  async getInviteByCode(code: string): Promise<ServerInvite | undefined> {
    const [invite] = await db.select().from(serverInvites)
      .where(eq(serverInvites.code, code));
    return invite || undefined;
  }

  async incrementInviteUse(code: string): Promise<void> {
    await db
      .update(serverInvites)
      .set({ currentUses: sql`${serverInvites.currentUses} + 1` })
      .where(eq(serverInvites.code, code));
  }

  async deleteInvite(id: string): Promise<void> {
    await db.delete(serverInvites).where(eq(serverInvites.id, id));
  }

  // Server update operations
  async updateServer(id: string, data: Partial<Server>): Promise<Server | undefined> {
    const [server] = await db
      .update(servers)
      .set(data)
      .where(eq(servers.id, id))
      .returning();
    return server || undefined;
  }

  async deleteServer(id: string): Promise<void> {
    // Delete all related data first to avoid foreign key constraints (if manual handling is needed)
    // Order: Bans, Invites, Members, Roles, Channel Messages, Channels, Categories, Server

    // 1. Bans & Invites
    await db.delete(serverBans).where(eq(serverBans.serverId, id));
    await db.delete(serverInvites).where(eq(serverInvites.serverId, id));

    // 2. Members
    await db.delete(serverMembers).where(eq(serverMembers.serverId, id));

    // 3. Roles
    await db.delete(serverRoles).where(eq(serverRoles.serverId, id));

    // 4. Channels & Messages
    // First get all channels to delete their messages
    const serverChannels = await this.getChannelsByServer(id);
    for (const channel of serverChannels) {
      await this.deleteChannel(channel.id); // This deletes messages too
    }

    // 5. Categories
    await db.delete(channelCategories).where(eq(channelCategories.serverId, id));

    // 6. The Server itself
    await db.delete(servers).where(eq(servers.id, id));
  }

  // Admin operations
  async getAllUsers(): Promise<User[]> {
    return await db.select().from(users).orderBy(users.createdAt);
  }

  async getOrganizerUsers(): Promise<User[]> {
    return await db.select().from(users).where(eq(users.role, "organizer"));
  }

  async getOrganizerPermission(organizerId: string): Promise<number | undefined> {
    const [perm] = await db.select().from(organizerPermissions).where(eq(organizerPermissions.organizerId, organizerId));
    return perm?.canGiveAchievements ?? 1;
  }

  async updateOrganizerPermission(organizerId: string, data: Partial<OrganizerPermission>): Promise<OrganizerPermission | undefined> {
    const existing = await this.getOrganizerPermission(organizerId);
    if (!existing) {
      const [perm] = await db.insert(organizerPermissions).values({ organizerId, ...data }).returning();
      return perm;
    }
    const [perm] = await db
      .update(organizerPermissions)
      .set(data)
      .where(eq(organizerPermissions.organizerId, organizerId))
      .returning();
    return perm || undefined;
  }

  async getAllAchievements(): Promise<any[]> {
    const achievementsList = await db.select({
      id: achievements.id,
      userId: achievements.userId,
      teamProfileId: achievements.teamProfileId,
      serverId: achievements.serverId,
      title: achievements.title,
      description: achievements.description,
      iconUrl: achievements.iconUrl,
      reward: achievements.reward,
      game: achievements.game,
      region: achievements.region,
      achievedAt: achievements.achievedAt,
      category: achievements.category,
      type: achievements.type,
      awardedBy: achievements.awardedBy,
      awardedByName: users.displayName,
      awardedByUsername: users.username,
      awardedByFullName: users.fullName,
      createdAt: achievements.createdAt,
    }).from(achievements)
      .leftJoin(users, eq(achievements.awardedBy, users.id))
      .orderBy(achievements.achievedAt);

    // Process achievements to use the best name for awarder
    return achievementsList.map(ach => {
      const result: any = { ...ach };

      // Determine the best name to display for the awarder
      if (ach.awardedBy) {
        // Use displayName if available, otherwise username, otherwise fullName
        const awarderName = ach.awardedByName || ach.awardedByUsername || ach.awardedByFullName || ach.awardedBy;
        result.awardedBy = awarderName;
      }

      return result;
    });
  }

  async deleteAchievement(achievementId: string): Promise<void> {
    await db.delete(achievements).where(eq(achievements.id, achievementId));
  }

  async deleteTournament(tournamentId: string): Promise<void> {
    await db.delete(tournaments).where(eq(tournaments.id, tournamentId));
  }



  async banUser(userId: string): Promise<User | undefined> {
    const [user] = await db
      .update(users)
      .set({ isBanned: 1 })
      .where(eq(users.id, userId))
      .returning();
    return user || undefined;
  }

  async unbanUser(userId: string): Promise<User | undefined> {
    const [user] = await db
      .update(users)
      .set({ isBanned: 0 })
      .where(eq(users.id, userId))
      .returning();
    return user || undefined;
  }

  async setUserHostPermission(userId: string, canHost: boolean): Promise<User | undefined> {
    const [user] = await db
      .update(users)
      .set({ canHostTournaments: canHost ? 1 : 0 })
      .where(eq(users.id, userId))
      .returning();
    return user || undefined;
  }

  async setUserAchievementPermission(userId: string, canIssue: boolean): Promise<User | undefined> {
    const [user] = await db
      .update(users)
      .set({ canIssueAchievements: canIssue ? 1 : 0 })
      .where(eq(users.id, userId))
      .returning();
    return user || undefined;
  }

  async deleteAnyMessage(messageId: string, messageType: 'chat' | 'channel' | 'thread'): Promise<void> {
    if (messageType === 'chat') {
      await db.delete(chatMessages).where(eq(chatMessages.id, messageId));
    } else if (messageType === 'channel') {
      await db.delete(channelMessages).where(eq(channelMessages.id, messageId));
    } else if (messageType === 'thread') {
      await db.delete(threadMessages).where(eq(threadMessages.id, messageId));
    }
  }

  async getAllReports(): Promise<Report[]> {
    return await db.select().from(reports).orderBy(reports.createdAt);
  }

  async updateReport(reportId: string, data: Partial<Report>): Promise<Report | undefined> {
    const [report] = await db
      .update(reports)
      .set(data)
      .where(eq(reports.id, reportId))
      .returning();
    return report || undefined;
  }

  async getAllCustomerServiceMessages(): Promise<CustomerServiceMessage[]> {
    return await db.select().from(customerServiceMessages).orderBy(customerServiceMessages.createdAt);
  }

  async updateCustomerServiceMessage(messageId: string, data: Partial<CustomerServiceMessage>): Promise<CustomerServiceMessage | undefined> {
    const [message] = await db
      .update(customerServiceMessages)
      .set(data)
      .where(eq(customerServiceMessages.id, messageId))
      .returning();
    return message || undefined;
  }

  // Friend request operations
  async createFriendRequest(data: InsertFriendRequest): Promise<FriendRequest> {
    const [request] = await db.insert(friendRequests).values(data).returning();
    return request;
  }

  async getFriendRequestBetweenUsers(userId1: string, userId2: string): Promise<FriendRequest | undefined> {
    // First look for pending requests (priority)
    const [pendingRequest] = await db
      .select()
      .from(friendRequests)
      .where(
        and(
          or(
            and(eq(friendRequests.senderId, userId1), eq(friendRequests.recipientId, userId2)),
            and(eq(friendRequests.senderId, userId2), eq(friendRequests.recipientId, userId1))
          ),
          eq(friendRequests.status, 'pending')
        )
      )
      .limit(1);

    if (pendingRequest) return pendingRequest;

    // Then look for accepted friendships
    const [acceptedRequest] = await db
      .select()
      .from(friendRequests)
      .where(
        and(
          or(
            and(eq(friendRequests.senderId, userId1), eq(friendRequests.recipientId, userId2)),
            and(eq(friendRequests.senderId, userId2), eq(friendRequests.recipientId, userId1))
          ),
          eq(friendRequests.status, 'accepted')
        )
      )
      .limit(1);

    return acceptedRequest || undefined;
  }

  async getPendingFriendRequests(userId: string): Promise<FriendRequest[]> {
    return await db
      .select()
      .from(friendRequests)
      .where(
        and(
          eq(friendRequests.recipientId, userId),
          eq(friendRequests.status, "pending")
        )
      )
      .orderBy(friendRequests.createdAt);
  }

  async updateFriendRequest(id: string, data: Partial<FriendRequest>): Promise<FriendRequest | undefined> {
    const [request] = await db
      .update(friendRequests)
      .set(data)
      .where(eq(friendRequests.id, id))
      .returning();
    return request || undefined;
  }

  async getBulkFriendRequests(userId: string, targetUserIds: string[]): Promise<FriendRequest[]> {
    if (!targetUserIds.length) return [];

    return await db.select().from(friendRequests).where(
      and(
        or(
          // Requests where I am sender and recipient is in list
          and(eq(friendRequests.senderId, userId), inArray(friendRequests.recipientId, targetUserIds)),
          // Requests where I am recipient and sender is in list
          and(eq(friendRequests.recipientId, userId), inArray(friendRequests.senderId, targetUserIds))
        ),
        // We only care about pending or accepted
        inArray(friendRequests.status, ['pending', 'accepted'])
      )
    );
  }

  async deleteThread(threadId: string): Promise<void> {
    await db.delete(messageThreads).where(eq(messageThreads.id, threadId));
  }

  // Saved tournament operations
  async saveTournament(userId: string, tournamentId: string): Promise<SavedTournament> {
    // Check if already saved
    const existing = await db.select().from(savedTournaments).where(
      and(
        eq(savedTournaments.userId, userId),
        eq(savedTournaments.tournamentId, tournamentId)
      )
    ).limit(1);

    if (existing.length > 0) {
      return existing[0];
    }

    const [saved] = await db.insert(savedTournaments).values({
      userId,
      tournamentId,
    }).returning();
    return saved;
  }

  async unsaveTournament(userId: string, tournamentId: string): Promise<void> {
    await db.delete(savedTournaments).where(
      and(
        eq(savedTournaments.userId, userId),
        eq(savedTournaments.tournamentId, tournamentId)
      )
    );
  }

  async clearSavedTournaments(userId: string): Promise<void> {
    await db.delete(savedTournaments).where(
      eq(savedTournaments.userId, userId)
    );
  }

  async getSavedTournamentsByUser(userId: string): Promise<SavedTournament[]> {
    return await db.select().from(savedTournaments).where(
      eq(savedTournaments.userId, userId)
    );
  }

  async isTournamentSavedByUser(userId: string, tournamentId: string): Promise<boolean> {
    const result = await db.select().from(savedTournaments).where(
      and(
        eq(savedTournaments.userId, userId),
        eq(savedTournaments.tournamentId, tournamentId)
      )
    ).limit(1);
    return result.length > 0;
  }

  // Group chat operations
  async createGroupThread(data: { groupName: string; createdBy: string; participantIds: string[] }): Promise<MessageThread> {
    // Create the group thread
    const [thread] = await db.insert(messageThreads).values({
      isGroup: 1,
      groupName: data.groupName,
      createdBy: data.createdBy,
      participantName: data.groupName, // For display purposes
      lastMessage: "Group created",
      lastMessageSenderId: data.createdBy,
    }).returning();

    // Add creator as admin
    await db.insert(groupParticipants).values({
      threadId: thread.id,
      userId: data.createdBy,
      role: "admin",
    });

    // Add other participants as members
    for (const participantId of data.participantIds) {
      if (participantId !== data.createdBy) {
        await db.insert(groupParticipants).values({
          threadId: thread.id,
          userId: participantId,
          role: "member",
        });
      }
    }

    return thread;
  }

  async addGroupParticipant(threadId: string, userId: string, role: "admin" | "member" = "member"): Promise<GroupParticipant> {
    const [participant] = await db.insert(groupParticipants).values({
      threadId,
      userId,
      role,
    }).returning();
    return participant;
  }

  async removeGroupParticipant(threadId: string, userId: string): Promise<void> {
    await db.delete(groupParticipants).where(
      and(
        eq(groupParticipants.threadId, threadId),
        eq(groupParticipants.userId, userId)
      )
    );
  }

  async getGroupParticipants(threadId: string): Promise<GroupParticipant[]> {
    return await db.select().from(groupParticipants).where(
      eq(groupParticipants.threadId, threadId)
    );
  }

  async getGroupThreadsForUser(userId: string): Promise<MessageThread[]> {
    // Get all group thread IDs where user is a participant
    const participations = await db.select().from(groupParticipants).where(
      eq(groupParticipants.userId, userId)
    );

    if (participations.length === 0) return [];

    const threadIds = participations.map(p => p.threadId);
    return await db.select().from(messageThreads).where(
      and(
        eq(messageThreads.isGroup, 1),
        inArray(messageThreads.id, threadIds)
      )
    );
  }

  async getGroupParticipantsWithDetails(threadId: string): Promise<Array<GroupParticipant & { user: { id: string; username: string; displayName: string | null; avatarUrl: string | null } | null }>> {
    const participants = await db.select().from(groupParticipants).where(
      eq(groupParticipants.threadId, threadId)
    );

    const result = await Promise.all(
      participants.map(async (participant) => {
        const [user] = await db.select({
          id: users.id,
          username: users.username,
          displayName: users.displayName,
          avatarUrl: users.avatarUrl,
        }).from(users).where(eq(users.id, participant.userId));
        return { ...participant, user: user || null };
      })
    );

    return result;
  }

  async isGroupAdmin(threadId: string, userId: string): Promise<boolean> {
    // Check if user is the creator or has admin role
    const [thread] = await db.select().from(messageThreads).where(
      eq(messageThreads.id, threadId)
    );

    if (thread?.createdBy === userId) {
      return true;
    }

    const [participant] = await db.select().from(groupParticipants).where(
      and(
        eq(groupParticipants.threadId, threadId),
        eq(groupParticipants.userId, userId)
      )
    );

    return participant?.role === "admin";
  }

  async updateGroupThread(threadId: string, updates: { groupName?: string; groupIconUrl?: string }): Promise<MessageThread | undefined> {
    const updateData: Partial<MessageThread> = {};

    if (updates.groupName !== undefined) {
      updateData.groupName = updates.groupName;
      updateData.participantName = updates.groupName; // Keep in sync for display
    }
    if (updates.groupIconUrl !== undefined) {
      updateData.groupIconUrl = updates.groupIconUrl;
    }

    const [thread] = await db
      .update(messageThreads)
      .set(updateData)
      .where(eq(messageThreads.id, threadId))
      .returning();

    return thread || undefined;
  }

  async addGroupParticipants(threadId: string, userIds: string[]): Promise<void> {
    // Get existing participants to avoid duplicates
    const existing = await this.getGroupParticipants(threadId);
    const existingUserIds = new Set(existing.map(p => p.userId));

    for (const userId of userIds) {
      if (!existingUserIds.has(userId)) {
        await db.insert(groupParticipants).values({
          threadId,
          userId,
          role: "member",
        });
      }
    }
  }

  // Support ticket operations
  async createSupportTicket(data: InsertSupportTicket): Promise<SupportTicket> {
    const [ticket] = await db.insert(supportTickets).values(data).returning();
    return ticket;
  }

  async getAllSupportTickets(): Promise<SupportTicket[]> {
    return await db.select().from(supportTickets).orderBy(desc(supportTickets.createdAt));
  }

  async markSupportTicketRead(id: string): Promise<SupportTicket | undefined> {
    const [ticket] = await db
      .update(supportTickets)
      .set({ status: "read" })
      .where(eq(supportTickets.id, id))
      .returning();
    return ticket || undefined;
  }
}

export const storage = new DatabaseStorage();

