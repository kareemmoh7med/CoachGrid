export interface CfInfo { handle: string; rating?: number; maxRating?: number; rank?: string }
export interface CfProblem {
  contestId?: number; index: string; name: string; rating?: number; tags: string[]; solvedCount?: number;
}
export interface CfSubmission { creationTimeSeconds: number; verdict?: string; problem: CfProblem }
export interface CfRatingChange {
  contestId: number; contestName: string; ratingUpdateTimeSeconds: number; oldRating: number; newRating: number;
}
export interface UserData { info: CfInfo; status: CfSubmission[]; rating: CfRatingChange[] }
export interface Snapshot { savedAt: number; users: Record<string, UserData>; problems: CfProblem[] }

export type Source = "live" | "snapshot";
export interface TopicStat { topic: string; attempts: number; solved: number; failed: number; mastery: number }
export interface StudentSummary {
  handle: string; rating: number | null; maxRating: number | null; solved: number; solved30: number;
  lastActive: number | null; topics: TopicStat[]; weak: TopicStat[]; source: Source;
}
export interface PlanItem { problem: CfProblem; url: string; kind: "upsolve" | "new"; topic: string }
export interface TeamMember { handle: string; rating: number | null; topic: string; mastery: number | null }
export interface Team { id: number; members: TeamMember[]; total: number; reason: string }

export interface ClubResult {
  students: StudentSummary[]; invalid: string[]; failed: string[]; usingSnapshot: boolean; updatedAt: number;
}
export interface StudentDetail {
  summary: StudentSummary; weak3: TopicStat[]; history: { t: number; rating: number; contest: string }[];
  plan: PlanItem[]; source: Source;
}
export interface TeamsResult { teams: Team[]; reserve: string[]; club: ClubResult }
