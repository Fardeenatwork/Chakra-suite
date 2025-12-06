import AsyncStorage from "@react-native-async-storage/async-storage";
import type {
  Task,
  Project,
  ClipboardItem,
  CalendarEvent,
  Transaction,
  Account,
  Flow,
  Habit,
  HydrationEntry,
  PomodoroSession,
  DailyMetrics,
  UserSettings,
} from "@/types";

const STORAGE_KEYS = {
  TASKS: "@chakra/tasks",
  PROJECTS: "@chakra/projects",
  CLIPBOARD: "@chakra/clipboard",
  CALENDAR_EVENTS: "@chakra/calendar_events",
  TRANSACTIONS: "@chakra/transactions",
  ACCOUNTS: "@chakra/accounts",
  FLOWS: "@chakra/flows",
  HABITS: "@chakra/habits",
  HYDRATION: "@chakra/hydration",
  POMODORO_SESSIONS: "@chakra/pomodoro_sessions",
  DAILY_METRICS: "@chakra/daily_metrics",
  USER_SETTINGS: "@chakra/user_settings",
  RECENT_SEARCHES: "@chakra/recent_searches",
};

async function getItem<T>(key: string, defaultValue: T): Promise<T> {
  try {
    const value = await AsyncStorage.getItem(key);
    return value ? JSON.parse(value) : defaultValue;
  } catch (error) {
    console.error(`Error reading ${key}:`, error);
    return defaultValue;
  }
}

async function setItem<T>(key: string, value: T): Promise<void> {
  try {
    await AsyncStorage.setItem(key, JSON.stringify(value));
  } catch (error) {
    console.error(`Error writing ${key}:`, error);
  }
}

