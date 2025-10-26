import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";
import { fetchAuthSession, getCurrentUser } from "aws-amplify/auth";

export interface Project {
  id: number;
  name: string;
  description?: string;
  startDate?: string;
  endDate?: string;
}

export enum Priority {
  Urgent = "Urgent",
  High = "High",
  Medium = "Medium",
  Low = "Low",
  Backlog = "Backlog",
}

export enum Status {
  ToDo = "To Do",
  WorkInProgress = "Work In Progress",
  UnderReview = "Under Review",
  Completed = "Completed",
}

export interface User {
  userId?: number;
  username: string;
  email: string;
  profilePictureUrl?: string;
  cognitoId?: string;
  teamId?: number;
}

export interface Attachment {
  id: number;
  fileURL: string;
  fileName: string;
  taskId: number;
  uploadedById: number;
}

export interface Task {
  id: number;
  title: string;
  description?: string;
  status?: Status;
  priority?: Priority;
  tags?: string;
  startDate?: string;
  dueDate?: string;
  points?: number;
  projectId: number;
  authorUserId?: number;
  assignedUserId?: number;

  // ADHD-specific fields
  estimatedDuration?: number;
  actualDuration?: number;
  interestLevel?: number;
  energyRequired?: "low" | "medium" | "high";
  focusRequired?: "low" | "medium" | "high";
  isBreakdownNeeded?: boolean;
  parentTaskId?: number;
  motivationThreshold?: number;
  contextType?: string;
  completionReward?: string;

  author?: User;
  assignee?: User;
  comments?: Comment[];
  attachments?: Attachment[];
}

export interface SearchResults {
  tasks?: Task[];
  projects?: Project[];
  users?: User[];
}

export interface Team {
  teamId: number;
  teamName: string;
  productOwnerUserId?: number;
  projectManagerUserId?: number;
}

// ADHD Companion Interfaces

export interface MoodLog {
  id: number;
  userId: number;
  moodScore: number;
  energyLevel: number;
  stressLevel?: number;
  focusLevel?: number;
  notes?: string;
  timestamp: string;
}

