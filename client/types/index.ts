export type Priority = "high" | "medium" | "low";

export interface Task {
  id: string;
  title: string;
  description?: string;
  projectId?: string;
  priority: Priority;
  dueDate?: string;
  completed: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Project {
  id: string;
  name: string;
  color: string;
  icon: string;
  createdAt: string;
}

export interface ClipboardItem {
  id: string;
  content: string;
  type: "text" | "link" | "code";
  timestamp: string;
}

export interface CalendarEvent {
  id: string;
  title: string;
  date: string;
  time?: string;
  color?: string;
}

export type TransactionCategory =
  | "food"
  | "transport"
  | "bills"
  | "shopping"
  | "entertainment"
  | "health"
  | "education"
  | "other";

export type PaymentPlatform = "razorpay" | "phonepe" | "paytm";

export interface Transaction {
  id: string;
  amount: number;
  type: "income" | "expense";
  category: TransactionCategory;
  platform: PaymentPlatform;
  description?: string;
  date: string;
  createdAt: string;
}

export interface Account {
  id: string;
  platform: PaymentPlatform;
  balance: number;
  name: string;
  lastUpdated: string;
}

export type FlowTrigger =
  | "time"
  | "location"
  | "battery"
  | "app_open"
  | "manual";

export type FlowAction =
  | "notification"
  | "toggle_dnd"
  | "set_reminder"
  | "log_habit"
  | "start_pomodoro";

export interface FlowStep {
  id: string;
  type: "trigger" | "action";
  trigger?: FlowTrigger;
  action?: FlowAction;
  config?: Record<string, any>;
}

export interface Flow {
  id: string;
  name: string;
  description?: string;
  enabled: boolean;
  steps: FlowStep[];
  template?: boolean;
  templateId?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Habit {
  id: string;
  name: string;
  icon: string;
  color: string;
  frequency: "daily" | "weekly";
  targetDays?: number[];
  streak: number;
  completedDates: string[];
  createdAt: string;
}

export interface HydrationEntry {
  id: string;
  amount: number;
  timestamp: string;
}

export interface PomodoroSession {
  id: string;
  type: "work" | "short_break" | "long_break";
  duration: number;
  startedAt?: string;
  completedAt?: string;
  taskId?: string;
}

export interface StepData {
  date: string;
  steps: number;
  goal: number;
}

export interface DailyMetrics {
  date: string;
  steps: number;
  stepsGoal: number;
  waterIntake: number;
  waterGoal: number;
  focusMinutes: number;
  focusGoal: number;
  pomodorosCompleted: number;
}

export interface UserSettings {
  displayName: string;
  avatar: number;
  notificationsEnabled: boolean;
  hydrationReminders: boolean;
  pomodoroNotifications: boolean;
  dailyStepsGoal: number;
  dailyWaterGoal: number;
  dailyFocusGoal: number;
  pomodoroDuration: number;
  shortBreakDuration: number;
  longBreakDuration: number;
}
