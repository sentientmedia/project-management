-- AlterTable
ALTER TABLE "Task" ADD COLUMN     "estimatedDuration" INTEGER,
ADD COLUMN     "actualDuration" INTEGER,
ADD COLUMN     "interestLevel" INTEGER,
ADD COLUMN     "energyRequired" TEXT,
ADD COLUMN     "focusRequired" TEXT,
ADD COLUMN     "isBreakdownNeeded" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "parentTaskId" INTEGER,
ADD COLUMN     "motivationThreshold" INTEGER,
ADD COLUMN     "contextType" TEXT,
ADD COLUMN     "completionReward" TEXT;

-- CreateTable
CREATE TABLE "UserPersonalization" (
    "id" SERIAL NOT NULL,
    "userId" INTEGER NOT NULL,
    "mbtiType" TEXT,
    "peakProductivityHours" TEXT,
    "isNightOwl" BOOLEAN NOT NULL DEFAULT false,
    "isMorningPerson" BOOLEAN NOT NULL DEFAULT false,
    "preferredTaskView" TEXT,
    "enableQuickCapture" BOOLEAN NOT NULL DEFAULT true,
    "enableOverwhelmDetection" BOOLEAN NOT NULL DEFAULT true,
    "enableBodyDoubling" BOOLEAN NOT NULL DEFAULT false,
    "defaultPomodoroLength" INTEGER NOT NULL DEFAULT 25,
    "defaultBreakLength" INTEGER NOT NULL DEFAULT 5,
    "enableRewardSystem" BOOLEAN NOT NULL DEFAULT true,
    "enableMotivationTracking" BOOLEAN NOT NULL DEFAULT true,
    "reminderStyle" TEXT,
    "enableSoundReminders" BOOLEAN NOT NULL DEFAULT true,
    "muteHoursStart" INTEGER,
    "muteHoursEnd" INTEGER,
    "workHoursStart" INTEGER,
    "workHoursEnd" INTEGER,
    "contextSwitchWarningTime" INTEGER NOT NULL DEFAULT 15,
    "enableWorkLifeBalance" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "UserPersonalization_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MoodLog" (
    "id" SERIAL NOT NULL,
    "userId" INTEGER NOT NULL,
    "moodScore" INTEGER NOT NULL,
    "energyLevel" INTEGER NOT NULL,
    "stressLevel" INTEGER,
    "focusLevel" INTEGER,
    "notes" TEXT,
    "timestamp" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "MoodLog_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FocusSession" (
    "id" SERIAL NOT NULL,
    "userId" INTEGER NOT NULL,
    "startTime" TIMESTAMP(3) NOT NULL,
    "endTime" TIMESTAMP(3),
    "plannedDuration" INTEGER NOT NULL,
    "actualDuration" INTEGER,
    "sessionType" TEXT NOT NULL,
    "taskId" INTEGER,
    "wasInterrupted" BOOLEAN NOT NULL DEFAULT false,
    "distractions" INTEGER NOT NULL DEFAULT 0,
    "notes" TEXT,
    "productivityRating" INTEGER,

    CONSTRAINT "FocusSession_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TaskEngagement" (
    "id" SERIAL NOT NULL,
    "userId" INTEGER NOT NULL,
    "taskId" INTEGER NOT NULL,
    "viewedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "startedAt" TIMESTAMP(3),
    "completedAt" TIMESTAMP(3),
    "timeSpent" INTEGER NOT NULL DEFAULT 0,
    "postponeCount" INTEGER NOT NULL DEFAULT 0,
    "engagementScore" INTEGER,
    "difficultyRating" INTEGER,
    "wasRewarding" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "TaskEngagement_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BiorhythmData" (
    "id" SERIAL NOT NULL,
    "userId" INTEGER NOT NULL,
    "date" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "hourOfDay" INTEGER NOT NULL,
    "energyLevel" INTEGER NOT NULL,
    "focusLevel" INTEGER,
    "tasksCompleted" INTEGER NOT NULL DEFAULT 0,
    "activityType" TEXT,

    CONSTRAINT "BiorhythmData_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "UserPersonalization_userId_key" ON "UserPersonalization"("userId");

-- CreateIndex
CREATE INDEX "MoodLog_userId_timestamp_idx" ON "MoodLog"("userId", "timestamp");

-- CreateIndex
CREATE INDEX "FocusSession_userId_startTime_idx" ON "FocusSession"("userId", "startTime");

-- CreateIndex
CREATE INDEX "TaskEngagement_userId_taskId_idx" ON "TaskEngagement"("userId", "taskId");

-- CreateIndex
CREATE INDEX "TaskEngagement_userId_viewedAt_idx" ON "TaskEngagement"("userId", "viewedAt");

-- CreateIndex
CREATE INDEX "BiorhythmData_userId_date_idx" ON "BiorhythmData"("userId", "date");

-- CreateIndex
CREATE INDEX "BiorhythmData_userId_hourOfDay_idx" ON "BiorhythmData"("userId", "hourOfDay");

-- AddForeignKey
ALTER TABLE "UserPersonalization" ADD CONSTRAINT "UserPersonalization_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("userId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MoodLog" ADD CONSTRAINT "MoodLog_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("userId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FocusSession" ADD CONSTRAINT "FocusSession_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("userId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TaskEngagement" ADD CONSTRAINT "TaskEngagement_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("userId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TaskEngagement" ADD CONSTRAINT "TaskEngagement_taskId_fkey" FOREIGN KEY ("taskId") REFERENCES "Task"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BiorhythmData" ADD CONSTRAINT "BiorhythmData_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("userId") ON DELETE RESTRICT ON UPDATE CASCADE;
