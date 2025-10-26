# ADHD Companion App Transformation Guide

## Overview

This project has been transformed from a traditional project management app into an **ADHD Companion App** that helps neurodivergent users prioritize work and personal tasks using ADHD-friendly approaches and personalization factors.

## Table of Contents

1. [What's Been Implemented](#whats-been-implemented)
2. [Database Schema Changes](#database-schema-changes)
3. [Backend Architecture](#backend-architecture)
4. [Frontend API Integration](#frontend-api-integration)
5. [Key Features](#key-features)
6. [Next Steps](#next-steps)
7. [Usage Examples](#usage-examples)

---

## What's Been Implemented

### ✅ Completed

1. **Extended Database Schema** - Added 5 new models for ADHD-specific features
2. **Backend Controllers** - 5 new controllers with 30+ endpoints
3. **ADHD Prioritization Engine** - Intelligent task ranking algorithm
4. **Frontend API Client** - Complete TypeScript integration with React Query
5. **Route Registration** - All API endpoints configured and ready

### 🚧 Ready for Development

1. **UI Components** - Quick capture, mood tracking, focus timer components
2. **Dashboard Views** - ADHD-optimized task views and analytics
3. **Onboarding Flow** - Personalization setup for new users
4. **Mobile Optimization** - ADHD-friendly mobile interface

---

## Database Schema Changes

### New Models

#### 1. **UserPersonalization**
Stores user preferences and ADHD-specific settings.

**Key Fields:**
- `mbtiType` - Myers-Briggs personality type for customization
- `peakProductivityHours` - JSON array of best working hours
- `isNightOwl` / `isMorningPerson` - Biorhythm indicators
- `defaultPomodoroLength` - Customizable focus session length
- `enableQuickCapture` - Toggle for rapid task entry
- `enableOverwhelmDetection` - Automatic task breakdown suggestions
- `workHoursStart` / `workHoursEnd` - Work-life balance tracking

#### 2. **MoodLog**
Tracks mood, energy, stress, and focus levels over time.

**Key Fields:**
- `moodScore` - 1-10 scale
- `energyLevel` - 1-10 scale
- `stressLevel` - 1-10 scale (optional)
- `focusLevel` - 1-10 scale (optional)
- `notes` - Free-form text
- `timestamp` - When logged

#### 3. **FocusSession**
Records focus/work sessions (Pomodoro, deep work, etc.).

**Key Fields:**
- `startTime` / `endTime` - Session duration
- `plannedDuration` / `actualDuration` - Expected vs actual time
- `sessionType` - pomodoro, deep_work, quick_task, etc.
- `wasInterrupted` - Track interruptions
- `distractions` - Count of distractions
- `productivityRating` - 1-5 self-assessment

#### 4. **TaskEngagement**
Tracks how users interact with tasks for dopamine forecasting.

**Key Fields:**
- `viewedAt` / `startedAt` / `completedAt` - Task lifecycle
- `timeSpent` - Actual time in seconds
- `postponeCount` - How many times delayed
- `engagementScore` - 1-5 interest level
- `difficultyRating` - 1-5 perceived difficulty
- `wasRewarding` - Post-completion feedback

#### 5. **BiorhythmData**
Captures hourly productivity patterns.

**Key Fields:**
- `date` / `hourOfDay` - Temporal data
- `energyLevel` / `focusLevel` - Hourly metrics
- `tasksCompleted` - Productivity tracking
- `activityType` - work, personal, break, etc.

### Extended Task Model

Added ADHD-specific fields to existing Task model:

```typescript
// ADHD-specific task fields
estimatedDuration: number (minutes)
actualDuration: number (minutes)
interestLevel: 1-5 scale (dopamine forecasting)
energyRequired: "low" | "medium" | "high"
focusRequired: "low" | "medium" | "high"
isBreakdownNeeded: boolean
parentTaskId: number (for subtasks)
motivationThreshold: 1-5 scale
contextType: "work" | "personal" | "health" | etc.
completionReward: string (custom reward text)
```

---

## Backend Architecture

### Controllers

Located in `server/src/controllers/`:

1. **moodController.ts**
   - `getMoodLogs` - Retrieve mood history
   - `createMoodLog` - Log current mood/energy
   - `getMoodStats` - Calculate averages and trends
   - `deleteMoodLog` - Remove entry

2. **personalizationController.ts**
   - `getPersonalization` - Get user settings
   - `upsertPersonalization` - Create/update preferences
   - `updatePersonalizationField` - Partial update
   - `getMBTIRecommendations` - Personality-based suggestions
   - `initializePersonalization` - Setup for new users

3. **focusSessionController.ts**
   - `getFocusSessions` - Session history
   - `startFocusSession` - Begin new session
   - `endFocusSession` - Complete session with metrics
   - `getActiveSession` - Check for ongoing session
   - `getFocusStats` - Session analytics
   - `updateFocusSession` - Modify session details

4. **taskEngagementController.ts**
   - `trackTaskView` - Log when task is viewed
   - `trackTaskStart` - Mark task as started
   - `trackTaskCompletion` - Record completion with feedback
   - `trackTaskPostpone` - Increment postpone counter
   - `getTaskEngagementAnalytics` - User patterns
   - `getDopamineForecast` - Predict task reward potential

5. **biorhythmController.ts**
   - `logBiorhythmData` - Record hourly metrics
   - `getBiorhythmPatterns` - Identify peak hours
   - `getTimeBasedRecommendations` - Suggest tasks for current time
   - `updatePersonalizationFromBiorhythm` - Auto-update settings
   - `getBiorhythmData` - Retrieve historical data

### Services

#### ADHD Prioritization Engine
`server/src/services/adhdPrioritizationEngine.ts`

**Core Algorithm:**

The engine calculates an ADHD-optimized priority score (0-100) using 6 factors:

1. **Urgency Score (20%)** - Traditional priority + due date
2. **Energy Match Score (25%)** - Current energy vs. task requirements
3. **Interest Score (20%)** - Intrinsic motivation + custom rewards
4. **Dopamine Score (15%)** - Predicted satisfaction from completion
5. **Time Availability Score (10%)** - Task duration vs. time of day
6. **Momentum Score (10%)** - Similarity to recently completed tasks

**Key Methods:**

- `prioritizeTasks(tasks, userId, userState)` - Returns sorted array of tasks
- `detectOverwhelm(task)` - Identifies tasks needing breakdown

**Overwhelm Detection:**

Flags tasks as overwhelming based on:
- Duration > 2 hours
- Low interest + high difficulty
- High motivation threshold
- Manual `isBreakdownNeeded` flag

### Routes

Located in `server/src/routes/`:

```
/mood
  GET    /:userId              - Get mood logs
  POST   /                     - Create mood log
  GET    /:userId/stats        - Get mood statistics
  DELETE /:id                  - Delete mood log

/personalization
  GET    /:userId                        - Get settings
  PUT    /:userId                        - Update settings
  PATCH  /:userId                        - Partial update
  GET    /:userId/mbti-recommendations   - MBTI-based tips
  POST   /initialize                     - Initialize new user

/focus-sessions
  GET    /:userId              - Get session history
  POST   /start                - Start new session
  PUT    /:sessionId/end       - End session
  GET    /:userId/active       - Get active session
  GET    /:userId/stats        - Session analytics
  PATCH  /:sessionId           - Update session

/task-engagement
  POST   /view                                      - Track view
  PUT    /:engagementId/start                      - Track start
  PUT    /:engagementId/complete                   - Track completion
  POST   /postpone                                 - Track postpone
  GET    /:userId/analytics                        - Get analytics
  GET    /:userId/task/:taskId/dopamine-forecast   - Forecast reward

/biorhythm
  POST   /                              - Log data
  GET    /:userId/patterns              - Get patterns
  GET    /:userId/recommendations       - Time-based suggestions
  POST   /:userId/update-personalization - Auto-update settings
  GET    /:userId                       - Get historical data

/tasks (extended)
  POST   /user/:userId/prioritized      - Get ADHD-prioritized tasks
  GET    /user/:userId/next-best        - Get next recommended task
```

---

## Frontend API Integration

### TypeScript Interfaces

All ADHD features have complete TypeScript definitions in `client/src/state/api.ts`:

- `MoodLog`
- `UserPersonalization`
- `FocusSession`
- `PrioritizedTask`
- Extended `Task` interface with ADHD fields

### React Query Hooks

Available hooks (auto-generated from RTK Query):

**Mood Tracking:**
- `useGetMoodLogsQuery(userId, limit?)`
- `useCreateMoodLogMutation()`
- `useGetMoodStatsQuery(userId, days?)`

**Personalization:**
- `useGetPersonalizationQuery(userId)`
- `useUpdatePersonalizationMutation()`
- `useGetMBTIRecommendationsQuery(userId)`

**Focus Sessions:**
- `useGetFocusSessionsQuery(userId, limit?)`
- `useStartFocusSessionMutation()`
- `useEndFocusSessionMutation()`
- `useGetActiveSessionQuery(userId)`

**Task Prioritization:**
- `useGetPrioritizedTasksMutation()` - Get all tasks with ADHD scores
- `useGetNextBestTaskQuery(userId)` - Get single best task recommendation

**Engagement & Biorhythm:**
- `useTrackTaskViewMutation()`
- `useGetDopamineForecastQuery(userId, taskId)`
- `useGetBiorhythmPatternsQuery(userId, days?)`
- `useGetTimeBasedRecommendationsQuery(userId)`

---

## Key Features

### 1. ADHD-Optimized Task Prioritization

Instead of just urgency and importance, tasks are ranked by:

- **Energy matching** - Suggests tasks that fit your current energy level
- **Interest-based prioritization** - Factors in intrinsic motivation
- **Dopamine forecasting** - Predicts which tasks will feel rewarding
- **Time blindness accommodation** - Considers time of day and biorhythm
- **Momentum building** - Recommends similar tasks to recently completed ones

**Usage:**
```typescript
// Get all tasks prioritized
const [getPrioritized] = useGetPrioritizedTasksMutation();
const result = await getPrioritized({
  userId: 1,
  moodScore: 7,
  energyLevel: 6,
  focusLevel: 8
});

// Get single best task
const { data } = useGetNextBestTaskQuery(userId);
console.log(data.task); // Top recommended task
console.log(data.alternatives); // 3 backup options
```

### 2. Overwhelm Detection & Task Breakdown

Automatically identifies overwhelming tasks and suggests breakdown:

**Detection triggers:**
- Tasks > 2 hours duration
- Low interest + high difficulty
- High motivation threshold
- Manually flagged tasks

**Usage:**
```typescript
const { data } = useGetNextBestTaskQuery(userId);
if (data.overwhelmAnalysis.isOverwhelming) {
  console.log(data.overwhelmAnalysis.reasons);
  console.log(data.overwhelmAnalysis.suggestions);
  // Show breakdown UI
}
```

### 3. Mood & Energy Tracking

Track daily mood and energy to:
- Correlate with productivity
- Identify patterns
- Adjust task recommendations

**Usage:**
```typescript
const [createMoodLog] = useCreateMoodLogMutation();
await createMoodLog({
  userId: 1,
  moodScore: 7,
  energyLevel: 6,
  stressLevel: 4,
  focusLevel: 8,
  notes: "Slept well, ready to work!"
});

// View trends
const { data: stats } = useGetMoodStatsQuery({ userId: 1, days: 7 });
console.log(stats.averageMood); // 6.8
console.log(stats.averageEnergy); // 7.2
```

### 4. Focus Sessions (Pomodoro+)

Enhanced Pomodoro with ADHD adaptations:
- Flexible intervals (not rigid 25/5)
- Interruption tracking
- Productivity self-rating
- Task linking

**Usage:**
```typescript
// Start session
const [startSession] = useStartFocusSessionMutation();
const session = await startSession({
  userId: 1,
  plannedDuration: 25,
  sessionType: "pomodoro",
  taskId: 42
});

// End session
const [endSession] = useEndFocusSessionMutation();
await endSession({
  sessionId: session.id,
  wasInterrupted: false,
  distractions: 2,
  productivityRating: 4
});
```

### 5. Biorhythm Pattern Recognition

Learns your peak productivity hours:
- Tracks energy by hour
- Identifies morning/night owl patterns
- Suggests optimal task scheduling

**Usage:**
```typescript
const { data: patterns } = useGetBiorhythmPatternsQuery({
  userId: 1,
  days: 30
});

console.log(patterns.peakProductivityHours); // [9, 10, 11, 14]
console.log(patterns.isMorningPerson); // true
console.log(patterns.isNightOwl); // false

// Get current recommendations
const { data: recs } = useGetTimeBasedRecommendationsQuery(userId);
console.log(recs.energyLevel); // "high"
console.log(recs.recommendedTasks); // Tasks matching current energy
```

### 6. Myers-Briggs Personalization

Customizes interface and suggestions based on MBTI type:

**Personality-based adaptations:**
- **J vs P** - Structured vs flexible planning
- **T vs F** - Analytical vs encouraging feedback
- **I vs E** - Solo vs collaborative features
- **S vs N** - Detailed vs big-picture task views

**Usage:**
```typescript
// Set MBTI type
const [updatePersonalization] = useUpdatePersonalizationMutation();
await updatePersonalization({
  userId: 1,
  data: { mbtiType: "INTJ" }
});

// Get recommendations
const { data: recs } = useGetMBTIRecommendationsQuery(userId);
console.log(recs.recommendations.taskView); // "timeline"
console.log(recs.recommendations.planningStyle); // "structured"
console.log(recs.recommendations.tip); // Personalized tip
```

### 7. Dopamine Forecasting

Predicts how rewarding a task will feel:

**Based on:**
- Task interest level
- Historical engagement with similar tasks
- Custom rewards
- Task difficulty vs capability

**Usage:**
```typescript
const { data: forecast } = useGetDopamineForecastQuery({
  userId: 1,
  taskId: 42
});

console.log(forecast.dopamineScore); // 7.5 out of 10
console.log(forecast.confidence); // "high"
console.log(forecast.recommendation);
// "High dopamine potential! Good time to tackle this task."
```

---

## Next Steps

### Immediate Development Tasks

1. **Create UI Components** (client/src/components/adhd/):
   - `QuickCapture.tsx` - Rapid task entry modal
   - `MoodTracker.tsx` - Visual mood/energy slider
   - `FocusTimer.tsx` - ADHD-friendly Pomodoro
   - `TaskCardADHD.tsx` - Task card with visual priority indicators
   - `NextBestTask.tsx` - "What should I work on now?" widget
   - `OverwhelmAlert.tsx` - Task breakdown suggestions
   - `BiorhythmChart.tsx` - Energy patterns visualization

2. **Build Dashboard Pages** (client/src/app/):
   - `/adhd-dashboard` - Main ADHD companion view
   - `/mood-insights` - Mood tracking analytics
   - `/focus-stats` - Session history and patterns
   - `/personalization` - Settings and preferences
   - `/biorhythm` - Energy pattern visualization

3. **Enhance Existing Views**:
   - Update `TaskCard` to show ADHD score
   - Add mood quick-entry to navbar
   - Show active focus session in header
   - Display "Next Best Task" on home page

4. **Database Migration**:
   - Run migration: `server/prisma/migrations/add_adhd_features/migration.sql`
   - Or regenerate: `npx prisma migrate dev --name add_adhd_features`
   - Seed sample ADHD data

5. **Onboarding Flow**:
   - MBTI assessment
   - Initial mood check-in
   - Personalization wizard
   - Tutorial for ADHD features

### Future Enhancements

- **Machine Learning**: Improve dopamine forecasting with ML
- **Gamification**: Streaks, achievements, progress visualization
- **Social Features**: Optional body doubling (virtual co-working)
- **Mobile App**: React Native version with notifications
- **Integrations**: Calendar sync, Habit tracking, Weather impact
- **Voice Input**: Quick capture via voice commands
- **Dark Mode**: ADHD-friendly color schemes
- **Accessibility**: Screen reader optimization, keyboard shortcuts

---

## Usage Examples

### Example 1: Starting Your Day

```typescript
// 1. Log morning mood
await createMoodLog({
  userId: 1,
  moodScore: 7,
  energyLevel: 8,
  focusLevel: 7,
  notes: "Good night's sleep, feeling motivated"
});

// 2. Get your next best task
const { data } = useGetNextBestTaskQuery(1);

console.log(data.task.title); // "Write documentation"
console.log(data.task.adhdScore); // 87
console.log(data.task.recommendation);
// "Perfect match! Great time to tackle this."

// 3. Start a focus session
const session = await startFocusSession({
  userId: 1,
  plannedDuration: 25,
  sessionType: "pomodoro",
  taskId: data.task.id
});

// 4. Work on task...

// 5. End session and rate
await endFocusSession({
  sessionId: session.id,
  wasInterrupted: false,
  distractions: 1,
  productivityRating: 5
});
```

### Example 2: Feeling Overwhelmed

```typescript
// Get tasks prioritized
const { tasks } = await getPrioritizedTasks({
  userId: 1,
  energyLevel: 4 // Low energy
});

// Check top task for overwhelm
const topTask = tasks[0];
if (topTask.overwhelmAnalysis.isOverwhelming) {
  console.log(topTask.overwhelmAnalysis.reasons);
  // ["Task duration is very long (over 2 hours)",
  //  "Low interest combined with high demands"]

  console.log(topTask.overwhelmAnalysis.suggestions);
  // ["Break this into smaller 30-45 minute chunks",
  //  "Add a reward, or pair with a more interesting task"]

  // Show breakdown UI
  // Create subtasks...
}
```

### Example 3: Analyzing Patterns

```typescript
// Check biorhythm patterns
const { data: patterns } = useGetBiorhythmPatternsQuery({
  userId: 1,
  days: 30
});

console.log("Peak hours:", patterns.peakProductivityHours);
console.log("You are a:", patterns.isMorningPerson ? "morning person" : "night owl");

// Get time-based recommendations for right now
const { data: recs } = useGetTimeBasedRecommendationsQuery(1);
console.log("Current energy level:", recs.energyLevel); // "high"
console.log("Suggested task types:", recs.suggestedTaskTypes);
// ["High focus tasks", "Complex problem-solving", "Creative work"]

// Auto-update personalization based on patterns
await updatePersonalizationFromBiorhythm(1);
```

---

## Database Migration

To apply the schema changes:

```bash
cd server

# Option 1: Run the migration file directly
# (if you have a running PostgreSQL instance)
psql -U your_username -d your_database -f prisma/migrations/add_adhd_features/migration.sql

# Option 2: Use Prisma migrate (recommended)
npx prisma migrate dev --name add_adhd_features

# Generate Prisma client
npx prisma generate

# Restart the server
npm run dev
```

---

## Architecture Diagram

```
┌─────────────────────────────────────────────────────────┐
│                    Frontend (Next.js)                    │
│                                                          │
│  ┌────────────────┐  ┌─────────────────────────────┐   │
│  │  UI Components │  │   Redux Toolkit Query API   │   │
│  │                │  │                             │   │
│  │ • QuickCapture │  │ • useGetPrioritizedTasks()  │   │
│  │ • MoodTracker  │  │ • useCreateMoodLog()        │   │
│  │ • FocusTimer   │  │ • useStartFocusSession()    │   │
│  │ • TaskCardADHD │  │ • useGetNextBestTask()      │   │
│  └────────────────┘  └─────────────────────────────┘   │
└─────────────────────────────────────────────────────────┘
                           ↕ HTTP/REST
┌─────────────────────────────────────────────────────────┐
│             Backend (Node.js + Express)                  │
│                                                          │
│  ┌────────────────┐  ┌─────────────────────────────┐   │
│  │   Controllers  │  │        Services             │   │
│  │                │  │                             │   │
│  │ • moodCtrl     │←─│ • adhdPrioritization        │   │
│  │ • personalCtrl │  │   Engine                    │   │
│  │ • focusCtrl    │  │                             │   │
│  │ • engageCtrl   │  │ • calculateUrgencyScore()   │   │
│  │ • biorhythmCtrl│  │ • calculateEnergyMatch()    │   │
│  └────────────────┘  │ • calculateDopamineScore()  │   │
│                      │ • detectOverwhelm()         │   │
│                      └─────────────────────────────┘   │
└─────────────────────────────────────────────────────────┘
                           ↕ Prisma ORM
┌─────────────────────────────────────────────────────────┐
│                Database (PostgreSQL)                     │
│                                                          │
│  Original Tables:          New ADHD Tables:             │
│  • User                    • UserPersonalization         │
│  • Task (extended)         • MoodLog                     │
│  • Project                 • FocusSession                │
│  • Team                    • TaskEngagement              │
│  • Comment                 • BiorhythmData               │
│  • Attachment                                            │
└─────────────────────────────────────────────────────────┘
```

---

## API Endpoint Summary

| Endpoint                                    | Method | Purpose                          |
|---------------------------------------------|--------|----------------------------------|
| `/mood/:userId`                             | GET    | Get mood logs                    |
| `/mood`                                     | POST   | Create mood log                  |
| `/mood/:userId/stats`                       | GET    | Mood statistics                  |
| `/personalization/:userId`                  | GET    | Get user settings                |
| `/personalization/:userId`                  | PUT    | Update settings                  |
| `/personalization/:userId/mbti-recommendations` | GET | MBTI-based tips             |
| `/focus-sessions/:userId`                   | GET    | Session history                  |
| `/focus-sessions/start`                     | POST   | Start session                    |
| `/focus-sessions/:id/end`                   | PUT    | End session                      |
| `/focus-sessions/:userId/active`            | GET    | Get active session               |
| `/tasks/user/:userId/prioritized`           | POST   | Get ADHD-prioritized tasks       |
| `/tasks/user/:userId/next-best`             | GET    | Get next best task               |
| `/task-engagement/view`                     | POST   | Track task view                  |
| `/task-engagement/:userId/task/:taskId/dopamine-forecast` | GET | Dopamine forecast |
| `/biorhythm/:userId/patterns`               | GET    | Biorhythm patterns               |
| `/biorhythm/:userId/recommendations`        | GET    | Time-based task suggestions      |

---

## Contributing

When adding new ADHD features:

1. **Database**: Update `schema.prisma` and create migration
2. **Backend**: Add controller in `server/src/controllers/`
3. **Routes**: Register routes in `server/src/routes/`
4. **Server**: Import routes in `server/src/index.ts`
5. **Frontend Types**: Add interfaces to `client/src/state/api.ts`
6. **Frontend Hooks**: Add RTK Query endpoints
7. **UI Components**: Create React components in `client/src/components/adhd/`

---

## Resources

- [ADHD & Task Management Research](https://add.org/)
- [Dopamine and ADHD](https://www.additudemag.com/adhd-dopamine-understanding-the-connection/)
- [Executive Function Strategies](https://chadd.org/about-adhd/executive-function-skills/)
- [Time Blindness in ADHD](https://www.verywellmind.com/time-blindness-in-adhd-5323423)
- [Biorhythms and Productivity](https://www.psychologytoday.com/us/blog/the-athletes-way/201411/alpha-brain-waves-boost-creativity-and-reduce-depression)

---

## License

Same as the original project - see LICENSE file.

---

## Support

For questions about the ADHD transformation:
- Check the [Discord community](https://discord.com/channels/1070200085440376872/1082900634442940416/threads/1282730219488280576)
- Open an issue on GitHub
- Refer to this documentation

---

**Last Updated**: 2025-10-26
**Version**: 1.0.0
**Status**: Backend Complete, Frontend Ready for Development