export const storage = {
  tasks: {
    getAll: () => getItem<Task[]>(STORAGE_KEYS.TASKS, []),
    save: (tasks: Task[]) => setItem(STORAGE_KEYS.TASKS, tasks),
    add: async (task: Task) => {
      const tasks = await storage.tasks.getAll();
      tasks.push(task);
      await storage.tasks.save(tasks);
      return task;
    },
    update: async (id: string, updates: Partial<Task>) => {
      const tasks = await storage.tasks.getAll();
      const index = tasks.findIndex((t) => t.id === id);
      if (index !== -1) {
        tasks[index] = { ...tasks[index], ...updates, updatedAt: new Date().toISOString() };
        await storage.tasks.save(tasks);
        return tasks[index];
      }
      return null;
    },
    delete: async (id: string) => {
      const tasks = await storage.tasks.getAll();
      await storage.tasks.save(tasks.filter((t) => t.id !== id));
    },
  },

  projects: {
    getAll: () => getItem<Project[]>(STORAGE_KEYS.PROJECTS, []),
    save: (projects: Project[]) => setItem(STORAGE_KEYS.PROJECTS, projects),
    add: async (project: Project) => {
      const projects = await storage.projects.getAll();
      projects.push(project);
      await storage.projects.save(projects);
      return project;
    },
    delete: async (id: string) => {
      const projects = await storage.projects.getAll();
      await storage.projects.save(projects.filter((p) => p.id !== id));
    },
  },

  clipboard: {
    getAll: () => getItem<ClipboardItem[]>(STORAGE_KEYS.CLIPBOARD, []),
    save: (items: ClipboardItem[]) => setItem(STORAGE_KEYS.CLIPBOARD, items),
    add: async (item: ClipboardItem) => {
      const items = await storage.clipboard.getAll();
      items.unshift(item);
      const limited = items.slice(0, 50);
      await storage.clipboard.save(limited);
      return item;
    },
    delete: async (id: string) => {
      const items = await storage.clipboard.getAll();
      await storage.clipboard.save(items.filter((i) => i.id !== id));
    },
  },

  calendarEvents: {
    getAll: () => getItem<CalendarEvent[]>(STORAGE_KEYS.CALENDAR_EVENTS, []),
    save: (events: CalendarEvent[]) => setItem(STORAGE_KEYS.CALENDAR_EVENTS, events),
    add: async (event: CalendarEvent) => {
      const events = await storage.calendarEvents.getAll();
      events.push(event);
      await storage.calendarEvents.save(events);
      return event;
    },
    delete: async (id: string) => {
      const events = await storage.calendarEvents.getAll();
      await storage.calendarEvents.save(events.filter((e) => e.id !== id));
    },
  },

  transactions: {
    getAll: () => getItem<Transaction[]>(STORAGE_KEYS.TRANSACTIONS, []),
    save: (transactions: Transaction[]) => setItem(STORAGE_KEYS.TRANSACTIONS, transactions),
    add: async (transaction: Transaction) => {
      const transactions = await storage.transactions.getAll();
      transactions.unshift(transaction);
      await storage.transactions.save(transactions);
      return transaction;
    },
    delete: async (id: string) => {
      const transactions = await storage.transactions.getAll();
      await storage.transactions.save(transactions.filter((t) => t.id !== id));
    },
  },

  accounts: {
    getAll: () => getItem<Account[]>(STORAGE_KEYS.ACCOUNTS, []),
    save: (accounts: Account[]) => setItem(STORAGE_KEYS.ACCOUNTS, accounts),
    update: async (id: string, updates: Partial<Account>) => {
      const accounts = await storage.accounts.getAll();
      const index = accounts.findIndex((a) => a.id === id);
      if (index !== -1) {
        accounts[index] = { ...accounts[index], ...updates };
        await storage.accounts.save(accounts);
        return accounts[index];
      }
      return null;
    },
  },

  flows: {
    getAll: () => getItem<Flow[]>(STORAGE_KEYS.FLOWS, []),
    save: (flows: Flow[]) => setItem(STORAGE_KEYS.FLOWS, flows),
    add: async (flow: Flow) => {
      const flows = await storage.flows.getAll();
      flows.push(flow);
      await storage.flows.save(flows);
      return flow;
    },
    update: async (id: string, updates: Partial<Flow>) => {
      const flows = await storage.flows.getAll();
      const index = flows.findIndex((f) => f.id === id);
      if (index !== -1) {
        flows[index] = { ...flows[index], ...updates, updatedAt: new Date().toISOString() };
        await storage.flows.save(flows);
        return flows[index];
      }
      return null;
    },
    delete: async (id: string) => {
      const flows = await storage.flows.getAll();
      await storage.flows.save(flows.filter((f) => f.id !== id));
    },
  },

  habits: {
    getAll: () => getItem<Habit[]>(STORAGE_KEYS.HABITS, []),
    save: (habits: Habit[]) => setItem(STORAGE_KEYS.HABITS, habits),
    add: async (habit: Habit) => {
      const habits = await storage.habits.getAll();
      habits.push(habit);
      await storage.habits.save(habits);
      return habit;
    },
    update: async (id: string, updates: Partial<Habit>) => {
      const habits = await storage.habits.getAll();
      const index = habits.findIndex((h) => h.id === id);
      if (index !== -1) {
        habits[index] = { ...habits[index], ...updates };
        await storage.habits.save(habits);
        return habits[index];
      }
      return null;
    },
    delete: async (id: string) => {
      const habits = await storage.habits.getAll();
      await storage.habits.save(habits.filter((h) => h.id !== id));
    },
    toggleComplete: async (id: string, date: string) => {
      const habits = await storage.habits.getAll();
      const index = habits.findIndex((h) => h.id === id);
      if (index !== -1) {
        const habit = habits[index];
        const dateIndex = habit.completedDates.indexOf(date);
        if (dateIndex === -1) {
          habit.completedDates.push(date);
          habit.streak = calculateStreak(habit.completedDates);
        } else {
          habit.completedDates.splice(dateIndex, 1);
          habit.streak = calculateStreak(habit.completedDates);
        }
        await storage.habits.save(habits);
        return habit;
      }
      return null;
    },
  },

  hydration: {
    getAll: () => getItem<HydrationEntry[]>(STORAGE_KEYS.HYDRATION, []),
    save: (entries: HydrationEntry[]) => setItem(STORAGE_KEYS.HYDRATION, entries),
    add: async (entry: HydrationEntry) => {
      const entries = await storage.hydration.getAll();
      entries.push(entry);
      await storage.hydration.save(entries);
      return entry;
    },
    getTodayTotal: async () => {
      const entries = await storage.hydration.getAll();
      const today = new Date().toISOString().split("T")[0];
      return entries
        .filter((e) => e.timestamp.startsWith(today))
        .reduce((sum, e) => sum + e.amount, 0);
    },
  },

  pomodoroSessions: {
    getAll: () => getItem<PomodoroSession[]>(STORAGE_KEYS.POMODORO_SESSIONS, []),
    save: (sessions: PomodoroSession[]) => setItem(STORAGE_KEYS.POMODORO_SESSIONS, sessions),
    add: async (session: PomodoroSession) => {
      const sessions = await storage.pomodoroSessions.getAll();
      sessions.push(session);
      await storage.pomodoroSessions.save(sessions);
      return session;
    },
    getTodayCompleted: async () => {
      const sessions = await storage.pomodoroSessions.getAll();
      const today = new Date().toISOString().split("T")[0];
      return sessions.filter(
        (s) => s.completedAt && s.completedAt.startsWith(today) && s.type === "work"
      ).length;
    },
  },

  dailyMetrics: {
    getAll: () => getItem<DailyMetrics[]>(STORAGE_KEYS.DAILY_METRICS, []),
    save: (metrics: DailyMetrics[]) => setItem(STORAGE_KEYS.DAILY_METRICS, metrics),
    getToday: async (): Promise<DailyMetrics> => {
      const metrics = await storage.dailyMetrics.getAll();
      const today = new Date().toISOString().split("T")[0];
      const todayMetrics = metrics.find((m) => m.date === today);
      if (todayMetrics) return todayMetrics;
      return {
        date: today,
        steps: 0,
        stepsGoal: 10000,
        waterIntake: 0,
        waterGoal: 2000,
        focusMinutes: 0,
        focusGoal: 120,
        pomodorosCompleted: 0,
      };
    },
    updateToday: async (updates: Partial<DailyMetrics>) => {
      const metrics = await storage.dailyMetrics.getAll();
      const today = new Date().toISOString().split("T")[0];
      const index = metrics.findIndex((m) => m.date === today);
      if (index !== -1) {
        metrics[index] = { ...metrics[index], ...updates };
      } else {
        metrics.push({
          date: today,
          steps: 0,
          stepsGoal: 10000,
          waterIntake: 0,
          waterGoal: 2000,
          focusMinutes: 0,
          focusGoal: 120,
          pomodorosCompleted: 0,
          ...updates,
        });
      }
      await storage.dailyMetrics.save(metrics);
    },
  },

  userSettings: {
    get: () =>
      getItem<UserSettings>(STORAGE_KEYS.USER_SETTINGS, {
        displayName: "User",
        avatar: 0,
        notificationsEnabled: true,
        hydrationReminders: true,
        pomodoroNotifications: true,
        dailyStepsGoal: 10000,
        dailyWaterGoal: 2000,
        dailyFocusGoal: 120,
        pomodoroDuration: 25,
        shortBreakDuration: 5,
        longBreakDuration: 15,
      }),
    save: (settings: UserSettings) => setItem(STORAGE_KEYS.USER_SETTINGS, settings),
    update: async (updates: Partial<UserSettings>) => {
      const settings = await storage.userSettings.get();
      const newSettings = { ...settings, ...updates };
      await storage.userSettings.save(newSettings);
      return newSettings;
    },
  },

  recentSearches: {
    getAll: () => getItem<string[]>(STORAGE_KEYS.RECENT_SEARCHES, []),
    save: (searches: string[]) => setItem(STORAGE_KEYS.RECENT_SEARCHES, searches),
    add: async (query: string) => {
      const searches = await storage.recentSearches.getAll();
      const filtered = searches.filter((s) => s !== query);
      filtered.unshift(query);
      const limited = filtered.slice(0, 10);
      await storage.recentSearches.save(limited);
    },
    clear: () => setItem(STORAGE_KEYS.RECENT_SEARCHES, []),
  },

  clearAll: async () => {
    await AsyncStorage.multiRemove(Object.values(STORAGE_KEYS));
  },
};

function calculateStreak(completedDates: string[]): number {
  if (completedDates.length === 0) return 0;
  
  const sortedDates = [...completedDates].sort().reverse();
  const today = new Date().toISOString().split("T")[0];
  const yesterday = new Date(Date.now() - 86400000).toISOString().split("T")[0];
  
  if (sortedDates[0] !== today && sortedDates[0] !== yesterday) {
    return 0;
  }
  
  let streak = 1;
  for (let i = 1; i < sortedDates.length; i++) {
    const current = new Date(sortedDates[i - 1]);
    const prev = new Date(sortedDates[i]);
    const diffDays = (current.getTime() - prev.getTime()) / 86400000;
    if (diffDays === 1) {
      streak++;
    } else {
      break;
    }
  }
  
  return streak;
}

export function generateId(): string {
  return Date.now().toString(36) + Math.random().toString(36).substr(2, 9);
}
