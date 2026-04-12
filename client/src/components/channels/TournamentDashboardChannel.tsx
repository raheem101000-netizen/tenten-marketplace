import { useQuery, useMutation } from "@tanstack/react-query";
import { Trophy, Plus, ArrowLeft, Calendar, Users as UsersIcon, Medal, Star, Award, Target, Shield, Zap, ChevronDown, ChevronRight, Check, Trash2, UserPlus, Pencil, Skull, RotateCcw, Bookmark, BookmarkCheck, Lock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel as FormLabelComponent,
  FormMessage,
} from "@/components/ui/form";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useAuth } from "@/contexts/AuthContext";
import mixpanel from "@/lib/mixpanel";
import TournamentCard from "@/components/TournamentCard";
import CreateTournamentDialog from "@/components/CreateTournamentDialog";
import BracketView from "@/components/BracketView";
import SubmitScoreDialog from "@/components/SubmitScoreDialog";
import StandingsTable from "@/components/StandingsTable";
import MatchCard from "@/components/MatchCard";
import RichMatchChat from "@/components/RichMatchChat";
import UserProfileModal from "@/components/UserProfileModal";
import PosterUploadField from "@/components/PosterUploadField";
import RegistrationFormBuilder from "@/modules/registration/RegistrationFormBuilder";
import type { Tournament, InsertTournament, Team, Match } from "@shared/schema";
import type { RegistrationFormConfig } from "@/modules/registration/types";
import { useState, useEffect } from "react";
import { useToast } from "@/hooks/use-toast";
import { queryClient, apiRequest } from "@/lib/queryClient";

// Predefined achievements with fixed icon-title pairs
const predefinedAchievements = [
  { id: "champion", icon: Trophy, color: "text-amber-500", title: "Champion", isEditable: false },
  { id: "runner-up", icon: Medal, color: "text-slate-300", title: "Runner Up", isEditable: false },
  { id: "third-place", icon: Medal, color: "text-amber-700", title: "Third Place", isEditable: false },
];

const awardAchievementSchema = z.object({
  playerId: z.string().min(1, "Please enter a player ID"),
  achievementId: z.string().min(1, "Please select an achievement"),
  customTitle: z.string().max(50).optional(),
  description: z.string().max(200).optional(),
  reward: z.string().min(1, "Reward is required").max(300),
  game: z.string().min(1, "Game is required").max(100),
  region: z.string().min(1, "Region is required").max(100),
});

interface TournamentDashboardChannelProps {
  serverId: string;
}

interface TournamentDashboardChannelProps {
  serverId: string;
  canManage?: boolean;
  onViewModeChange?: (isDetailView: boolean) => void;
}

