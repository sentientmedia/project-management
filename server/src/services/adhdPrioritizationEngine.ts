import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

interface Task {
  id: number;
  title: string;
  priority?: string | null;
  dueDate?: Date | null;
  estimatedDuration?: number | null;
  interestLevel?: number | null;
  energyRequired?: string | null;
  focusRequired?: string | null;
  motivationThreshold?: number | null;
  contextType?: string | null;
  completionReward?: string | null;
}

interface UserState {
  currentMood: number; // 1-10
  currentEnergy: number; // 1-10
  currentFocus: number; // 1-10
  peakProductivityHours: number[];
  currentHour: number;
}

interface PrioritizedTask extends Task {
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
}

/**
 * ADHD-Optimized Task Prioritization Engine
 *
 * This engine considers multiple factors beyond traditional urgency/importance:
 * - Current mood and energy levels
 * - Interest/dopamine potential
 * - Time of day and biorhythm patterns
 * - Task breakdown needs (overwhelm prevention)
 * - Energy and focus requirements vs. current capacity
 */
export class ADHDPrioritizationEngine {
  /**
   * Calculate urgency score (0-100)
   * Considers due date and traditional priority
   */
  private calculateUrgencyScore(task: Task): number {
    let score = 0;

    // Traditional priority
    if (task.priority === "Urgent") score += 40;
    else if (task.priority === "High") score += 30;
    else if (task.priority === "Medium") score += 20;
    else if (task.priority === "Low") score += 10;

    // Due date proximity
    if (task.dueDate) {
      const daysUntilDue = Math.ceil(
        (new Date(task.dueDate).getTime() - new Date().getTime()) /
          (1000 * 60 * 60 * 24)
      );

      if (daysUntilDue < 0) score += 60; // Overdue
      else if (daysUntilDue === 0) score += 50; // Due today
      else if (daysUntilDue === 1) score += 40; // Due tomorrow
      else if (daysUntilDue <= 3) score += 30; // Due this week
      else if (daysUntilDue <= 7) score += 20;
      else score += 10;
    }

    return Math.min(100, score);
  }

  /**
   * Calculate energy match score (0-100)
   * How well does current energy match task requirements?
   */
  private calculateEnergyMatchScore(
    task: Task,
    userState: UserState
  ): number {
    if (!task.energyRequired) return 50; // Neutral if not specified

    const energyMap: { [key: string]: number } = {
      low: 3,
      medium: 6,
      high: 9,
    };

    const requiredEnergy = energyMap[task.energyRequired] || 5;
    const currentEnergy = userState.currentEnergy;

    // Perfect match gets highest score
    // Under-energized for task gets lower score
    // Over-energized (wasting high energy on low-energy task) gets medium score

    if (Math.abs(currentEnergy - requiredEnergy) <= 2) {
      return 100; // Good match
    } else if (currentEnergy < requiredEnergy) {
      // Not enough energy for this task
      return Math.max(0, 50 - (requiredEnergy - currentEnergy) * 10);
    } else {
      // Too much energy for this task (not ideal but doable)
      return Math.max(60, 80 - (currentEnergy - requiredEnergy) * 5);
    }
  }

  /**
   * Calculate interest/dopamine score (0-100)
   * Higher interest = more likely to start and complete
   */
  private calculateInterestScore(task: Task): number {
    const interestLevel = task.interestLevel || 3;
    let score = (interestLevel / 5) * 60; // Base score from interest

    // Bonus for having a custom reward
    if (task.completionReward) {
      score += 20;
    }

    // Context type bonus (personal tasks often more engaging)
    if (task.contextType === "personal" || task.contextType === "creative") {
      score += 10;
    }

    return Math.min(100, score);
  }

  /**
   * Calculate dopamine forecast score (0-100)
   * Predicts how rewarding completing this task will feel
   */
  private async calculateDopamineScore(
    task: Task,
    userId: number
  ): Promise<number> {
    let score = 0;

    // Interest level contribution
    score += (task.interestLevel || 3) * 10;

    // Custom reward contribution
    if (task.completionReward) score += 20;

    // Estimated duration (quick wins = higher dopamine)
    if (task.estimatedDuration) {
      if (task.estimatedDuration <= 15) score += 20; // Quick win!
      else if (task.estimatedDuration <= 30) score += 15;
      else if (task.estimatedDuration <= 60) score += 10;
      else score += 5;
    }

    // Historical engagement data
    try {
      const pastEngagements = await prisma.taskEngagement.findMany({
        where: {
          userId,
          taskId: task.id,
        },
        orderBy: {
          viewedAt: "desc",
        },
        take: 3,
      });

      if (pastEngagements.length > 0) {
        const avgEngagement =
          pastEngagements.reduce(
            (sum, e) => sum + (e.engagementScore || 3),
            0
          ) / pastEngagements.length;
        score += avgEngagement * 5;
      }
    } catch (error) {
      // If engagement data unavailable, continue with other factors
    }

    return Math.min(100, score);
  }