export interface UserPersonalization {
  id: number;
  userId: number;
  mbtiType?: string;
  peakProductivityHours?: string;
  isNightOwl: boolean;
  isMorningPerson: boolean;
  preferredTaskView?: string;
  enableQuickCapture: boolean;
  enableOverwhelmDetection: boolean;
  enableBodyDoubling: boolean;
  defaultPomodoroLength: number;
  defaultBreakLength: number;
  enableRewardSystem: boolean;
  enableMotivationTracking: boolean;
  reminderStyle?: string;
  enableSoundReminders: boolean;
  muteHoursStart?: number;
  muteHoursEnd?: number;
  workHoursStart?: number;
  workHoursEnd?: number;
  contextSwitchWarningTime: number;
  enableWorkLifeBalance: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface FocusSession {
  id: number;
  userId: number;
  startTime: string;
  endTime?: string;
  plannedDuration: number;
  actualDuration?: number;
  sessionType: string;
  taskId?: number;
  wasInterrupted: boolean;
  distractions: number;
  notes?: string;
  productivityRating?: number;
}

export interface PrioritizedTask extends Task {
  adhdScore: number;
  scoreBreakdown: {
    urgencyScore: number;
    energyMatchScore: number;
    interestScore: number;
    dopamineScore: number;
    timeAvailabilityScore: number;
    momentumScore: number;
  };
  recommendation: string;
  overwhelmAnalysis?: {
    isOverwhelming: boolean;
    reasons: string[];
    suggestions: string[];
  };
}

export const api = createApi({
  baseQuery: fetchBaseQuery({
    baseUrl: process.env.NEXT_PUBLIC_API_BASE_URL,
    prepareHeaders: async (headers) => {
      const session = await fetchAuthSession();
      const { accessToken } = session.tokens ?? {};
      if (accessToken) {
        headers.set("Authorization", `Bearer ${accessToken}`);
      }
      return headers;
    },
  }),
  reducerPath: "api",
  tagTypes: ["Projects", "Tasks", "Users", "Teams", "MoodLogs", "Personalization", "FocusSessions"],
  endpoints: (build) => ({
    getAuthUser: build.query({
      queryFn: async (_, _queryApi, _extraoptions, fetchWithBQ) => {
        try {
          const user = await getCurrentUser();
          const session = await fetchAuthSession();
          if (!session) throw new Error("No session found");
          const { userSub } = session;
          const { accessToken } = session.tokens ?? {};

          const userDetailsResponse = await fetchWithBQ(`users/${userSub}`);
          const userDetails = userDetailsResponse.data as User;

          return { data: { user, userSub, userDetails } };
        } catch (error: any) {
          return { error: error.message || "Could not fetch user data" };
        }
      },
    }),
    getProjects: build.query<Project[], void>({
      query: () => "projects",
      providesTags: ["Projects"],
    }),
    createProject: build.mutation<Project, Partial<Project>>({
      query: (project) => ({
        url: "projects",
        method: "POST",
        body: project,
      }),
      invalidatesTags: ["Projects"],
    }),
    getTasks: build.query<Task[], { projectId: number }>({
      query: ({ projectId }) => `tasks?projectId=${projectId}`,
      providesTags: (result) =>
        result
          ? result.map(({ id }) => ({ type: "Tasks" as const, id }))
          : [{ type: "Tasks" as const }],
    }),
    getTasksByUser: build.query<Task[], number>({
      query: (userId) => `tasks/user/${userId}`,
      providesTags: (result, error, userId) =>
        result
          ? result.map(({ id }) => ({ type: "Tasks", id }))
          : [{ type: "Tasks", id: userId }],
    }),
    createTask: build.mutation<Task, Partial<Task>>({
      query: (task) => ({
        url: "tasks",
        method: "POST",
        body: task,
      }),
      invalidatesTags: ["Tasks"],
    }),
    updateTaskStatus: build.mutation<Task, { taskId: number; status: string }>({
      query: ({ taskId, status }) => ({
        url: `tasks/${taskId}/status`,
        method: "PATCH",
        body: { status },
      }),
      invalidatesTags: (result, error, { taskId }) => [
        { type: "Tasks", id: taskId },
      ],
    }),
    getUsers: build.query<User[], void>({
      query: () => "users",
      providesTags: ["Users"],
    }),
    getTeams: build.query<Team[], void>({
      query: () => "teams",
      providesTags: ["Teams"],
    }),
    search: build.query<SearchResults, string>({
      query: (query) => `search?query=${query}`,
    }),

    // ADHD Companion Endpoints

    // Mood Tracking
    getMoodLogs: build.query<MoodLog[], { userId: number; limit?: number }>({
      query: ({ userId, limit }) =>
        `mood/${userId}${limit ? `?limit=${limit}` : ""}`,
      providesTags: ["MoodLogs"],
    }),
    createMoodLog: build.mutation<
      MoodLog,
      {
        userId: number;
        moodScore: number;
        energyLevel: number;
        stressLevel?: number;
        focusLevel?: number;
        notes?: string;
      }
    >({
      query: (moodLog) => ({
        url: "mood",
        method: "POST",
        body: moodLog,
      }),
      invalidatesTags: ["MoodLogs"],
    }),
    getMoodStats: build.query<any, { userId: number; days?: number }>({
      query: ({ userId, days }) =>
        `mood/${userId}/stats${days ? `?days=${days}` : ""}`,
    }),

    // Personalization
    getPersonalization: build.query<UserPersonalization, number>({
      query: (userId) => `personalization/${userId}`,
      providesTags: ["Personalization"],
    }),
    updatePersonalization: build.mutation<
      UserPersonalization,
      { userId: number; data: Partial<UserPersonalization> }
    >({
      query: ({ userId, data }) => ({
        url: `personalization/${userId}`,
        method: "PUT",
        body: data,
      }),
      invalidatesTags: ["Personalization"],
    }),
    getMBTIRecommendations: build.query<any, number>({
      query: (userId) => `personalization/${userId}/mbti-recommendations`,
    }),

    // Focus Sessions
    getFocusSessions: build.query<FocusSession[], { userId: number; limit?: number }>({
      query: ({ userId, limit }) =>
        `focus-sessions/${userId}${limit ? `?limit=${limit}` : ""}`,
      providesTags: ["FocusSessions"],
    }),
    startFocusSession: build.mutation<
      FocusSession,
      {
        userId: number;
        plannedDuration: number;
        sessionType: string;
        taskId?: number;
      }
    >({
      query: (session) => ({
        url: "focus-sessions/start",
        method: "POST",
        body: session,
      }),
      invalidatesTags: ["FocusSessions"],
    }),
    endFocusSession: build.mutation<
      FocusSession,
      {
        sessionId: number;
        wasInterrupted?: boolean;
        distractions?: number;
        notes?: string;
        productivityRating?: number;
      }
    >({
      query: ({ sessionId, ...data }) => ({
        url: `focus-sessions/${sessionId}/end`,
        method: "PUT",
        body: data,
      }),
      invalidatesTags: ["FocusSessions"],
    }),
    getActiveSession: build.query<{ active: boolean; session: FocusSession | null }, number>({
      query: (userId) => `focus-sessions/${userId}/active`,
      providesTags: ["FocusSessions"],
    }),

    // ADHD-Optimized Task Prioritization
    getPrioritizedTasks: build.mutation<
      { tasks: PrioritizedTask[]; userState: any; message: string },
      {
        userId: number;
        moodScore?: number;
        energyLevel?: number;
        focusLevel?: number;
      }
    >({
      query: ({ userId, ...body }) => ({
        url: `tasks/user/${userId}/prioritized`,
        method: "POST",
        body,
      }),
    }),
    getNextBestTask: build.query<
      {
        task: PrioritizedTask | null;
        overwhelmAnalysis: any;
        alternatives: PrioritizedTask[];
        userState: any;
      },
      number
    >({
      query: (userId) => `tasks/user/${userId}/next-best`,
    }),

    // Task Engagement
    trackTaskView: build.mutation<any, { userId: number; taskId: number }>({
      query: (data) => ({
        url: "task-engagement/view",
        method: "POST",
        body: data,
      }),
    }),
    getDopamineForecast: build.query<any, { userId: number; taskId: number }>({
      query: ({ userId, taskId }) =>
        `task-engagement/${userId}/task/${taskId}/dopamine-forecast`,
    }),

    // Biorhythm
    getBiorhythmPatterns: build.query<any, { userId: number; days?: number }>({
      query: ({ userId, days }) =>
        `biorhythm/${userId}/patterns${days ? `?days=${days}` : ""}`,
    }),
    getTimeBasedRecommendations: build.query<any, number>({
      query: (userId) => `biorhythm/${userId}/recommendations`,
    }),
  }),
});

export const {
  useGetProjectsQuery,
  useCreateProjectMutation,
  useGetTasksQuery,
  useCreateTaskMutation,
  useUpdateTaskStatusMutation,
  useSearchQuery,
  useGetUsersQuery,
  useGetTeamsQuery,
  useGetTasksByUserQuery,
  useGetAuthUserQuery,
  // ADHD Companion Hooks
  useGetMoodLogsQuery,
  useCreateMoodLogMutation,
  useGetMoodStatsQuery,
  useGetPersonalizationQuery,
  useUpdatePersonalizationMutation,
  useGetMBTIRecommendationsQuery,
  useGetFocusSessionsQuery,
  useStartFocusSessionMutation,
  useEndFocusSessionMutation,
  useGetActiveSessionQuery,
  useGetPrioritizedTasksMutation,
  useGetNextBestTaskQuery,
  useTrackTaskViewMutation,
  useGetDopamineForecastQuery,
  useGetBiorhythmPatternsQuery,
  useGetTimeBasedRecommendationsQuery,
} = api;