export default function TournamentDashboardChannel({ serverId, canManage = false, onViewModeChange }: TournamentDashboardChannelProps) {
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [isAwardAchievementDialogOpen, setIsAwardAchievementDialogOpen] = useState(false);
  const [isCreateMatchDialogOpen, setIsCreateMatchDialogOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [isEndTournamentDialogOpen, setIsEndTournamentDialogOpen] = useState(false);
  const [isCloseSignUpDialogOpen, setIsCloseSignUpDialogOpen] = useState(false);
  const [selectedTournamentId, setSelectedTournamentId] = useState<string | null>(null);
  const [selectedMatchId, setSelectedMatchId] = useState<string | null>(null);
  const [selectedTeam1Id, setSelectedTeam1Id] = useState<string | null>(null);
  const [selectedTeam2Id, setSelectedTeam2Id] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState("overview");
  const [showMatchChat, setShowMatchChat] = useState(false);
  const [isBracketSubmitOpen, setIsBracketSubmitOpen] = useState(false);
  const [roundName, setRoundName] = useState("");
  const [isEliminateTeamDialogOpen, setIsEliminateTeamDialogOpen] = useState(false);
  const [isRestartBracketDialogOpen, setIsRestartBracketDialogOpen] = useState(false);
  const [isRestartLeagueDialogOpen, setIsRestartLeagueDialogOpen] = useState(false);
  const [selectedProfileId, setSelectedProfileId] = useState<string | null>(null);
  const [profileModalOpen, setProfileModalOpen] = useState(false);
  const [expandedRegistrationId, setExpandedRegistrationId] = useState<string | null>(null);
  const [expandedParticipantId, setExpandedParticipantId] = useState<string | null>(null);
  const [isEditingScheduledDate, setIsEditingScheduledDate] = useState(false);
  const [scheduledDateInput, setScheduledDateInput] = useState("");
  const [isEditingMatchNote, setIsEditingMatchNote] = useState(false);
  const [matchNoteInput, setMatchNoteInput] = useState("");
  const { toast } = useToast();
  const { user } = useAuth();

  // Notify parent of view mode changes
  useEffect(() => {
    onViewModeChange?.(!!selectedTournamentId);
  }, [selectedTournamentId, onViewModeChange]);

  // Need to wait for selectedTournament to be loaded to determine ownership accurately
  // For now, checks will be done inside the render with the selectedTournament data

  const achievementForm = useForm({
    resolver: zodResolver(awardAchievementSchema),
    defaultValues: {
      playerId: "",
      achievementId: "champion",
      customTitle: "",
      description: "",
      reward: "",
      game: "",
      region: "",
    },
  });

  const { data: allTournaments = [], isLoading } = useQuery<Tournament[]>({
    queryKey: ["/api/tournaments"],
  });

  // Fetch server data to check if user is server owner
  const { data: server } = useQuery<{ id: string; ownerId: string; name: string }>({
    queryKey: [`/api/servers/${serverId}`],
    enabled: !!serverId,
  });

  // Computed permission: user is server owner
  const isServerOwner = user?.id === server?.ownerId;

  // Self-contained permissions query — so this component does NOT solely rely on the
  // canManage prop from the parent. If the parent ever forgets to pass canManage,
  // or passes a stale value, this query acts as the authoritative fallback.
  const { data: selfPermissions } = useQuery<{ permissions: string[] }>({
    queryKey: [`/api/servers/${serverId}/members/${user?.id}/permissions`],
    enabled: !!serverId && !!user?.id,
    staleTime: 30000, // Cache for 30s to avoid hammering the endpoint
  });

  const createTournamentMutation = useMutation({
    mutationFn: async (data: InsertTournament & { teamNames: string[]; registrationConfig?: RegistrationFormConfig; serverId?: string }) => {
      const tournament = await apiRequest('POST', '/api/tournaments', data);

      // Auto-generate fixtures based on format
      if (tournament && data.teamNames.length > 0) {
        try {
          await apiRequest('POST', `/api/tournaments/${tournament.id}/generate-fixtures`, {
            format: data.format,
            teamNames: data.teamNames,
          });
          console.log('[MUTATION-CREATE] Fixtures auto-generated for tournament:', tournament.id);
        } catch (fixtureError) {
          console.warn('[MUTATION-CREATE] Failed to auto-generate fixtures:', fixtureError);
        }
      }

      return tournament;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/tournaments'] });
      toast({
        title: "Tournament created",
        description: "Your tournament has been created successfully with auto-generated fixtures.",
      });
      setIsCreateDialogOpen(false);
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const updateTournamentMutation = useMutation({
    mutationFn: async ({ tournamentId, data }: { tournamentId: string; data: Partial<Tournament> }) => {
      console.log('[UPDATE TOURNAMENT] Mutation called with data:', data);
      console.log('[UPDATE TOURNAMENT] Tournament ID:', tournamentId);
      if (!tournamentId) {
        throw new Error('Tournament ID is required');
      }
      const result = await apiRequest('PATCH', `/api/tournaments/${tournamentId}`, data);
      console.log('[UPDATE TOURNAMENT] API response:', result);
      return result;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/tournaments'] });
      toast({
        title: "Tournament updated",
        description: "Your tournament has been updated successfully.",
      });
      setIsEditDialogOpen(false);
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const setTournamentStatusMutation = useMutation({
    mutationFn: async ({ tournamentId, status }: { tournamentId: string; status: string }) => {
      return apiRequest('PATCH', `/api/tournaments/${tournamentId}`, { status });
    },
    onSuccess: (_result, variables) => {
      queryClient.invalidateQueries({ queryKey: ['/api/tournaments'] });
      queryClient.invalidateQueries({ queryKey: [`/api/servers/${serverId}/tournaments`] });
      toast({
        title: variables.status === 'completed' ? "Tournament ended" : "Tournament reopened",
        description: variables.status === 'completed'
          ? "The tournament has been marked as completed."
          : "The tournament has been reopened.",
      });
      setIsEndTournamentDialogOpen(false);
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const toggleRegistrationClosedMutation = useMutation({
    mutationFn: async ({ tournamentId, closed }: { tournamentId: string; closed: boolean }) => {
      return apiRequest('PATCH', `/api/tournaments/${tournamentId}`, { registrationClosed: closed });
    },
    onSuccess: (_result, variables) => {
      queryClient.invalidateQueries({ queryKey: ['/api/tournaments'] });
      queryClient.invalidateQueries({ queryKey: [`/api/servers/${serverId}/tournaments`] });
      toast({
        title: variables.closed ? "Sign-up closed" : "Sign-up opened",
        description: variables.closed
          ? "Registration is now closed. No new teams can register."
          : "Registration is now open again.",
      });
      setIsCloseSignUpDialogOpen(false);
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const { data: selectedTournamentTeams = [] } = useQuery<Team[]>({
    queryKey: [`/api/tournaments/${selectedTournamentId}/teams`],
    enabled: !!selectedTournamentId,
  });

  const { data: selectedTournamentMatches = [] } = useQuery<Match[]>({
    queryKey: [`/api/tournaments/${selectedTournamentId}/matches`],
    enabled: !!selectedTournamentId,
    refetchInterval: 10000, // Reduced from 2s to 10s to prevent performance issues
  });

  const { data: registrationConfig } = useQuery<RegistrationFormConfig>({
    queryKey: [`/api/tournaments/${selectedTournamentId}/registration/config`],
    enabled: !!selectedTournamentId,
  });

  const { data: registrations = [] } = useQuery<any[]>({
    queryKey: [`/api/tournaments/${selectedTournamentId}/registrations`],
    enabled: !!selectedTournamentId,
    refetchInterval: 5000,
  });

  // Check if current user has saved this tournament
  const { data: savedStatus } = useQuery<{ saved: boolean }>({
    queryKey: [`/api/tournaments/${selectedTournamentId}/saved`],
    enabled: !!selectedTournamentId && !!user,
  });

  const saveTournamentMutation = useMutation({
    mutationFn: async (tournamentId: string) => {
      return apiRequest('POST', `/api/tournaments/${tournamentId}/save`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/tournaments/${selectedTournamentId}/saved`] });
      queryClient.invalidateQueries({ queryKey: ['/api/users/me/saved-tournaments'] });
      toast({
        title: "Tournament saved",
        description: "This tournament has been added to your saved list.",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const unsaveTournamentMutation = useMutation({
    mutationFn: async (tournamentId: string) => {
      return apiRequest('DELETE', `/api/tournaments/${tournamentId}/save`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/tournaments/${selectedTournamentId}/saved`] });
      queryClient.invalidateQueries({ queryKey: ['/api/users/me/saved-tournaments'] });
      toast({
        title: "Tournament removed",
        description: "This tournament has been removed from your saved list.",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const updateRegistrationConfigMutation = useMutation({
    mutationFn: async (config: RegistrationFormConfig) => {
      console.log('[MUTATION] Starting save for tournament:', selectedTournamentId);
      console.log('[MUTATION] Config payload:', JSON.stringify(config, null, 2));
      try {
        const result = await apiRequest('PUT', `/api/tournaments/${selectedTournamentId}/registration/config`, config);
        console.log('[MUTATION] Backend response:', result);
        return result;
      } catch (err) {
        console.error('[MUTATION] API call failed:', err);
        throw err;
      }
    },
    onSuccess: () => {
      console.log('[MUTATION] Success - invalidating cache');
      queryClient.invalidateQueries({ queryKey: [`/api/tournaments/${selectedTournamentId}/registration/config`] });
      toast({
        title: "Registration saved",
        description: "Registration steps updated successfully.",
      });
    },
    onError: (error: Error) => {
      console.error('[MUTATION] Error callback:', error);
      toast({
        title: "Error saving registration",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const deleteTournamentMutation = useMutation({
    mutationFn: async () => {
      console.log('[DELETE] Attempting to delete tournament:', selectedTournamentId);
      console.log('[DELETE] User ID:', user?.id);
      const url = `/api/tournaments/${selectedTournamentId}?userId=${user?.id}`;
      console.log('[DELETE] URL:', url);
      return apiRequest('DELETE', url);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/tournaments'] });
      toast({
        title: "Tournament deleted",
        description: "The tournament has been permanently deleted.",
      });
      setIsDeleteDialogOpen(false);
      setSelectedTournamentId(null);
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const serverTournaments = allTournaments.filter(t => t.serverId === serverId);
  const upcomingTournaments = serverTournaments.filter(t => t.status === "upcoming");
  const inProgressTournaments = serverTournaments.filter(t => t.status === "in_progress");
  const completedTournaments = serverTournaments.filter(t => t.status === "completed");

  const selectedTournament = allTournaments.find(t => t.id === selectedTournamentId);
  const selectedMatch = selectedTournamentMatches.find(m => m.id === selectedMatchId);

  const submitScoreMutation = useMutation({
    mutationFn: async ({ matchId, winnerId, team1Score, team2Score }: { matchId: string; winnerId: string; team1Score: number; team2Score: number }) => {
      return apiRequest('POST', `/api/matches/${matchId}/score`, {
        winnerId,
        team1Score,
        team2Score
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/tournaments/${selectedTournamentId}/matches`] });
      queryClient.invalidateQueries({ queryKey: [`/api/tournaments/${selectedTournamentId}/teams`] });
      toast({
        title: "Score submitted",
        description: "Match result has been recorded.",
      });
      setSelectedMatchId(null);
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const createCustomMatchMutation = useMutation({
    mutationFn: async ({ team1Id, team2Id }: { team1Id: string; team2Id: string }) => {
      return apiRequest('POST', `/api/tournaments/${selectedTournamentId}/matches/custom`, {
        team1Id,
        team2Id,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/tournaments/${selectedTournamentId}/matches`] });
      queryClient.invalidateQueries({ queryKey: [`/api/tournaments/${selectedTournamentId}/teams`] });
      toast({
        title: "Match created",
        description: "New match has been created successfully.",
      });
      setSelectedTeam1Id(null);
      setSelectedTeam2Id(null);
      setIsCreateMatchDialogOpen(false);
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const selectWinnerMutation = useMutation({
    mutationFn: async ({ matchId, winnerId }: { matchId: string; winnerId: string }) => {
      return apiRequest('POST', `/api/matches/${matchId}/winner`, {
        winnerId,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/tournaments/${selectedTournamentId}/matches`] });
      queryClient.invalidateQueries({ queryKey: [`/api/tournaments/${selectedTournamentId}/teams`] });
      toast({
        title: "Winner recorded",
        description: "Match result has been saved. Use the Create Match tab to manually eliminate teams.",
      });
      setSelectedMatchId(null);
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const reverseWinnerMutation = useMutation({
    mutationFn: async (matchId: string) => {
      return apiRequest('DELETE', `/api/matches/${matchId}/winner`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/tournaments/${selectedTournamentId}/matches`] });
      queryClient.invalidateQueries({ queryKey: [`/api/tournaments/${selectedTournamentId}/teams`] });
      toast({
        title: "Win reversed",
        description: "The match result has been cleared and team stats have been updated.",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const awardAchievementMutation = useMutation({
    mutationFn: async (data: z.infer<typeof awardAchievementSchema>) => {
      // Look up achievement details...
      const achievement = predefinedAchievements.find(a => a.id === data.achievementId);
      if (!achievement) throw new Error("Invalid achievement");
      const finalTitle = achievement.isEditable && data.customTitle ? data.customTitle : achievement.title;

      return apiRequest("POST", "/api/achievements", {
        userId: data.playerId,
        serverId: serverId,
        title: finalTitle,
        description: data.description || "",
        reward: data.reward || "",
        game: data.game || "",
        region: data.region || "",
        type: "solo",
        iconUrl: achievement.id,
        category: "tournament",
        awardedBy: user?.id,
      });
    },
    onSuccess: (_result, variables) => {
      toast({ title: "Achievement Awarded!", description: "The achievement has been awarded successfully." });
      achievementForm.reset();
      setIsAwardAchievementDialogOpen(false);
      queryClient.invalidateQueries({ queryKey: [`/api/users/${variables.playerId}/achievements`] });
    },
    onError: (error: any) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const generateFixturesMutation = useMutation({
    mutationFn: async () => {
      return apiRequest('POST', `/api/tournaments/${selectedTournamentId}/generate-fixtures`, {
        roundName: roundName.trim() || undefined
      });
    },
    onSuccess: (result: any) => {
      queryClient.invalidateQueries({ queryKey: [`/api/tournaments/${selectedTournamentId}/matches`] });
      if (result?.matchCount === 0) {
        if (result?.hasPendingMatches) {
          toast({ title: "Cannot Generate Matches", description: "Cannot generate new matches — there are still unresolved matches from the current round. Please resolve all pending matches before generating the next round.", variant: "destructive" });
        } else {
          toast({ title: "All Matches Completed", description: "Every player pair has played their maximum of 2 matches." });
        }
      } else {
        toast({ title: "Matches Generated", description: "Tournament matches have been created successfully!" });
      }
      setRoundName("");
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    }
  });

  const removeRegistrationMutation = useMutation({
    mutationFn: async (registrationId: string) => {
      return apiRequest('PATCH', `/api/registrations/${registrationId}/remove`, {});
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/tournaments/${selectedTournamentId}/registrations`] });
      queryClient.invalidateQueries({ queryKey: [`/api/tournaments/${selectedTournamentId}/teams`] });
      toast({ title: "Registration Removed" });
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    }
  });

  const restoreRegistrationMutation = useMutation({
    mutationFn: async (registrationId: string) => {
      return apiRequest('PATCH', `/api/registrations/${registrationId}/restore`, {});
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/tournaments/${selectedTournamentId}/registrations`] });
      queryClient.invalidateQueries({ queryKey: [`/api/tournaments/${selectedTournamentId}/teams`] });
      toast({ title: "Registration Restored" });
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    }
  });

  const eliminateTeamMutation = useMutation({
    mutationFn: async (teamId: string) => {
      return apiRequest('PATCH', `/api/teams/${teamId}/eliminate`, {});
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/tournaments/${selectedTournamentId}/teams`] });
      toast({ title: "Team Eliminated", description: "Team has been permanently removed from future rounds." });
      setIsEliminateTeamDialogOpen(false);
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    }
  });

  const restartBracketMutation = useMutation({
    mutationFn: async () => {
      return apiRequest('POST', `/api/tournaments/${selectedTournamentId}/restart-bracket`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/tournaments/${selectedTournamentId}/matches`] });
      setIsRestartBracketDialogOpen(false);
      toast({
        title: "Bracket Restarted",
        description: "The bracket has been reset and regenerated from scratch.",
      });
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const restartLeagueMutation = useMutation({
    mutationFn: async () => {
      return apiRequest('POST', `/api/tournaments/${selectedTournamentId}/restart-league`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/tournaments/${selectedTournamentId}/matches`] });
      queryClient.invalidateQueries({ queryKey: [`/api/tournaments/${selectedTournamentId}/teams`] });
      setIsRestartLeagueDialogOpen(false);
      setActiveTab("standings");
      toast({
        title: "League Restarted",
        description: "All standings, points, and match history have been reset to zero.",
      });
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const handleViewTournament = (id: string) => {
    setSelectedTournamentId(id);
    setActiveTab("overview");
  };

  // Check if the current user is a participant in any match of this tournament
  const isMatchParticipant = (() => {
    if (!user?.id || !selectedTournamentMatches.length || !selectedTournamentTeams.length) return false;
    // Get all team IDs involved in matches
    const matchTeamIds = new Set<string>();
    for (const match of selectedTournamentMatches) {
      if (match.team1Id) matchTeamIds.add(match.team1Id);
      if (match.team2Id) matchTeamIds.add(match.team2Id);
    }
    // Check if current user is a member of any of those teams
    return selectedTournamentTeams.some((team: any) =>
      matchTeamIds.has(team.id) &&
      team.members?.some((m: any) => m.userId === user.id)
    );
  })();

  // ─── PERMANENT PERMISSION LOGIC — DO NOT SIMPLIFY ──────────────────────────
  // This determines who has full tournament management access (organizer view).
  //
  // canManage: passed from the parent (server owner OR has manage_tournaments
  //   permission). This is the PRIMARY signal — covers Owner AND Tournament Manager.
  //
  // selfPermissions: self-contained fallback from the component's own query.
  //   Guards against the parent accidentally passing canManage=false or being slow
  //   to load. If the user has manage_tournaments, they ARE an organizer.
  //
  // isServerOwner: server owner ALWAYS has organizer-level access. This is a
  //   hard safety net — never remove this condition.
  //
  // organizerId: the user who originally created this specific tournament
  //   automatically has organizer access to it, even without a server role.
  //
  // NOTE: Do NOT add checks like user?.role === 'admin' for the global role field —
  //   that field is for global admins and is unrelated to server-specific roles.
  //   All server-role checks must go through canManage or selfPermissions.
  // ─────────────────────────────────────────────────────────────────────────────
  const hasTournamentManagerPermission =
    (selfPermissions?.permissions ?? []).includes("manage_tournaments");

  const isOrganizer =
    canManage ||                                    // parent-passed: Owner or Tournament Manager
    hasTournamentManagerPermission ||               // self-checked: Tournament Manager (fallback)
    isServerOwner ||                                // server owner: always has access
    String(user?.id) === String(selectedTournament?.organizerId);   // tournament creator: always has access

  // ─── MATCH CHAT ACCESS ───────────────────────────────────────────────────────
  // canAccessMatchChat is used ONLY to control what matches are visible inside
  // the Match Chat tab (via visibleMatchChatList). It does NOT gate the tab itself.
  //
  // IMPORTANT: The Match Chat tab must ALWAYS be visible to all server members.
  // Participants need to enter their own match chats. The visibleMatchChatList
  // already filters which matches each user sees. DO NOT put canAccessMatchChat
  // as a condition on the <TabsTrigger> — that broke participant access repeatedly.
  // ─────────────────────────────────────────────────────────────────────────────
  const canAccessMatchChat = isOrganizer || isMatchParticipant;

  // Whether the current user is already registered (any non-removed status)
  const isAlreadyRegistered = registrations.some(
    (r: any) => r.userId === user?.id && r.status !== 'removed'
  );

  // Show "Registration is closed" in place of non-overview tab content when:
  // - The organiser has closed sign-ups, AND
  // - The viewer is neither an organiser/admin nor an already-registered participant
  const showRegistrationClosed =
    !!(selectedTournament?.registrationClosed) && !isOrganizer && !isAlreadyRegistered;

  // Reusable closed message — centered inside the tab area
  const RegistrationClosedMessage = () => (
    <div className="flex flex-col items-center justify-center py-20 text-center">
      <Lock className="h-10 w-10 text-muted-foreground mb-4 opacity-40" />
      <p className="text-base font-semibold">Registration is closed</p>
      <p className="text-sm text-muted-foreground mt-1">
        Sign-ups for this tournament are no longer open.
      </p>
    </div>
  );

  // For league/round_robin: participants see only their oldest unresolved match.
  // Organizers always see all matches. Applies only when selectedTournament is loaded.
  const visibleMatchChatList = (() => {
    if (!selectedTournament) return [];

    // For knockout tournaments: never show bracket slots where one or both players
    // are not yet confirmed. League/round-robin matches always have both players set
    // at creation time, so no filtering is needed for those formats.
    console.log('[visibleMatchChatList] selectedTournamentMatches:', selectedTournamentMatches.map((m: any) => ({
      id: m.id, round: m.round, side: m.side, team1Id: m.team1Id, team2Id: m.team2Id,
    })));
    const withConfirmedPlayers = selectedTournament.format === 'single_elimination'
      ? selectedTournamentMatches.filter((m: any) => m.team1Id && m.team2Id)
      : selectedTournamentMatches;

    if (isOrganizer) return [...withConfirmedPlayers].sort((a: any, b: any) => (a.round ?? 0) - (b.round ?? 0));

    // Step 1: find the user's team ID.
    // Primary: match via registrations (direct userId — most reliable).
    let userTeamId: string | undefined;

    const userApprovedReg = registrations.find(
      (r: any) => r.userId === user?.id && r.status === 'approved'
    );
    if (userApprovedReg) {
      // Find the team in this tournament whose name matches the registration
      const regTeam = selectedTournamentTeams.find(
        (t: any) => t.name === userApprovedReg.teamName
      );
      userTeamId = regTeam?.id;
    }

    // Fallback: check team.members (populated by the enriched teams endpoint)
    if (!userTeamId) {
      const memberTeam = selectedTournamentTeams.find((t: any) =>
        t.members?.some((m: any) => m.userId === user?.id)
      );
      userTeamId = memberTeam?.id;
    }

    if (!userTeamId) return [];

    const fmt = selectedTournament.format;
    const isLeague = fmt === 'league' || fmt === 'round_robin';

    // Step 2: get all matches for this user's team, sorted oldest-first by round.
    // Use withConfirmedPlayers to exclude any placeholder bracket slots.
    const myMatches = withConfirmedPlayers
      .filter((m: any) => m.team1Id === userTeamId || m.team2Id === userTeamId)
      .sort((a: any, b: any) => (a.round ?? 0) - (b.round ?? 0));

    if (!isLeague) {
      // Single elimination: show all confirmed matches involving the user's team.
      return myMatches;
    }

    // Step 3 (league/round_robin only): surface only the oldest unresolved match.
    const activeMatch = myMatches.find(
      m => !m.winnerId && (m as any).matchStatus !== 'RESOLVED'
    );

    return activeMatch ? [activeMatch] : [];
  })();

  const handleBackToList = () => {
    setSelectedTournamentId(null);
    setActiveTab("overview");
  };

  const handleMatchClick = (matchId: string) => {
    setSelectedMatchId(matchId);
    setShowMatchChat(true);
  };

  const handleSubmitScore = (winnerId: string, team1Score: number, team2Score: number) => {
    if (selectedMatchId) {
      submitScoreMutation.mutate({ matchId: selectedMatchId, winnerId, team1Score, team2Score });
    }
  };

  const getTeamById = (id: string | null) => {
    return selectedTournamentTeams.find(t => t.id === id);
  };

  // Get username from team ID by looking up the registration
  const getUsernameByTeamId = (teamId: string | null): string | null => {
    if (!teamId) return null;
    const team = selectedTournamentTeams.find(t => t.id === teamId) as any;
    if (!team) return null;
    // Use team members data if available (more accurate than team name matching)
    if (team.members && team.members.length > 0) {
      return team.members[0].username || null;
    }
    // Fallback to registration lookup by user ID in team members
    const reg = registrations.find(r => {
      const memberTeam = selectedTournamentTeams.find((t: any) =>
        t.members && t.members.some((m: any) => m.userId === r.userId)
      );
      return memberTeam?.id === teamId && r.status === 'approved';
    });
    return reg?.userUsername || null;
  };

  // Get user info (username and avatar) from team ID using team members
  const getUserInfoByTeamId = (teamId: string | null): { username: string | null; avatar: string | null } => {
    if (!teamId) return { username: null, avatar: null };
    const team = selectedTournamentTeams.find(t => t.id === teamId) as any;
    if (!team) return { username: null, avatar: null };
    // Use team members data if available (more accurate than team name matching)
    if (team.members && team.members.length > 0) {
      const member = team.members[0];
      return { username: member.username || null, avatar: member.avatarUrl || null };
    }
    // Fallback to registration lookup by user ID in team members
    const reg = registrations.find(r => {
      const memberTeam = selectedTournamentTeams.find((t: any) =>
        t.members && t.members.some((m: any) => m.userId === r.userId)
      );
      return memberTeam?.id === teamId && r.status === 'approved';
    });
    return { username: reg?.userUsername || null, avatar: reg?.userAvatar || null };
  };

  const getTeamDisplayInfo = (teamId: string | null | undefined): { name: string; username: string | null; logoUrl: string | null; initials: string } => {
    if (!teamId) return { name: 'TBD', username: null, logoUrl: null, initials: '?' };
    const team = selectedTournamentTeams.find(t => t.id === teamId) as any;
    if (!team) return { name: 'TBD', username: null, logoUrl: null, initials: '?' };
    const username = team.members?.[0]?.username || null;
    const initials = team.name.split(' ').map((w: string) => w[0]).join('').toUpperCase().slice(0, 2) || '?';
    return { name: team.name, username, logoUrl: team.teamLogoUrl || null, initials };
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <p className="text-sm text-muted-foreground">Loading tournaments...</p>
      </div>
    );
  }

  // Show tournament detail view
  if (selectedTournamentId && selectedTournament) {
    return (
      <div className="space-y-6 h-full overflow-y-auto pb-8">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Button variant="ghost" size="icon" onClick={handleBackToList} data-testid="button-back-to-list">
              <ArrowLeft className="h-4 w-4" />
            </Button>
            <div>
              <h2 className="text-xl font-bold">{selectedTournament.name}</h2>
              <div className="flex items-center gap-2 mt-1">
                <Badge variant={selectedTournament.status === "upcoming" ? "secondary" : "default"}>
                  {selectedTournament.status.replace('_', ' ')}
                </Badge>
                <span className="text-sm text-muted-foreground">{selectedTournament.game}</span>
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {/* Organizer controls */}
            {isOrganizer && (
              <>
                {selectedTournament.status === 'completed' ? (
                  <Button variant="outline" onClick={() => setTournamentStatusMutation.mutate({ tournamentId: selectedTournamentId!, status: 'upcoming' })} disabled={setTournamentStatusMutation.isPending} data-testid="button-reopen-tournament">
                    Reopen Tournament
                  </Button>
                ) : (
                  <Button variant="outline" onClick={() => setIsEndTournamentDialogOpen(true)} data-testid="button-end-tournament">
                    End
                  </Button>
                )}
                <Button variant="outline" onClick={() => setIsAwardAchievementDialogOpen(true)} data-testid="button-award-achievement-detail">
                  <Trophy className="h-4 w-4 mr-2" />
                  Award
                </Button>
                <Button
                  variant="outline"
                  onClick={() => {
                    if (selectedTournament.registrationClosed) {
                      toggleRegistrationClosedMutation.mutate({ tournamentId: selectedTournamentId!, closed: false });
                    } else {
                      setIsCloseSignUpDialogOpen(true);
                    }
                  }}
                  disabled={toggleRegistrationClosedMutation.isPending}
                  data-testid="button-toggle-registration"
                >
                  {selectedTournament.registrationClosed ? "Open Sign Up" : "Close Sign Up"}
                </Button>
                <Button variant="outline" onClick={() => setIsEditDialogOpen(true)} data-testid="button-edit-tournament">
                  Edit
                </Button>
                <Button variant="destructive" size="icon" onClick={() => {
                  console.log('[DELETE] Trash button clicked, opening dialog');
                  setIsDeleteDialogOpen(true);
                }} data-testid="button-delete-tournament">
                  <Trash2 className="h-4 w-4" />
                </Button>
              </>
            )}
          </div>
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="w-full h-auto inline-flex flex-row flex-nowrap overflow-x-auto bg-transparent px-4 py-2 gap-2 hide-scrollbar">
            <TabsTrigger value="overview" className="whitespace-nowrap rounded-md border border-border px-3 py-2">Overview</TabsTrigger>
            {selectedTournament.format !== 'league' && selectedTournament.format !== 'round_robin' && (
              <TabsTrigger value="bracket" className="whitespace-nowrap rounded-md border border-border px-3 py-2">Bracket</TabsTrigger>
            )}
            {selectedTournament.format !== 'single_elimination' && (
              <TabsTrigger value="standings" className="whitespace-nowrap rounded-md border border-border px-3 py-2">Standings</TabsTrigger>
            )}
            {/* Match Chat is ALWAYS visible to all server members.
                Participants need to see this tab to access their own match.
                visibleMatchChatList (below) controls what matches each user sees.
                NEVER re-add a canAccessMatchChat gate here — it broke repeatedly. */}
            <TabsTrigger value="match-chat" className="whitespace-nowrap rounded-md border border-border px-3 py-2">Match Chat</TabsTrigger>
            <TabsTrigger value="participants" className="whitespace-nowrap rounded-md border border-border px-3 py-2">Create Match</TabsTrigger>
            {(isOrganizer || canManage) && (
              <TabsTrigger value="registrations" className="whitespace-nowrap rounded-md border border-border px-3 py-2">Registrations</TabsTrigger>
            )}
            <TabsTrigger value="teams" className="whitespace-nowrap rounded-md border border-border px-3 py-2">Teams</TabsTrigger>
          </TabsList>


          <TabsContent value="overview" className="space-y-4 overflow-y-auto max-h-[60vh]">
            {/* Compact Grid Container with margins */}
            <div className="grid grid-cols-2 gap-3 px-4 sm:px-6 py-3"> {/* Increased padding from p-1 to p-3 */}
              <Card className="col-span-1 p-3 flex flex-col justify-between h-24 bg-card/50 border-white/5"> {/* Slightly increased height for readability */}
                <div className="flex items-center justify-between text-zinc-400">
                  <span className="text-xs font-bold uppercase tracking-wider">Format</span>
                  <Trophy className="h-4 w-4 opacity-50" />
                </div>
                <div className="text-base font-bold capitalize mt-1 leading-tight text-foreground">
                  {selectedTournament.format.replace('_', ' ')}
                </div>
              </Card>

              <Card className="col-span-1 p-3 flex flex-col justify-between h-24 bg-card/50 border-white/5">
                <div className="flex items-center justify-between text-zinc-400">
                  <span className="text-xs font-bold uppercase tracking-wider">Teams</span>
                  <UsersIcon className="h-4 w-4 opacity-50" />
                </div>
                <div className="text-3xl font-bold mt-1 tracking-tight text-foreground"> {/* Larger number for emphasis */}
                  {selectedTournament.totalTeams === -1 ? "∞" : selectedTournament.totalTeams}
                </div>
              </Card>

              <Card className="col-span-2 p-4 flex flex-row items-center justify-between h-20 bg-card/50 border-white/5"> {/* Compact Horizontal Card */}
                <div className="flex flex-col gap-1">
                  <span className="text-xs font-bold uppercase tracking-wider text-blue-400">Prize Pool</span>
                  <div className="text-2xl font-black text-blue-500">{selectedTournament.prizeReward || 'TBD'}</div>
                </div>
                <Trophy className="h-8 w-8 text-blue-500/20" />
              </Card>

              {selectedTournament.platform && (
                <Card className="col-span-1 p-3 h-20 flex flex-col justify-center bg-card/50 border-white/5">
                  <span className="text-xs text-zinc-400 font-bold uppercase mb-1">Platform</span>
                  <div className="text-base font-semibold truncate text-foreground">{selectedTournament.platform}</div>
                </Card>
              )}

              {selectedTournament.region && (
                <Card className="col-span-1 p-3 h-20 flex flex-col justify-center bg-card/50 border-white/5">
                  <span className="text-xs text-zinc-400 font-bold uppercase mb-1">Region</span>
                  <div className="text-base font-semibold truncate text-foreground">{selectedTournament.region}</div>
                </Card>
              )}
            </div>

            {selectedTournament.startDate && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-sm font-medium flex items-center gap-2">
                    <Calendar className="h-4 w-4" />
                    Start Date
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm">
                    {new Date(selectedTournament.startDate).toLocaleDateString('en-US', {
                      weekday: 'long',
                      year: 'numeric',
                      month: 'long',
                      day: 'numeric'
                    })}
                  </p>
                </CardContent>
              </Card>
            )}
          </TabsContent>

          {selectedTournament.format !== 'league' && selectedTournament.format !== 'round_robin' && (
          <TabsContent value="bracket" className="w-full px-4 sm:px-6 py-4">
            {showRegistrationClosed ? <RegistrationClosedMessage /> : (<>
            {selectedTournamentMatches.length > 0 ? (
              <div>
                {isOrganizer && (
                  <div className="flex justify-end mb-3">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setIsRestartBracketDialogOpen(true)}
                    >
                      Restart Bracket
                    </Button>
                  </div>
                )}
                <BracketView
                  matches={selectedTournamentMatches}
                  teams={selectedTournamentTeams}
                  format={selectedTournament.format}
                  onMatchClick={(matchId) => {
                    const m = selectedTournamentMatches.find(mx => mx.id === matchId);
                    if (!m?.team1Id || !m?.team2Id) return;
                    setSelectedMatchId(matchId);
                    setIsBracketSubmitOpen(true);
                  }}
                />
              </div>
            ) : (
              <Card className="p-8">
                <div className="text-center space-y-4">
                  <p className="text-muted-foreground">
                    No matches scheduled yet
                  </p>
                  {/* Knockout: one-time bracket initialisation */}
                  {selectedTournament.format === 'single_elimination' && selectedTournamentTeams.length >= 2 && isOrganizer && (() => {
                    const teamCount = selectedTournamentTeams.length;
                    return (
                      <div className="space-y-2">
                        <p className="text-xs text-muted-foreground">
                          You have {teamCount} participants.
                        </p>
                        <Button
                          onClick={() => {
                            apiRequest('POST', `/api/tournaments/${selectedTournamentId}/generate-fixtures`)
                              .then(() => {
                                queryClient.invalidateQueries({ queryKey: [`/api/tournaments/${selectedTournamentId}/matches`] });
                                toast({
                                  title: "Bracket Initialized",
                                  description: "The knockout bracket has been created. Match chats will open automatically as each round is confirmed.",
                                });
                              })
                              .catch((error) => {
                                toast({
                                  title: "Error",
                                  description: error.message || "Failed to initialize bracket",
                                  variant: "destructive",
                                });
                              });
                          }}

                          data-testid="button-initialize-bracket"
                        >
                          <Trophy className="h-4 w-4 mr-2" />
                          Initialize Bracket
                        </Button>
                      </div>
                    );
                  })()}
                  {/* Non-knockout: standard match generation */}
                  {selectedTournament.format !== 'single_elimination' && selectedTournamentTeams.length >= 2 && isOrganizer && (
                    <Button
                      onClick={() => {
                        apiRequest('POST', `/api/tournaments/${selectedTournamentId}/generate-fixtures`)
                          .then(() => {
                            queryClient.invalidateQueries({ queryKey: [`/api/tournaments/${selectedTournamentId}/matches`] });
                            toast({
                              title: "Matches Generated",
                              description: "Tournament matches have been created successfully!",
                            });
                          })
                          .catch((error) => {
                            toast({
                              title: "Error",
                              description: error.message || "Failed to generate matches",
                              variant: "destructive",
                            });
                          });
                      }}
                      data-testid="button-generate-matches"
                    >
                      <Trophy className="h-4 w-4 mr-2" />
                      Generate Matches
                    </Button>
                  )}
                  {selectedTournamentTeams.length < 2 && (
                    <p className="text-sm text-muted-foreground">
                      Need at least 2 teams to generate matches
                    </p>
                  )}
                </div>
              </Card>
            )}
            </>)}
          </TabsContent>
          )}


          {/* Match Chat tab content — visible to ALL users.
              isOrganizer: sees all matches with full management controls.
              isMatchParticipant: sees only their own match(es) via visibleMatchChatList.
              Others: see an empty state message. */}
          <TabsContent value="match-chat" className="space-y-4 w-full px-4 sm:px-6 pb-4">
            {showRegistrationClosed ? <RegistrationClosedMessage /> : (<>
            {/* Generate Matches and Create Manual Match for round robin/league */}
            {selectedTournament.format !== 'single_elimination' && (
              <div className="flex items-center gap-2 flex-wrap pb-1">
                <Button
                  size="sm"
                  onClick={() => generateFixturesMutation.mutate()}
                  disabled={generateFixturesMutation.isPending}
                  data-testid="button-generate-matches"
                >
                  <Trophy className="h-4 w-4 mr-2" />
                  {generateFixturesMutation.isPending ? "Generating..." : "Generate Matches"}
                </Button>
                {isOrganizer && (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setIsCreateMatchDialogOpen(true)}
                    data-testid="button-create-custom-match"
                  >
                    <Plus className="h-4 w-4 mr-2" />
                    Create Manual Match
                  </Button>
                )}
              </div>
            )}
            {/* Single elimination: Initialize Bracket only when no non-manual matches exist */}
            {isOrganizer && selectedTournament.format === 'single_elimination' && (
              <div className="flex items-center gap-2 flex-wrap pb-1">
                {selectedTournamentMatches.filter((m: any) => m.matchType !== 'manual').length === 0 && (
                  <Button
                    size="sm"
                    onClick={() => generateFixturesMutation.mutate()}
                    disabled={generateFixturesMutation.isPending}
                    data-testid="button-initialize-bracket"
                  >
                    <Trophy className="h-4 w-4 mr-2" />
                    {generateFixturesMutation.isPending ? "Initializing..." : "Initialize Bracket"}
                  </Button>
                )}
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setIsCreateMatchDialogOpen(true)}
                  data-testid="button-create-custom-match"
                >
                  <Plus className="h-4 w-4 mr-2" />
                  Create Manual Match
                </Button>
              </div>
            )}
            {showMatchChat && selectedMatch ? (
                // Full match chat view with back button
                <div className="space-y-3 min-h-[600px] flex flex-col">
                  <div className="flex items-center gap-3 border-b pb-3 sticky top-0 bg-background z-20">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setShowMatchChat(false)}
                      data-testid="button-back-to-fixtures"
                      className="flex items-center gap-2"
                    >
                      <ArrowLeft className="h-4 w-4" />
                      <span>Back to Fixtures</span>
                    </Button>
                    {(() => {
                      const t1 = getTeamDisplayInfo(selectedMatch.team1Id);
                      const t2 = getTeamDisplayInfo(selectedMatch.team2Id);
                      const winner = getTeamDisplayInfo(selectedMatch.winnerId);
                      return (
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <div className="flex items-center gap-1.5">
                              <Avatar className="h-6 w-6 flex-shrink-0">
                                {t1.logoUrl && <AvatarImage src={t1.logoUrl} alt={t1.name} />}
                                <AvatarFallback className="text-[9px] bg-primary/10 text-primary">{t1.initials}</AvatarFallback>
                              </Avatar>
                              <div>
                                <div className="font-semibold text-sm leading-tight">{t1.name}</div>
                                {t1.username && <div className="text-xs text-muted-foreground leading-tight">@{t1.username}</div>}
                              </div>
                            </div>
                            <span className="text-muted-foreground text-xs">vs</span>
                            <div className="flex items-center gap-1.5">
                              <Avatar className="h-6 w-6 flex-shrink-0">
                                {t2.logoUrl && <AvatarImage src={t2.logoUrl} alt={t2.name} />}
                                <AvatarFallback className="text-[9px] bg-primary/10 text-primary">{t2.initials}</AvatarFallback>
                              </Avatar>
                              <div>
                                <div className="font-semibold text-sm leading-tight">{t2.name}</div>
                                {t2.username && <div className="text-xs text-muted-foreground leading-tight">@{t2.username}</div>}
                              </div>
                            </div>
                          </div>
                          <p className="text-xs text-muted-foreground mt-0.5">
                            {selectedMatch.roundName || `Round ${selectedMatch.round}`} • Status: {selectedMatch.status}
                            {selectedMatch.winnerId && (
                              <span className="inline-flex items-center gap-1 ml-1">
                                • Winner: <span className="text-primary font-medium">{winner.name}</span>
                              </span>
                            )}
                          </p>
                        </div>
                      );
                    })()}

                    {/* Compact schedule field — top-right corner */}
                    <div className="flex flex-col items-end gap-0.5 flex-shrink-0">
                      <span className="text-[10px] text-muted-foreground font-medium uppercase tracking-wide">Match Date</span>
                      <input
                        key={selectedMatch.id}
                        className={`text-xs border rounded px-2 py-1 bg-background text-foreground w-36 text-right ${!isOrganizer ? "cursor-default select-text pointer-events-none border-transparent bg-transparent" : ""}`}
                        defaultValue={(selectedMatch as any).matchNote ?? ""}
                        placeholder="e.g. 15th Feb, 20:00"
                        readOnly={!isOrganizer}
                        onBlur={(e) => {
                          if (!isOrganizer) return;
                          const val = e.target.value.trim() || null;
                          apiRequest('PATCH', `/api/matches/${selectedMatch.id}`, { matchNote: val })
                            .then(() => queryClient.invalidateQueries({ queryKey: [`/api/tournaments/${selectedTournamentId}/matches`] }))
                            .catch((err: any) => toast({ title: "Error", description: err.message, variant: "destructive" }));
                        }}
                        onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur(); }}
                      />
                    </div>

                    {/* Elimination Button */}
                    {isOrganizer && (
                      <Button
                        variant="outline"
                        size="icon"
                        title="Permanently remove eliminated player"
                        onClick={() => setIsEliminateTeamDialogOpen(true)}
                      >
                        <Skull className="h-4 w-4 text-destructive" />
                      </Button>
                    )}

                    {/* Reverse Win Button - only show if match has a winner */}
                    {selectedMatch.winnerId && isOrganizer && (
                      <Button
                        variant="outline"
                        size="sm"
                        title="Reverse this win and restore team stats"
                        onClick={() => {
                          if (confirm('Are you sure you want to reverse this win? This will clear the winner and restore team standings.')) {
                            reverseWinnerMutation.mutate(selectedMatch.id);
                          }
                        }}
                        disabled={reverseWinnerMutation.isPending}
                        className="text-orange-600 border-orange-600 hover:bg-orange-50 dark:hover:bg-orange-950"
                      >
                        <RotateCcw className="h-4 w-4 mr-1" />
                        Reverse Win
                      </Button>
                    )}

                    {isOrganizer && (
                      <Button
                        variant="destructive"
                        size="icon"
                        onClick={() => {
                          if (confirm('Are you sure you want to delete this match? This action cannot be undone.')) {
                            apiRequest('DELETE', `/api/matches/${selectedMatch.id}`)
                              .then(() => {
                                queryClient.invalidateQueries({ queryKey: [`/api/tournaments/${selectedTournamentId}/matches`] });
                                setShowMatchChat(false);
                                setSelectedMatchId(null);
                                toast({
                                  title: "Match deleted",
                                  description: "The match has been deleted successfully.",
                                });
                              })
                              .catch((error) => {
                                toast({
                                  title: "Error",
                                  description: error.message,
                                  variant: "destructive",
                                });
                              });
                          }
                        }}
                        data-testid="button-delete-match"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    )}
                  </div>

                  {/* Elimination Dialog */}
                  <Dialog open={isEliminateTeamDialogOpen} onOpenChange={setIsEliminateTeamDialogOpen}>
                    <DialogContent>
                      <DialogHeader>
                        <DialogTitle>Eliminate Player</DialogTitle>
                        <DialogDescription>
                          Permanently remove a player from the tournament. They will be excluded from future match generations.
                        </DialogDescription>
                      </DialogHeader>
                      <div className="grid grid-cols-2 gap-4 py-4 w-full px-4 sm:px-6">
                        <Button
                          variant="outline"
                          className="h-auto py-4 flex flex-col gap-2"
                          onClick={() => {
                            if (selectedMatch.team1Id) eliminateTeamMutation.mutate(selectedMatch.team1Id);
                          }}
                        >
                          <span className="font-bold">@{getUsernameByTeamId(selectedMatch.team1Id) || 'Player 1'}</span>
                          <span className="text-xs text-muted-foreground">Eliminate</span>
                        </Button>
                        <Button
                          variant="outline"
                          className="h-auto py-4 flex flex-col gap-2"
                          onClick={() => {
                            if (selectedMatch.team2Id) eliminateTeamMutation.mutate(selectedMatch.team2Id);
                          }}
                        >
                          <span className="font-bold">@{getUsernameByTeamId(selectedMatch.team2Id) || 'Player 2'}</span>
                          <span className="text-xs text-muted-foreground">Eliminate</span>
                        </Button>
                      </div>
                    </DialogContent>
                  </Dialog>
                  <div className="flex-1 overflow-hidden min-h-0">
                    {selectedMatch && (
                      <RichMatchChat
                        matchId={selectedMatch.id}
                        winnerId={selectedMatch.winnerId}
                        tournamentId={selectedTournamentId}
                        team1Name={getTeamDisplayInfo(selectedMatch.team1Id).name}
                        team2Name={getTeamDisplayInfo(selectedMatch.team2Id).name}
                        team1Id={selectedMatch.team1Id || ''}
                        team2Id={selectedMatch.team2Id || ''}
                        canManage={isOrganizer}
                      />
                    )}
                  </div>
                </div>
              ) : (
                // Grid of match fixture cards
                <div className="space-y-3">
                  {visibleMatchChatList.length === 0 ? (
                    <Card className="p-8">
                      <p className="text-center text-muted-foreground text-sm">
                        {isOrganizer
                          ? "No match chats yet. Generate matches to get started."
                          : "You don't have any active matches in this tournament."}
                      </p>
                    </Card>
                  ) : (
                  <p className="text-sm text-muted-foreground">Click a fixture to view chat</p>
                  )}
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    {visibleMatchChatList.map((match) => {
                      const t1 = getTeamDisplayInfo(match.team1Id);
                      const t2 = getTeamDisplayInfo(match.team2Id);
                      const winnerInfo = getTeamDisplayInfo(match.winnerId);
                      return (
                        <button
                          key={match.id}
                          onClick={() => {
                            handleMatchClick(match.id);
                            setShowMatchChat(true);
                          }}
                          className={`p-4 rounded-lg border transition-all text-left w-full ${(match as any).matchStatus === 'REVIEW_REQUIRED'
                            ? 'bg-red-50 dark:bg-red-950/30 border-2 border-red-500 hover-elevate'
                            : selectedMatchId === match.id
                            ? 'bg-accent text-accent-foreground border-accent'
                            : 'bg-card border-border hover:border-primary/50 hover-elevate'
                            }`}
                          data-testid={`button-match-${match.id}`}
                        >
                          <div className="relative flex flex-col gap-2">
                            {(match as any).matchNote && (
                              <span className="absolute top-0 right-0 text-[10px] text-muted-foreground leading-tight max-w-[45%] truncate text-right">
                                {(match as any).matchNote}
                              </span>
                            )}
                            <div className="flex items-center gap-2">
                              <Avatar className="h-7 w-7 flex-shrink-0">
                                {t1.logoUrl && <AvatarImage src={t1.logoUrl} alt={t1.name} />}
                                <AvatarFallback className="text-[9px] bg-primary/10 text-primary">{t1.initials}</AvatarFallback>
                              </Avatar>
                              <div className="min-w-0 pr-[48%]">
                                <div className="font-semibold text-sm truncate">{t1.name}</div>
                                {t1.username && <div className="text-xs text-muted-foreground truncate">@{t1.username}</div>}
                              </div>
                            </div>
                            <div className="text-xs text-muted-foreground text-center">vs</div>
                            <div className="flex items-center gap-2">
                              <Avatar className="h-7 w-7 flex-shrink-0">
                                {t2.logoUrl && <AvatarImage src={t2.logoUrl} alt={t2.name} />}
                                <AvatarFallback className="text-[9px] bg-primary/10 text-primary">{t2.initials}</AvatarFallback>
                              </Avatar>
                              <div className="min-w-0">
                                <div className="font-semibold text-sm truncate">{t2.name}</div>
                                {t2.username && <div className="text-xs text-muted-foreground truncate">@{t2.username}</div>}
                              </div>
                            </div>
                          </div>
                          <div className="text-xs text-muted-foreground text-center mt-3 pt-2 border-t">{match.roundName || `Round ${match.round}`}</div>
                          {(match as any).matchStatus === 'REVIEW_REQUIRED' && (
                            <div className="text-xs font-semibold text-red-600 dark:text-red-400 text-center mt-1">⚠ Review Required</div>
                          )}
                          <div className="text-xs text-center mt-1">
                            {match.winnerId ? (
                              <div className="font-semibold text-green-600 dark:text-green-400 flex items-center justify-center gap-1">
                                Winner: {winnerInfo.name}
                              </div>
                            ) : (
                              <div className="text-muted-foreground">{match.status}</div>
                            )}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )
            }
            </>)}
          </TabsContent>

          <TabsContent value="standings" className="w-full px-4 sm:px-6 py-4">
            {showRegistrationClosed ? <RegistrationClosedMessage /> : (<>
            {isOrganizer && selectedTournament.format !== 'single_elimination' && (
              <div className="flex justify-end pb-3">
                <Button
                  size="sm"
                  variant="destructive"
                  onClick={() => setIsRestartLeagueDialogOpen(true)}
                  data-testid="button-restart-league"
                >
                  Restart League
                </Button>
              </div>
            )}
            {selectedTournamentTeams.length > 0 ? (
              <StandingsTable
                teams={selectedTournamentTeams}
                isEditable={isOrganizer}
                tournamentId={selectedTournament.id}
              />
            ) : (
              <Card className="p-8">
                <p className="text-center text-muted-foreground">
                  No teams registered yet
                </p>
              </Card>
            )}
            </>)}
          </TabsContent>


          <TabsContent value="registrations" className="w-full px-4 sm:px-6 py-4">
            {showRegistrationClosed ? <RegistrationClosedMessage /> : (<>
            {isOrganizer ? (
              registrations.length > 0 ? (
                <div className="space-y-4">
                  <p className="text-sm text-muted-foreground">
                    {registrations.length} registration{registrations.length !== 1 ? 's' : ''}
                  </p>
                  <div className="space-y-2">
                    {registrations.map((reg) => {
                      // Use the stored teamName directly - it's extracted correctly on the backend
                      const headerValue = reg.teamName || "Unknown Team";
                      const isExpanded = expandedRegistrationId === reg.id;

                      return (
                        <Card key={reg.id} className="overflow-hidden">
                          <CardHeader
                            className="flex flex-row items-center justify-between space-y-0 pb-3 cursor-pointer hover-elevate"
                            onClick={() => setExpandedRegistrationId(isExpanded ? null : reg.id)}
                            data-testid={`button-expand-registration-${reg.id}`}
                          >
                            <div className="flex items-center gap-3 flex-1">
                              {isExpanded ? (
                                <ChevronDown className="h-4 w-4 text-muted-foreground flex-shrink-0" />
                              ) : (
                                <ChevronRight className="h-4 w-4 text-muted-foreground flex-shrink-0" />
                              )}
                              {reg.userAvatar && (
                                <img
                                  src={reg.userAvatar}
                                  alt={reg.userUsername}
                                  className="w-10 h-10 rounded-full object-cover"
                                  data-testid={`img-avatar-${reg.userId}`}
                                />
                              )}
                              <div className="flex-1">
                                <Button
                                  variant="ghost"
                                  className="p-0 h-auto text-base font-semibold"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    // Navigate to user profile
                                    window.location.href = `/profile/${reg.userId}`;
                                  }}
                                  data-testid={`button-view-profile-${reg.userId}`}
                                >
                                  @{reg.userUsername}
                                </Button>
                                <p className="text-sm text-muted-foreground">
                                  {headerValue}
                                </p>
                              </div>
                            </div>
                            <div className="flex items-center gap-2">
                              <Badge variant={
                                reg.status === 'approved' ? 'default' :
                                  reg.status === 'submitted' ? 'secondary' :
                                    'outline'
                              }>
                                {reg.status.charAt(0).toUpperCase() + reg.status.slice(1)}
                              </Badge>
                              {isOrganizer && reg.status === 'approved' && (
                                <Button
                                  size="sm"
                                  variant="destructive"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    removeRegistrationMutation.mutate(reg.id);
                                  }}
                                  disabled={removeRegistrationMutation.isPending}
                                >
                                  Remove
                                </Button>
                              )}
                              {isOrganizer && reg.status === 'removed' && (
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    restoreRegistrationMutation.mutate(reg.id);
                                  }}
                                  disabled={restoreRegistrationMutation.isPending}
                                >
                                  Restore
                                </Button>
                              )}
                            </div>
                          </CardHeader>

                          {/* Expandable Q&A section */}
                          {isExpanded && (
                            <CardContent className="pt-0 border-t">
                              <div className="space-y-3 pt-4">
                                <h4 className="text-sm font-medium text-muted-foreground">Registration Responses</h4>
                                {registrationConfig?.steps && registrationConfig.steps.length > 0 ? (
                                  <div className="space-y-3">
                                    {registrationConfig.steps.map((step) => {
                                      const answer = reg.responses?.[step.id] || "";
                                      return (
                                        <div key={step.id} className="bg-muted/50 rounded-md p-3">
                                          <p className="text-sm font-medium mb-1">{step.stepTitle}</p>
                                          <p className="text-sm text-muted-foreground">
                                            {answer || <span className="italic">No answer provided</span>}
                                          </p>
                                        </div>
                                      );
                                    })}
                                  </div>
                                ) : (
                                  <p className="text-sm text-muted-foreground italic">
                                    No registration questions configured
                                  </p>
                                )}
                              </div>
                            </CardContent>
                          )}
                        </Card>
                      );
                    })}
                  </div>
                </div>
              ) : (
                <Card className="p-8">
                  <p className="text-center text-muted-foreground">
                    No registrations yet
                  </p>
                </Card>
              )
            ) : (
              <Card className="p-8">
                <div className="flex flex-col items-center justify-center text-muted-foreground">
                  <Lock className="w-12 h-12 mb-4 opacity-50" />
                  <p className="text-center font-semibold">Access Restricted</p>
                  <p className="text-center text-sm">Only organizers can manage registrations.</p>
                </div>
              </Card>
            )}
            </>)}
          </TabsContent>

          <TabsContent value="participants" className="w-full px-4 sm:px-6 py-4">
            {showRegistrationClosed ? <RegistrationClosedMessage /> : (<>
            {selectedTournament?.format !== 'single_elimination' && (
              <div className="flex items-center gap-2 flex-wrap pb-4">
                <Button
                  size="sm"
                  onClick={() => generateFixturesMutation.mutate()}
                  disabled={generateFixturesMutation.isPending}
                  data-testid="button-generate-matches"
                >
                  <Trophy className="h-4 w-4 mr-2" />
                  {generateFixturesMutation.isPending ? "Generating..." : "Generate Matches"}
                </Button>
                {isOrganizer && (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setIsCreateMatchDialogOpen(true)}
                    data-testid="button-create-custom-match"
                  >
                    <Plus className="h-4 w-4 mr-2" />
                    Create Manual Match
                  </Button>
                )}
              </div>
            )}
            {isOrganizer ? (
              registrations.filter(r => r.status === 'approved').length > 0 ? (
                <div className="space-y-4">
                  <p className="text-sm text-muted-foreground">
                    {registrations.filter(r => r.status === 'approved').length} participant{registrations.filter(r => r.status === 'approved').length !== 1 ? 's' : ''}
                  </p>
                  <div className="space-y-2">
                    {registrations.filter(r => r.status === 'approved').map((reg) => {
                      const headerValue = reg.teamName || "Unknown Team";
                      const isExpanded = expandedParticipantId === reg.id;
                      // Find the matching team by user membership (not by name, since names can be duplicated)
                      const matchingTeam = selectedTournamentTeams.find((t: any) =>
                        t.members && t.members.some((m: any) => m.userId === reg.userId)
                      );

                      return (
                        <Card key={reg.id} className={`overflow-hidden ${matchingTeam?.isRemoved ? "opacity-50" : ""}`}>
                          <CardHeader
                            className="flex flex-row items-center justify-between space-y-0 pb-3 cursor-pointer hover-elevate gap-2"
                            onClick={() => setExpandedParticipantId(isExpanded ? null : reg.id)}
                            data-testid={`button-expand-participant-${reg.id}`}
                          >
                            <div className="flex items-center gap-3 flex-1">
                              {isExpanded ? (
                                <ChevronDown className="h-4 w-4 text-muted-foreground flex-shrink-0" />
                              ) : (
                                <ChevronRight className="h-4 w-4 text-muted-foreground flex-shrink-0" />
                              )}
                              {reg.userAvatar && (
                                <img
                                  src={reg.userAvatar}
                                  alt={reg.userUsername}
                                  className="w-10 h-10 rounded-full object-cover"
                                  data-testid={`img-avatar-participant-${reg.userId}`}
                                />
                              )}
                              <div className="flex-1">
                                <Button
                                  variant="ghost"
                                  className="p-0 h-auto text-base font-semibold"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    window.location.href = `/profile/${reg.userId}`;
                                  }}
                                  data-testid={`button-view-profile-participant-${reg.userId}`}
                                >
                                  @{reg.userUsername}
                                </Button>
                                <p className="text-sm text-muted-foreground">
                                  {headerValue}
                                </p>
                                {matchingTeam?.isRemoved && (
                                  <Badge variant="destructive" className="mt-1">Eliminated</Badge>
                                )}
                              </div>
                            </div>
                            <div className="flex gap-2 items-center">
                              {matchingTeam && (
                                <>
                                  <Badge variant="outline">{matchingTeam.wins}W</Badge>
                                  <Badge variant="outline">{matchingTeam.losses}L</Badge>
                                </>
                              )}
                            </div>
                          </CardHeader>

                          {/* Expandable Q&A section */}
                          {isExpanded && (
                            <CardContent className="pt-0 border-t">
                              <div className="space-y-3 pt-4">
                                <h4 className="text-sm font-medium text-muted-foreground">Registration Responses</h4>
                                {registrationConfig?.steps && registrationConfig.steps.length > 0 ? (
                                  <div className="space-y-3">
                                    {registrationConfig.steps.map((step) => {
                                      const answer = reg.responses?.[step.id] || "";
                                      return (
                                        <div key={step.id} className="bg-muted/50 rounded-md p-3">
                                          <p className="text-sm font-medium mb-1">{step.stepTitle}</p>
                                          <p className="text-sm text-muted-foreground">
                                            {answer || <span className="italic">No answer provided</span>}
                                          </p>
                                        </div>
                                      );
                                    })}
                                  </div>
                                ) : (
                                  <p className="text-sm text-muted-foreground italic">
                                    No registration questions configured
                                  </p>
                                )}

                                {/* Team actions */}
                                {matchingTeam && (
                                  <div className="flex gap-2 flex-wrap pt-2 border-t mt-4">
                                    {!matchingTeam.isRemoved && (
                                      <Button
                                        size="sm"
                                        variant="destructive"
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          apiRequest('PATCH', `/api/teams/${matchingTeam.id}`, {
                                            isRemoved: 1,
                                          }).then(() => {
                                            queryClient.invalidateQueries({ queryKey: [`/api/tournaments/${selectedTournamentId}/teams`] });
                                            const memberUsername = (matchingTeam as any).members?.[0]?.username;
                                            toast({
                                              title: "Player eliminated",
                                              description: `@${memberUsername || 'Player'} has been eliminated from the tournament.`,
                                            });
                                          }).catch((error) => {
                                            toast({
                                              title: "Error",
                                              description: error.message,
                                              variant: "destructive",
                                            });
                                          });
                                        }}
                                        data-testid={`button-eliminate-${matchingTeam.id}`}
                                      >
                                        Eliminate
                                      </Button>
                                    )}
                                    {matchingTeam.isRemoved && (
                                      <Button
                                        size="sm"
                                        variant="outline"
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          apiRequest('PATCH', `/api/teams/${matchingTeam.id}`, {
                                            isRemoved: 0,
                                          }).then(() => {
                                            queryClient.invalidateQueries({ queryKey: [`/api/tournaments/${selectedTournamentId}/teams`] });
                                            const memberUsername = (matchingTeam as any).members?.[0]?.username;
                                            toast({
                                              title: "Player restored",
                                              description: `@${memberUsername || 'Player'} has been restored to the tournament.`,
                                            });
                                          }).catch((error) => {
                                            toast({
                                              title: "Error",
                                              description: error.message,
                                              variant: "destructive",
                                            });
                                          });
                                        }}
                                        data-testid={`button-restore-${matchingTeam.id}`}
                                      >
                                        Restore
                                      </Button>
                                    )}
                                  </div>
                                )}
                              </div>
                            </CardContent>
                          )}
                        </Card>
                      );
                    })}
                  </div>
                </div>
              ) : (
                <Card className="p-8">
                  <p className="text-center text-muted-foreground">
                    No participants yet
                  </p>
                </Card>
              )
            ) : (
              <Card className="p-8">
                <div className="flex flex-col items-center justify-center text-muted-foreground">
                  <Lock className="w-12 h-12 mb-4 opacity-50" />
                  <p className="text-center font-semibold">Access Restricted</p>
                  <p className="text-center text-sm">Only organizers can create matches.</p>
                </div>
              </Card>
            )}
            </>)}
          </TabsContent>

          <TabsContent value="teams" className="w-full px-4 sm:px-6 py-4">
            {showRegistrationClosed ? <RegistrationClosedMessage /> : (<>
            {selectedTournamentTeams.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {selectedTournamentTeams.map((team) => {
                  const memberUsername = (team as any).members?.[0]?.username;
                  const teamLogo = (team as any).teamLogoUrl || null;
                  const initials = team.name.split(' ').map((w: string) => w[0]).join('').toUpperCase().slice(0, 2);
                  return (
                    <Card key={team.id} className="overflow-hidden">
                      <CardHeader className="pb-2">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center overflow-hidden shrink-0">
                            {teamLogo ? (
                              <img src={teamLogo} alt={team.name} className="w-full h-full object-cover" />
                            ) : (
                              <span className="text-sm font-bold text-primary">{initials}</span>
                            )}
                          </div>
                          <div className="min-w-0">
                            <CardTitle className="text-base truncate">{team.name}</CardTitle>
                            {memberUsername && (
                              <p className="text-xs text-muted-foreground">@{memberUsername}</p>
                            )}
                          </div>
                        </div>
                      </CardHeader>
                      <CardContent>
                        <div className="flex gap-4 text-sm">
                          <div>
                            <span className="text-muted-foreground">Wins:</span>{' '}
                            <span className="font-semibold">{team.wins || 0}</span>
                          </div>
                          <div>
                            <span className="text-muted-foreground">Losses:</span>{' '}
                            <span className="font-semibold">{team.losses || 0}</span>
                          </div>
                          <div>
                            <span className="text-muted-foreground">Points:</span>{' '}
                            <span className="font-semibold">{team.points || 0}</span>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            ) : (
              <Card className="p-8">
                <p className="text-center text-muted-foreground">
                  No teams registered yet
                </p>
              </Card>
            )}
            </>)}
          </TabsContent>
        </Tabs>

        <Dialog open={isCreateMatchDialogOpen} onOpenChange={setIsCreateMatchDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Create Custom Match</DialogTitle>
              <DialogDescription>
                Select two participants to create a new match
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4 py-4 w-full px-4 sm:px-6">
              {(() => {
                // Get approved participants - use registration ID as unique identifier
                // Find team by matching user ID in team_members, not by team name
                // Include ALL approved registrations (even if team was removed) since we're selecting by user
                const approvedParticipants = registrations
                  .filter(r => r.status === 'approved')
                  .map(reg => {
                    // Find the team where this user is a member (including removed teams)
                    const team = selectedTournamentTeams.find((t: any) =>
                      t.members && t.members.some((m: any) => m.userId === reg.userId)
                    );
                    return { ...reg, teamId: team?.id || null, teamRemoved: team?.isRemoved || false };
                  })
                  .filter(p => p.teamId); // Only filter out those without a team, not removed teams

                const getParticipantById = (regId: string | null) =>
                  regId ? approvedParticipants.find(p => p.id === regId) : null;

                const selectedParticipant1 = getParticipantById(selectedTeam1Id);
                const selectedParticipant2 = getParticipantById(selectedTeam2Id);

                return (
                  <>
                    <div className="space-y-2">
                      <Label className="text-sm font-medium">Participant 1</Label>
                      <Select value={selectedTeam1Id || ""} onValueChange={setSelectedTeam1Id}>
                        <SelectTrigger>
                          {selectedParticipant1 ? (
                            <span className="text-primary">@{selectedParticipant1.userUsername}</span>
                          ) : (
                            <SelectValue placeholder="Select participant 1" />
                          )}
                        </SelectTrigger>
                        <SelectContent>
                          {approvedParticipants
                            .filter(p => p.id !== selectedTeam2Id)
                            .map((p) => (
                              <SelectItem key={p.id} value={p.id}>
                                <span className="text-primary">@{p.userUsername}</span>
                              </SelectItem>
                            ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-2">
                      <Label className="text-sm font-medium">Participant 2</Label>
                      <Select value={selectedTeam2Id || ""} onValueChange={setSelectedTeam2Id}>
                        <SelectTrigger>
                          {selectedParticipant2 ? (
                            <span className="text-primary">@{selectedParticipant2.userUsername}</span>
                          ) : (
                            <SelectValue placeholder="Select participant 2" />
                          )}
                        </SelectTrigger>
                        <SelectContent>
                          {approvedParticipants
                            .filter(p => p.id !== selectedTeam1Id)
                            .map((p) => (
                              <SelectItem key={p.id} value={p.id}>
                                <span className="text-primary">@{p.userUsername}</span>
                              </SelectItem>
                            ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </>
                );
              })()}
            </div>

            <DialogFooter>
              <Button
                variant="outline"
                onClick={() => setIsCreateMatchDialogOpen(false)}
                data-testid="button-cancel-create-match"
              >
                Cancel
              </Button>
              <Button
                onClick={() => {
                  if (selectedTeam1Id && selectedTeam2Id) {
                    // Look up team IDs from registration IDs using team_members
                    const reg1 = registrations.find(r => r.id === selectedTeam1Id);
                    const reg2 = registrations.find(r => r.id === selectedTeam2Id);
                    // Find team where the user is a member
                    const team1 = reg1 ? selectedTournamentTeams.find((t: any) =>
                      t.members && t.members.some((m: any) => m.userId === reg1.userId)
                    ) : null;
                    const team2 = reg2 ? selectedTournamentTeams.find((t: any) =>
                      t.members && t.members.some((m: any) => m.userId === reg2.userId)
                    ) : null;

                    if (team1?.id && team2?.id) {
                      createCustomMatchMutation.mutate({ team1Id: team1.id, team2Id: team2.id });
                    }
                  }
                }}
                disabled={!selectedTeam1Id || !selectedTeam2Id || createCustomMatchMutation.isPending}
                data-testid="button-confirm-create-match"
              >
                {createCustomMatchMutation.isPending ? "Creating..." : "Create Match"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Restart Bracket Confirmation Dialog */}
        <Dialog open={isRestartBracketDialogOpen} onOpenChange={setIsRestartBracketDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Restart Bracket</DialogTitle>
              <DialogDescription>
                Are you sure you want to restart the bracket? This will delete all existing matches and match chats and cannot be undone.
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <Button variant="outline" onClick={() => setIsRestartBracketDialogOpen(false)}>
                Cancel
              </Button>
              <Button
                variant="destructive"
                onClick={() => restartBracketMutation.mutate()}
                disabled={restartBracketMutation.isPending}
              >
                {restartBracketMutation.isPending ? "Restarting..." : "Restart Bracket"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Restart League Confirmation Dialog */}
        <Dialog open={isRestartLeagueDialogOpen} onOpenChange={setIsRestartLeagueDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Restart League</DialogTitle>
              <DialogDescription>
                Are you sure you want to restart the league? All standings, points, wins and losses will be reset to zero. Match history will be cleared. This cannot be undone.
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <Button variant="outline" onClick={() => setIsRestartLeagueDialogOpen(false)}>
                Cancel
              </Button>
              <Button
                variant="destructive"
                onClick={() => restartLeagueMutation.mutate()}
                disabled={restartLeagueMutation.isPending}
              >
                {restartLeagueMutation.isPending ? "Restarting..." : "Restart League"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Delete Tournament Confirmation Dialog - inside detail view */}
        <Dialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Delete Tournament</DialogTitle>
              <DialogDescription>
                Are you sure you want to delete "{selectedTournament?.name}"? This action cannot be undone and will permanently remove all tournament data including matches, teams, and registrations.
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <Button variant="outline" onClick={() => setIsDeleteDialogOpen(false)}>
                Cancel
              </Button>
              <Button
                variant="destructive"
                onClick={() => {
                  console.log('[DELETE] Confirm button clicked, calling mutation');
                  deleteTournamentMutation.mutate();
                }}
                disabled={deleteTournamentMutation.isPending}
                data-testid="button-confirm-delete-tournament"
              >
                {deleteTournamentMutation.isPending ? "Deleting..." : "Delete Tournament"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        <EditTournamentDialog
          open={isEditDialogOpen}
          onOpenChange={setIsEditDialogOpen}
          tournament={selectedTournament}
          onSubmit={(data) => updateTournamentMutation.mutate({ tournamentId: selectedTournamentId!, data })}
        />

        <AwardAchievementDialog
          open={isAwardAchievementDialogOpen}
          onOpenChange={setIsAwardAchievementDialogOpen}
          form={achievementForm}
          onSubmit={(data) => awardAchievementMutation.mutate(data)}
          isPending={awardAchievementMutation.isPending}
          tournamentId={selectedTournamentId}
        />

        <Dialog open={isEndTournamentDialogOpen} onOpenChange={setIsEndTournamentDialogOpen}>
          <DialogContent className="max-w-sm">
            <DialogHeader>
              <DialogTitle>End Tournament?</DialogTitle>
              <DialogDescription>
                Are you sure you want to end this tournament? This will mark it as completed.
              </DialogDescription>
            </DialogHeader>
            <div className="flex gap-2 justify-end mt-2">
              <Button variant="outline" onClick={() => setIsEndTournamentDialogOpen(false)}>
                Cancel
              </Button>
              <Button
                variant="default"
                onClick={() => setTournamentStatusMutation.mutate({ tournamentId: selectedTournamentId!, status: 'completed' })}
                disabled={setTournamentStatusMutation.isPending}
                data-testid="button-confirm-end-tournament"
              >
                {setTournamentStatusMutation.isPending ? "Ending..." : "End Tournament"}
              </Button>
            </div>
          </DialogContent>
        </Dialog>

        <Dialog open={isCloseSignUpDialogOpen} onOpenChange={setIsCloseSignUpDialogOpen}>
          <DialogContent className="max-w-sm">
            <DialogHeader>
              <DialogTitle>Close Sign Up?</DialogTitle>
              <DialogDescription>
                Are you sure you want to close registrations? No new teams will be able to register after this.
              </DialogDescription>
            </DialogHeader>
            <div className="flex gap-2 justify-end mt-2">
              <Button variant="outline" onClick={() => setIsCloseSignUpDialogOpen(false)}>
                Cancel
              </Button>
              <Button
                variant="default"
                onClick={() => toggleRegistrationClosedMutation.mutate({ tournamentId: selectedTournamentId!, closed: true })}
                disabled={toggleRegistrationClosedMutation.isPending}
                data-testid="button-confirm-close-signup"
              >
                {toggleRegistrationClosedMutation.isPending ? "Closing..." : "Close Sign Up"}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div >
    );
  }

  // Show tournament list view
  return (
    <div className="space-y-6 h-full overflow-y-auto pb-8 px-4 sm:px-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex flex-col sm:flex-row gap-3 w-full md:w-auto">
          {canManage && (
            <Button onClick={() => setIsCreateDialogOpen(true)} className="w-full md:w-auto" data-testid="button-create-tournament">
              <Plus className="h-4 w-4 mr-2" />
              Create Tournament
            </Button>
          )}
        </div>
      </div>

      <Tabs defaultValue="upcoming" className="w-full">
        <TabsList className="w-full grid grid-cols-2">
          <TabsTrigger value="upcoming" data-testid="tab-upcoming">
            Upcoming ({upcomingTournaments.length})
          </TabsTrigger>
          <TabsTrigger value="completed" data-testid="tab-completed">
            Completed ({completedTournaments.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="upcoming" className="mt-4">
          {upcomingTournaments.length === 0 ? (
            <div className="text-center py-12">
              <Trophy className="h-12 w-12 mx-auto text-muted-foreground mb-3" />
              <p className="text-sm text-muted-foreground">No upcoming tournaments</p>
              <p className="text-xs text-muted-foreground mt-1">Create one to get started!</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {upcomingTournaments.map((tournament) => (
                <TournamentCard key={tournament.id} tournament={tournament} onView={handleViewTournament} />
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="completed" className="mt-4">
          {completedTournaments.length === 0 ? (
            <div className="text-center py-12">
              <Trophy className="h-12 w-12 mx-auto text-muted-foreground mb-3" />
              <p className="text-sm text-muted-foreground">No completed tournaments</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {completedTournaments.map((tournament) => (
                <TournamentCard key={tournament.id} tournament={tournament} onView={handleViewTournament} />
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>

      <CreateTournamentDialog
        open={isCreateDialogOpen}
        onOpenChange={setIsCreateDialogOpen}
        onSubmit={(data) => {
          console.log('[DASHBOARD] CreateTournamentDialog onSubmit called with:', {
            name: data.name,
            format: data.format,
            hasRegistrationConfig: !!data.registrationConfig,
            registrationSteps: data.registrationConfig?.steps?.length || 0
          });
          createTournamentMutation.mutate({ ...data, serverId });
        }}
      />

      <EditTournamentDialog
        open={isEditDialogOpen}
        onOpenChange={setIsEditDialogOpen}
        tournament={selectedTournament}
        onSubmit={(data) => updateTournamentMutation.mutate({ tournamentId: selectedTournamentId!, data })}
      />

      <AwardAchievementDialog
        open={isAwardAchievementDialogOpen}
        onOpenChange={setIsAwardAchievementDialogOpen}
        form={achievementForm}
        onSubmit={(data) => awardAchievementMutation.mutate(data)}
        isPending={awardAchievementMutation.isPending}
        tournamentId={selectedTournamentId}
      />

      {/* Delete Tournament Confirmation Dialog */}
      <Dialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Tournament</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete "{selectedTournament?.name}"? This action cannot be undone and will permanently remove all tournament data including matches, teams, and registrations.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsDeleteDialogOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={() => {
                console.log('[DELETE] Confirm button clicked, calling mutation');
                deleteTournamentMutation.mutate();
              }}
              disabled={deleteTournamentMutation.isPending}
              data-testid="button-confirm-delete-tournament"
            >
              {deleteTournamentMutation.isPending ? "Deleting..." : "Delete Tournament"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <UserProfileModal
        userId={selectedProfileId}
        open={profileModalOpen}
        onOpenChange={setProfileModalOpen}
      />

      {/* Bracket match chat + score submission dialog */}
      {selectedMatchId && selectedMatch && selectedMatch.team1Id && selectedMatch.team2Id && (
        <SubmitScoreDialog
          open={isBracketSubmitOpen}
          onOpenChange={setIsBracketSubmitOpen}
          team1={selectedTournamentTeams.find((t) => t.id === selectedMatch.team1Id) ?? null}
          team2={selectedTournamentTeams.find((t) => t.id === selectedMatch.team2Id) ?? null}
          matchId={selectedMatchId}
          onSelectWinner={async (winnerId) => {
            await apiRequest("POST", `/api/matches/${selectedMatchId}/winner`, { winnerId });
            mixpanel.track("Match Completed");
            queryClient.invalidateQueries({ queryKey: [`/api/tournaments/${selectedTournamentId}/matches`] });
            queryClient.invalidateQueries({ queryKey: [`/api/tournaments/${selectedTournamentId}/teams`] });
          }}
        />
      )}
    </div>
  );
}

interface EditTournamentDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  tournament: Tournament | undefined;
  onSubmit: (data: Partial<Tournament>) => void;
}

function EditTournamentDialog({ open, onOpenChange, tournament, onSubmit }: EditTournamentDialogProps) {
  const { toast } = useToast();
  const [name, setName] = useState("");
  const [game, setGame] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [posterWidth, setPosterWidth] = useState<number | null>(null);
  const [posterHeight, setPosterHeight] = useState<number | null>(null);
  const [prizeReward, setPrizeReward] = useState("");
  const [entryFee, setEntryFee] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [platform, setPlatform] = useState("");
  const [region, setRegion] = useState("");

  const [paymentLink, setPaymentLink] = useState("");
  const [paymentInstructions, setPaymentInstructions] = useState("");
  const [totalTeams, setTotalTeams] = useState("-1");
  const [isPublic, setIsPublic] = useState(true);
  const [format, setFormat] = useState("single_elimination");

  useEffect(() => {
    if (tournament && open) {
      setName(tournament.name || "");
      setGame(tournament.game || "");
      setImageUrl(tournament.imageUrl || "");
      setPosterWidth(tournament.posterWidth || null);
      setPosterHeight(tournament.posterHeight || null);
      setPrizeReward(tournament.prizeReward || "");
      setEntryFee(tournament.entryFee || "");
      setStartDate(tournament.startDate ? new Date(tournament.startDate).toISOString().slice(0, 16) : "");
      setEndDate(tournament.endDate ? new Date(tournament.endDate).toISOString().slice(0, 16) : "");
      setPlatform(tournament.platform || "");
      setRegion(tournament.region || "");

      setPaymentLink(tournament.paymentLink || "");
      setPaymentInstructions(tournament.paymentInstructions || "");
      setTotalTeams(String(tournament.totalTeams || -1));
      setIsPublic(tournament.visibility !== "private");
      setFormat((tournament as any).format || "single_elimination");
    }
  }, [tournament, open]);

  const handleSubmit = () => {
    console.log('[EDIT DIALOG] handleSubmit called with:', { name, game, imageUrl, prizeReward, entryFee, startDate, endDate, platform, region });
    const trimmedName = name.trim();
    if (!trimmedName) {
      toast({
        title: "Name required",
        description: "Tournament name cannot be empty",
        variant: "destructive",
      });
      return;
    }

    onSubmit({
      name: trimmedName,
      game: game.trim() || null,
      imageUrl: imageUrl.trim() || null,
      posterWidth,
      posterHeight,
      prizeReward: prizeReward.trim() || null,
      entryFee: entryFee.trim() || null,
      startDate: startDate ? new Date(startDate) : null,
      endDate: endDate ? new Date(endDate) : null,
      platform: platform.trim() || null,
      region: region.trim() || null,

      paymentLink: paymentLink.trim() || null,
      paymentInstructions: paymentInstructions.trim() || null,
      totalTeams: parseInt(totalTeams) || -1,
      visibility: isPublic ? "public" : "private",
      format,
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Edit Tournament</DialogTitle>
          <DialogDescription>
            Update tournament details
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4 w-full px-4 sm:px-6">
          <div className="space-y-2">
            <Label htmlFor="edit-name">Tournament Name</Label>
            <Input
              id="edit-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              data-testid="input-edit-tournament-name"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="edit-game">Game</Label>
            <Input
              id="edit-game"
              value={game}
              onChange={(e) => setGame(e.target.value)}
              data-testid="input-edit-tournament-game"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="edit-format">Tournament Format</Label>
            <Select value={format} onValueChange={setFormat}>
              <SelectTrigger id="edit-format" data-testid="select-edit-tournament-format">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="single_elimination">K.O. Elimination</SelectItem>
                <SelectItem value="round_robin">League / Round Robin</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <PosterUploadField
            label="Tournament Poster"
            value={imageUrl}
            onChange={(url, width, height) => {
              setImageUrl(url);
              if (width && height) {
                setPosterWidth(width);
                setPosterHeight(height);
              }
            }}
          />
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="edit-prizeReward">Prize Pool</Label>
              <Input
                id="edit-prizeReward"
                placeholder="e.g., $1,000, No Prize, TBA"
                value={prizeReward}
                onChange={(e) => setPrizeReward(e.target.value)}
                data-testid="input-edit-tournament-prize"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-entryFee">Entry Fee</Label>
              <Input
                id="edit-entryFee"
                placeholder="e.g., FREE, $5, ₦1000"
                value={entryFee}
                onChange={(e) => setEntryFee(e.target.value)}
                data-testid="input-edit-tournament-entry-fee"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="edit-startDate">Start Date & Time</Label>
              <Input
                id="edit-startDate"
                type="datetime-local"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                data-testid="input-edit-tournament-start-date"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-endDate">End Date & Time</Label>
              <Input
                id="edit-endDate"
                type="datetime-local"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                data-testid="input-edit-tournament-end-date"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="edit-platform">Platform</Label>
              <Input
                id="edit-platform"
                placeholder="e.g., PC, Xbox, PlayStation"
                value={platform}
                onChange={(e) => setPlatform(e.target.value)}
                data-testid="input-edit-tournament-platform"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-region">Region</Label>
              <Input
                id="edit-region"
                placeholder="e.g., NA, EU, APAC"
                value={region}
                onChange={(e) => setRegion(e.target.value)}
                data-testid="input-edit-tournament-region"
              />
            </div>
          </div>

          <div className="border-t pt-4 mt-4">
            <h3 className="text-sm font-semibold mb-3">Payment & Capacity Settings</h3>

            <div className="space-y-2 mb-4">
              <Label htmlFor="edit-paymentInstructions">Payment Instructions</Label>
              <Input
                id="edit-paymentInstructions"
                placeholder="e.g., enter your @username in the payment link when you pay"
                value={paymentInstructions}
                onChange={(e) => setPaymentInstructions(e.target.value)}
                data-testid="input-edit-payment-instructions"
              />
            </div>

            <div className="space-y-2 mb-4">
              <Label htmlFor="edit-paymentLink">Payment Link</Label>
              <Input
                id="edit-paymentLink"
                placeholder="e.g., https://buy.stripe.com/... or https://paypal.me/username"
                value={paymentLink}
                onChange={(e) => setPaymentLink(e.target.value)}
                data-testid="input-edit-payment-link"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="edit-totalTeams">Maximum Teams (-1 for unlimited)</Label>
              <Input
                id="edit-totalTeams"
                type="number"
                placeholder="-1 for unlimited"
                value={totalTeams}
                onChange={(e) => setTotalTeams(e.target.value)}
                data-testid="input-edit-total-teams"
              />
            </div>

            <div className="space-y-2 mt-4">
              <Label htmlFor="edit-visibility">Tournament Visibility</Label>
              <select
                id="edit-visibility"
                value={isPublic ? "public" : "private"}
                onChange={(e) => setIsPublic(e.target.value === "public")}
                className="w-full px-3 py-2 border border-input rounded-md bg-background text-foreground"
                data-testid="select-edit-visibility"
              >
                <option value="public">Public - Visible to everyone</option>
                <option value="private">Private - Only visible to members</option>
              </select>
              <p className="text-xs text-muted-foreground">
                Private tournaments are only shown to server members
              </p>
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={handleSubmit} data-testid="button-save-tournament">
            Save Changes
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

interface AwardAchievementDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  form: any;
  onSubmit: (data: z.infer<typeof awardAchievementSchema>) => void;
  isPending: boolean;
  tournamentId?: string | null;
}

function AwardAchievementDialog({
  open,
  onOpenChange,
  form,
  onSubmit,
  isPending,
  tournamentId
}: AwardAchievementDialogProps) {
  const [awardType, setAwardType] = useState<'individual' | 'team'>('individual');
  const [teamSearchQuery, setTeamSearchQuery] = useState('');
  const [selectedTeam, setSelectedTeam] = useState<any>(null);
  const [showTeamSuggestions, setShowTeamSuggestions] = useState(false);

  // Player search state
  const [playerSearchQuery, setPlayerSearchQuery] = useState('');
  const [selectedPlayer, setSelectedPlayer] = useState<any>(null);
  const [showPlayerSuggestions, setShowPlayerSuggestions] = useState(false);

  const { toast } = useToast();

  // Player search query
  const { data: playerSuggestions = [], isLoading: isSearchingPlayers } = useQuery<any[]>({
    queryKey: ['/api/users/search', playerSearchQuery],
    queryFn: async () => {
      if (playerSearchQuery.length < 2) return [];
      const res = await fetch(`/api/users/search?q=${encodeURIComponent(playerSearchQuery)}`);
      return res.json();
    },
    enabled: playerSearchQuery.length >= 2 && awardType === 'individual',
  });

  // Team search query
  const { data: teamSuggestions = [], isLoading: isSearchingTeams } = useQuery<any[]>({
    queryKey: ['/api/teams/search', teamSearchQuery, tournamentId],
    queryFn: async () => {
      if (!tournamentId || teamSearchQuery.length < 2) return [];
      const res = await fetch(`/api/teams/search?q=${encodeURIComponent(teamSearchQuery)}&tournamentId=${encodeURIComponent(tournamentId)}`);
      return res.json();
    },
    enabled: !!tournamentId && teamSearchQuery.length >= 2 && awardType === 'team',
  });

  // Team award mutation
  const awardTeamMutation = useMutation({
    mutationFn: async (data: any) => {
      const res = await apiRequest('POST', '/api/achievements/team', data);
      return res;
    },
    onSuccess: () => {
      toast({
        title: "Achievement Awarded",
        description: `Team achievement awarded to ${selectedTeam?.name}`,
      });
      setSelectedTeam(null);
      setTeamSearchQuery('');
      onOpenChange(false);
    },
    onError: (error: any) => {
      toast({
        title: "Failed to award achievement",
        description: error.message,
        variant: "destructive",
      });
    }
  });

  const handleTeamSubmit = () => {
    if (!selectedTeam) {
      toast({ title: "Please select a team", variant: "destructive" });
      return;
    }

    const achievementId = form.getValues('achievementId');
    const selectedAchievement = predefinedAchievements.find(a => a.id === achievementId);
    const customTitle = form.getValues('customTitle');

    awardTeamMutation.mutate({
      teamProfileId: selectedTeam.id, // Send the team's database ID
      tournamentId,
      title: selectedAchievement?.isEditable ? customTitle : selectedAchievement?.title,
      description: form.getValues('description'),
      category: achievementId,
      game: form.getValues('game'),
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Award Achievement</DialogTitle>
          <DialogDescription>
            Recognize outstanding performance
          </DialogDescription>
        </DialogHeader>

        <div className="w-full px-4 sm:px-6 pb-4">
          {/* Individual/Team Toggle */}
          <div className="flex gap-2 mb-4">
            <Button
              type="button"
              variant={awardType === 'individual' ? 'default' : 'outline'}
              size="sm"
              onClick={() => {
                setAwardType('individual');
                setSelectedTeam(null);
                setTeamSearchQuery('');
              }}
              className="flex-1"
            >
              Individual Player
            </Button>
            <Button
              type="button"
              variant={awardType === 'team' ? 'default' : 'outline'}
              size="sm"
              disabled={!tournamentId}
              onClick={() => {
                if (!tournamentId) {
                  toast({
                    title: "Select a tournament first",
                    description: "Team awards are limited to teams registered in a specific tournament.",
                    variant: "destructive",
                  });
                  return;
                }
                setAwardType('team');
              }}
              className="flex-1"
            >
              Team
            </Button>
          </div>

          {!tournamentId && (
            <p className="text-xs text-muted-foreground">Team awards are only available from a specific tournament view.</p>
          )}

          <Form {...form}>
            <form onSubmit={awardType === 'individual' ? form.handleSubmit(onSubmit) : (e) => { e.preventDefault(); handleTeamSubmit(); }} className="space-y-4">

              {awardType === 'individual' ? (
                /* Individual Player Search and Selection */
                <div className="space-y-3">
                  <Label>Search Player</Label>
                  <div className="relative">
                    <Input
                      placeholder="Search by username or display name"
                      value={playerSearchQuery}
                      onChange={(e) => {
                        setPlayerSearchQuery(e.target.value);
                        setShowPlayerSuggestions(true);
                        if (e.target.value.length < 2) setSelectedPlayer(null);
                      }}
                      onFocus={() => setShowPlayerSuggestions(true)}
                      data-testid="input-player-search"
                    />

                    {/* Player Suggestions Dropdown */}
                    {showPlayerSuggestions && playerSearchQuery.length >= 2 && (
                      <div className="absolute z-50 w-full mt-1 bg-popover border border-border rounded-md shadow-lg max-h-56 overflow-y-auto">
                        {isSearchingPlayers ? (
                          <div className="p-3 text-sm text-muted-foreground text-center">Searching...</div>
                        ) : playerSuggestions.length === 0 ? (
                          <div className="p-3 text-sm text-muted-foreground text-center">No players found</div>
                        ) : (
                          playerSuggestions.map((player: any) => (
                            <div
                              key={player.id}
                              className="p-3 hover:bg-accent cursor-pointer flex items-center gap-3 border-b border-border last:border-b-0"
                              onClick={() => {
                                setSelectedPlayer(player);
                                setPlayerSearchQuery(player.username);
                                setShowPlayerSuggestions(false);
                                form.setValue('playerId', player.username);
                              }}
                            >
                              {/* Player Avatar */}
                              <div className="w-10 h-10 rounded-full bg-muted flex items-center justify-center overflow-hidden flex-shrink-0">
                                {player.avatarUrl ? (
                                  <img src={player.avatarUrl} alt={player.username} className="w-full h-full object-cover" />
                                ) : (
                                  <span className="text-lg font-bold">{player.username?.charAt(0)?.toUpperCase()}</span>
                                )}
                              </div>

                              {/* Player Info */}
                              <div className="flex-1 min-w-0">
                                <div className="font-semibold truncate">@{player.username}</div>
                                {player.displayName && (
                                  <div className="text-xs text-muted-foreground truncate">{player.displayName}</div>
                                )}
                              </div>
                            </div>
                          ))
                        )}
                      </div>
                    )}
                  </div>

                  {/* Selected Player Card (Visual Verification) */}
                  {selectedPlayer && (
                    <Card className="p-3 bg-accent/50 border-primary/30">
                      <div className="flex items-center gap-3">
                        <div className="w-12 h-12 rounded-full bg-background flex items-center justify-center overflow-hidden flex-shrink-0 border">
                          {selectedPlayer.avatarUrl ? (
                            <img src={selectedPlayer.avatarUrl} alt={selectedPlayer.username} className="w-full h-full object-cover" />
                          ) : (
                            <span className="text-xl font-bold">{selectedPlayer.username?.charAt(0)?.toUpperCase()}</span>
                          )}
                        </div>
                        <div className="flex-1">
                          <div className="font-bold">@{selectedPlayer.username}</div>
                          {selectedPlayer.displayName && (
                            <div className="text-sm text-muted-foreground">{selectedPlayer.displayName}</div>
                          )}
                        </div>
                      </div>
                    </Card>
                  )}
                </div>
              ) : (
                /* Team Search and Selection */
                <div className="space-y-3">
                  <Label>Search Team</Label>
                  <div className="relative">
                    <Input
                      placeholder="Search by team name or Profile ID (e.g., #WOLV-01)"
                      value={teamSearchQuery}
                      onChange={(e) => {
                        setTeamSearchQuery(e.target.value);
                        setShowTeamSuggestions(true);
                        if (e.target.value.length < 2) setSelectedTeam(null);
                      }}
                      onFocus={() => setShowTeamSuggestions(true)}
                      data-testid="input-team-search"
                    />

                    {/* Team Suggestions Dropdown */}
                    {showTeamSuggestions && teamSearchQuery.length >= 2 && (
                      <div className="absolute z-50 w-full mt-1 bg-popover border border-border rounded-md shadow-lg max-h-56 overflow-y-auto">
                        {isSearchingTeams ? (
                          <div className="p-3 text-sm text-muted-foreground text-center">Searching...</div>
                        ) : teamSuggestions.length === 0 ? (
                          <div className="p-3 text-sm text-muted-foreground text-center">No teams found</div>
                        ) : (
                          teamSuggestions.map((team: any) => (
                            <div
                              key={team.id}
                              className="p-3 hover:bg-accent cursor-pointer flex items-center gap-3 border-b border-border last:border-b-0"
                              onClick={() => {
                                setSelectedTeam(team);
                                setTeamSearchQuery(team.name);
                                setShowTeamSuggestions(false);
                              }}
                            >
                              {/* Team Logo */}
                              <div className="w-10 h-10 rounded-full bg-muted flex items-center justify-center overflow-hidden flex-shrink-0">
                                {team.logoUrl ? (
                                  <img src={team.logoUrl} alt={team.name} className="w-full h-full object-cover" />
                                ) : (
                                  <span className="text-lg font-bold">{team.name.charAt(0)}</span>
                                )}
                              </div>

                              {/* Team Name and Profile ID */}
                              <div className="flex-1 min-w-0">
                                <div className="font-semibold truncate">{team.name}</div>
                                <div className="text-xs text-muted-foreground font-mono">{team.profileId || 'No ID'}</div>
                              </div>

                              {/* Captain Info */}
                              {team.captain && (
                                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                                  <div className="w-6 h-6 rounded-full bg-muted overflow-hidden flex-shrink-0">
                                    {team.captain.avatarUrl ? (
                                      <img src={team.captain.avatarUrl} alt={team.captain.username} className="w-full h-full object-cover" />
                                    ) : (
                                      <span className="flex items-center justify-center w-full h-full text-[10px]">{team.captain.username?.charAt(0)}</span>
                                    )}
                                  </div>
                                  <span className="truncate max-w-[80px]">@{team.captain.username}</span>
                                </div>
                              )}
                            </div>
                          ))
                        )}
                      </div>
                    )}
                  </div>

                  {/* Selected Team Card (Visual Verification) */}
                  {selectedTeam && (
                    <Card className="p-4 bg-accent/50 border-primary/30">
                      <div className="flex items-center gap-4">
                        {/* Team Logo */}
                        <div className="w-14 h-14 rounded-lg bg-background flex items-center justify-center overflow-hidden flex-shrink-0 border">
                          {selectedTeam.logoUrl ? (
                            <img src={selectedTeam.logoUrl} alt={selectedTeam.name} className="w-full h-full object-cover" />
                          ) : (
                            <span className="text-2xl font-bold">{selectedTeam.name.charAt(0)}</span>
                          )}
                        </div>

                        <div className="flex-1">
                          <div className="flex items-center gap-2">
                            <h4 className="font-bold text-lg">{selectedTeam.name}</h4>
                            <Badge variant="secondary" className="font-mono text-xs">{selectedTeam.profileId || 'No ID'}</Badge>
                          </div>
                          {selectedTeam.captain && (
                            <div className="flex items-center gap-2 text-sm text-muted-foreground mt-1">
                              <span>Captain:</span>
                              <div className="w-5 h-5 rounded-full bg-muted overflow-hidden">
                                {selectedTeam.captain.avatarUrl ? (
                                  <img src={selectedTeam.captain.avatarUrl} alt={selectedTeam.captain.username} className="w-full h-full object-cover" />
                                ) : (
                                  <span className="flex items-center justify-center w-full h-full text-[10px]">{selectedTeam.captain.username?.charAt(0)}</span>
                                )}
                              </div>
                              <span className="font-medium">@{selectedTeam.captain.username}</span>
                            </div>
                          )}
                        </div>

                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            setSelectedTeam(null);
                            setTeamSearchQuery('');
                          }}
                        >
                          Change
                        </Button>
                      </div>
                    </Card>
                  )}
                </div>
              )}

              {/* Achievement Selection */}
              <FormField
                control={form.control}
                name="achievementId"
                render={({ field }: any) => (
                  <FormItem>
                    <FormLabelComponent>Achievement</FormLabelComponent>
                    <Select value={field.value} onValueChange={field.onChange}>
                      <FormControl>
                        <SelectTrigger data-testid="select-achievement">
                          <SelectValue />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {predefinedAchievements.map(({ id, icon: IconComponent, color, title }) => {
                          return (
                            <SelectItem key={id} value={id}>
                              <div className="flex items-center gap-2">
                                <IconComponent className={`w-4 h-4 ${color}`} />
                                <span>{title || id.replace(/-/g, ' ')}</span>
                              </div>
                            </SelectItem>
                          );
                        })}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Custom Title for Editable Achievements */}
              {(() => {
                const selectedAchievement = predefinedAchievements.find(
                  a => a.id === form.watch("achievementId")
                );
                return selectedAchievement?.isEditable ? (
                  <FormField
                    control={form.control}
                    name="customTitle"
                    render={({ field }: any) => (
                      <FormItem>
                        <FormLabelComponent>Achievement Title</FormLabelComponent>
                        <FormControl>
                          <Input
                            placeholder="e.g., Top Scorer, Best Defender, Rising Star, or any custom name"
                            {...field}
                            data-testid="input-custom-achievement-title"
                          />
                        </FormControl>
                        <FormDescription>
                          Enter a custom title for this achievement
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                ) : null;
              })()}

              {/* Description */}
              <FormField
                control={form.control}
                name="description"
                render={({ field }: any) => (
                  <FormItem>
                    <FormLabelComponent>Description (Optional)</FormLabelComponent>
                    <FormControl>
                      <Input
                        placeholder="Why they earned this achievement"
                        {...field}
                        data-testid="input-achievement-description"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Reward - Only for individual */}
              {awardType === 'individual' && (
                <FormField
                  control={form.control}
                  name="reward"
                  render={({ field }: any) => (
                    <FormItem>
                      <FormLabelComponent>Reward</FormLabelComponent>
                      <FormControl>
                        <Input
                          placeholder="e.g., $500 Prize Pool, Trophy, In-game rewards"
                          {...field}
                          data-testid="input-achievement-reward"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              )}

              {/* Game */}
              <FormField
                control={form.control}
                name="game"
                render={({ field }: any) => (
                  <FormItem>
                    <FormLabelComponent>Game</FormLabelComponent>
                    <FormControl>
                      <Input
                        placeholder="e.g., Valorant, Counter-Strike 2, League of Legends"
                        {...field}
                        data-testid="input-achievement-game"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Region - Only for individual */}
              {awardType === 'individual' && (
                <FormField
                  control={form.control}
                  name="region"
                  render={({ field }: any) => (
                    <FormItem>
                      <FormLabelComponent>Region</FormLabelComponent>
                      <FormControl>
                        <Input
                          placeholder="e.g., NA, EU, APAC, Global"
                          {...field}
                          data-testid="input-achievement-region"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              )}

              <DialogFooter>
                <Button variant="outline" onClick={() => onOpenChange(false)}>
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={isPending || (awardType === 'team' && (awardTeamMutation.isPending || !selectedTeam))}
                  data-testid="button-submit-achievement"
                >
                  {(isPending || awardTeamMutation.isPending) ? "Awarding..." : "Award Achievement"}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </div>
      </DialogContent>
    </Dialog>
  );
}