  /**
   * Calculate time availability score (0-100)
   * Can this task fit in available time blocks?
   */
  private calculateTimeAvailabilityScore(
    task: Task,
    userState: UserState
  ): number {
    if (!task.estimatedDuration) return 70; // Unknown duration gets neutral score

    // Check if we're in peak productivity hours
    const isPeakHour = userState.peakProductivityHours.includes(
      userState.currentHour
    );

    // Long tasks during peak hours = good
    // Short tasks during non-peak hours = good
    // Long tasks during non-peak hours = not ideal

    if (task.estimatedDuration > 60) {
      // Long task
      return isPeakHour ? 100 : 40;
    } else if (task.estimatedDuration <= 30) {
      // Short task
      return 80; // Short tasks are almost always doable
    } else {
      // Medium task
      return isPeakHour ? 90 : 60;
    }
  }

  /**
   * Calculate momentum score (0-100)
   * Tasks similar to recently completed tasks get a boost
   */
  private async calculateMomentumScore(
    task: Task,
    userId: number
  ): Promise<number> {
    try {
      // Get recently completed tasks
      const recentlyCompleted = await prisma.taskEngagement.findMany({
        where: {
          userId,
          completedAt: {
            gte: new Date(Date.now() - 24 * 60 * 60 * 1000), // Last 24 hours
          },
        },
        include: {
          task: true,
        },
        orderBy: {
          completedAt: "desc",
        },
        take: 5,
      });

      if (recentlyCompleted.length === 0) return 50; // No momentum data

      // Check for similarity
      let score = 50;

      recentlyCompleted.forEach((engagement) => {
        // Same context type
        if (engagement.task.contextType === task.contextType) {
          score += 10;
        }

        // Similar energy requirement
        if (engagement.task.energyRequired === task.energyRequired) {
          score += 5;
        }

        // Similar focus requirement
        if (engagement.task.focusRequired === task.focusRequired) {
          score += 5;
        }
      });

      return Math.min(100, score);
    } catch (error) {
      return 50; // Default score if error
    }
  }

  /**
   * Main prioritization function
   * Returns tasks sorted by ADHD-optimized priority score
   */
  async prioritizeTasks(
    tasks: Task[],
    userId: number,
    userState: UserState
  ): Promise<PrioritizedTask[]> {
    const prioritizedTasks: PrioritizedTask[] = [];

    for (const task of tasks) {
      const urgencyScore = this.calculateUrgencyScore(task);
      const energyMatchScore = this.calculateEnergyMatchScore(task, userState);
      const interestScore = this.calculateInterestScore(task);
      const dopamineScore = await this.calculateDopamineScore(task, userId);
      const timeAvailabilityScore = this.calculateTimeAvailabilityScore(
        task,
        userState
      );
      const momentumScore = await this.calculateMomentumScore(task, userId);

      // Weighted ADHD score
      const adhdScore =
        urgencyScore * 0.2 + // Traditional urgency (20%)
        energyMatchScore * 0.25 + // Energy match (25%)
        interestScore * 0.2 + // Interest (20%)
        dopamineScore * 0.15 + // Dopamine potential (15%)
        timeAvailabilityScore * 0.1 + // Time availability (10%)
        momentumScore * 0.1; // Momentum (10%)

      // Generate recommendation
      let recommendation = "";
      if (adhdScore >= 80) {
        recommendation = "Perfect match! Great time to tackle this.";
      } else if (adhdScore >= 65) {
        recommendation = "Good task for right now.";
      } else if (adhdScore >= 50) {
        recommendation = "Consider this task, or save for later.";
      } else if (energyMatchScore < 30) {
        recommendation = "Save this for when you have more energy.";
      } else if (interestScore < 30) {
        recommendation = "Low interest - consider adding a reward or breaking it down.";
      } else {
        recommendation = "Not the best time for this task.";
      }

      prioritizedTasks.push({
        ...task,
        adhdScore: Math.round(adhdScore),
        scoreBreakdown: {
          urgencyScore,
          energyMatchScore,
          interestScore,
          dopamineScore,
          timeAvailabilityScore,
          momentumScore,
        },
        recommendation,
      });
    }

    // Sort by ADHD score (highest first)
    return prioritizedTasks.sort((a, b) => b.adhdScore - a.adhdScore);
  }

  /**
   * Detect task overwhelm
   * Returns true if task should be broken down
   */
  detectOverwhelm(task: Task): {
    isOverwhelming: boolean;
    reasons: string[];
    suggestions: string[];
  } {
    const reasons: string[] = [];
    const suggestions: string[] = [];
    let isOverwhelming = false;

    // Long duration
    if (task.estimatedDuration && task.estimatedDuration > 120) {
      isOverwhelming = true;
      reasons.push("Task duration is very long (over 2 hours)");
      suggestions.push("Break this into smaller 30-45 minute chunks");
    }

    // Low interest + high difficulty
    if (
      (task.interestLevel || 5) < 3 &&
      (task.energyRequired === "high" || task.focusRequired === "high")
    ) {
      isOverwhelming = true;
      reasons.push("Low interest combined with high demands");
      suggestions.push(
        "Add a reward, or pair with a more interesting task"
      );
    }

    // High motivation threshold
    if (task.motivationThreshold && task.motivationThreshold > 3) {
      isOverwhelming = true;
      reasons.push("Task requires high motivation to start");
      suggestions.push("Identify the smallest first step to build momentum");
    }

    // Already marked as needing breakdown
    if (task.isBreakdownNeeded) {
      isOverwhelming = true;
      reasons.push("Task flagged as needing breakdown");
      suggestions.push("Create 3-5 specific subtasks");
    }

    return {
      isOverwhelming,
      reasons,
      suggestions,
    };
  }
}

export const prioritizationEngine = new ADHDPrioritizationEngine();
