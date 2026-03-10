import { Toaster } from "@/components/ui/sonner";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  BookOpen,
  Clock,
  History as HistoryIcon,
  LayoutDashboard,
  ListTodo,
  Target,
} from "lucide-react";
import { useEffect, useRef } from "react";
import Dashboard from "./components/Dashboard";
import Goals from "./components/Goals";
import History from "./components/History";
import Subjects from "./components/Subjects";
import Timer from "./components/Timer";
import { useActor } from "./hooks/useActor";
import { useSubjects } from "./hooks/useQueries";

const SEED_KEY = "study-tracker-seeded-v1";

const SEED_SUBJECTS = [
  { name: "Mathematics", color: "#e8a045" },
  { name: "Computer Science", color: "#5b8dd9" },
  { name: "Literature", color: "#6bc46a" },
  { name: "Physics", color: "#9b6bd9" },
  { name: "History", color: "#d96b6b" },
];

function useSeedData() {
  const { actor, isFetching } = useActor();
  const { data: subjects = [], isLoading: loadingSubjects } = useSubjects();
  const seeded = useRef(false);

  useEffect(() => {
    if (isFetching || loadingSubjects || seeded.current) return;
    if (localStorage.getItem(SEED_KEY)) return;
    if (!actor) return;

    seeded.current = true;

    const doSeed = async () => {
      if (subjects.length > 0) {
        localStorage.setItem(SEED_KEY, "1");
        return;
      }

      try {
        const ids = await Promise.all(
          SEED_SUBJECTS.map((s) => actor.createSubject(s.name, s.color)),
        );

        const now = Date.now();
        const DAY = 86400000;

        // seed ~2 weeks of sessions
        const sessionSeeds = [
          {
            subjectIdx: 0,
            daysAgo: 0,
            duration: 45,
            notes: "Calculus problem sets",
          },
          {
            subjectIdx: 1,
            daysAgo: 0,
            duration: 90,
            notes: "Dynamic programming practice",
          },
          {
            subjectIdx: 2,
            daysAgo: 1,
            duration: 60,
            notes: "Shakespeare analysis",
          },
          {
            subjectIdx: 0,
            daysAgo: 1,
            duration: 30,
            notes: "Linear algebra review",
          },
          {
            subjectIdx: 3,
            daysAgo: 2,
            duration: 75,
            notes: "Quantum mechanics chapter 3",
          },
          {
            subjectIdx: 1,
            daysAgo: 2,
            duration: 50,
            notes: "Algorithm complexity analysis",
          },
          {
            subjectIdx: 4,
            daysAgo: 3,
            duration: 40,
            notes: "World War II research",
          },
          {
            subjectIdx: 0,
            daysAgo: 3,
            duration: 60,
            notes: "Integration techniques",
          },
          {
            subjectIdx: 2,
            daysAgo: 4,
            duration: 45,
            notes: "Poetry interpretation",
          },
          {
            subjectIdx: 3,
            daysAgo: 4,
            duration: 80,
            notes: "Thermodynamics problems",
          },
          {
            subjectIdx: 1,
            daysAgo: 5,
            duration: 70,
            notes: "Data structures deep dive",
          },
          {
            subjectIdx: 4,
            daysAgo: 5,
            duration: 35,
            notes: "Ancient Rome civilizations",
          },
          {
            subjectIdx: 0,
            daysAgo: 6,
            duration: 55,
            notes: "Differential equations",
          },
          {
            subjectIdx: 2,
            daysAgo: 7,
            duration: 50,
            notes: "Novel study: Crime & Punishment",
          },
          {
            subjectIdx: 3,
            daysAgo: 8,
            duration: 65,
            notes: "Electromagnetism",
          },
          {
            subjectIdx: 1,
            daysAgo: 9,
            duration: 90,
            notes: "System design patterns",
          },
          {
            subjectIdx: 4,
            daysAgo: 10,
            duration: 45,
            notes: "Cold War era analysis",
          },
          { subjectIdx: 0, daysAgo: 11, duration: 40, notes: "Number theory" },
        ];

        await Promise.all(
          sessionSeeds.map((seed) =>
            actor.createSession(
              ids[seed.subjectIdx],
              BigInt(
                now - seed.daysAgo * DAY - Math.floor(Math.random() * 3600000),
              ),
              BigInt(seed.duration),
              seed.notes,
            ),
          ),
        );

        // seed some goals
        await Promise.all([
          actor.createGoal(ids[0], BigInt(60), "daily"),
          actor.createGoal(ids[1], BigInt(120), "weekly"),
          actor.createGoal(ids[3], BigInt(90), "weekly"),
        ]);

        localStorage.setItem(SEED_KEY, "1");
      } catch (err) {
        console.error("Seed failed", err);
        seeded.current = false;
      }
    };

    doSeed();
  }, [actor, isFetching, loadingSubjects, subjects.length]);
}

const TABS = [
  { value: "dashboard", label: "Dashboard", icon: LayoutDashboard },
  { value: "timer", label: "Timer", icon: Clock },
  { value: "subjects", label: "Subjects", icon: ListTodo },
  { value: "goals", label: "Goals", icon: Target },
  { value: "history", label: "History", icon: HistoryIcon },
];

export default function App() {
  useSeedData();

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Header */}
      <header className="border-b border-border bg-card/50 backdrop-blur-sm sticky top-0 z-10">
        <div className="max-w-2xl mx-auto px-4 py-3 flex items-center gap-3">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded bg-primary flex items-center justify-center shadow-glow">
              <BookOpen className="w-4 h-4 text-primary-foreground" />
            </div>
            <h1 className="font-display text-lg text-foreground tracking-tight">
              Study Tracker
            </h1>
          </div>
        </div>
      </header>

      {/* Main */}
      <main className="flex-1 max-w-2xl mx-auto w-full px-4 py-6">
        <Tabs defaultValue="dashboard" className="space-y-6">
          <TabsList className="grid grid-cols-5 bg-muted border border-border rounded-lg p-1 h-auto gap-0.5">
            {TABS.map((tab) => (
              <TabsTrigger
                key={tab.value}
                value={tab.value}
                className="flex flex-col items-center gap-1 py-2 px-1 text-xs text-muted-foreground data-[state=active]:bg-background data-[state=active]:text-primary data-[state=active]:shadow-xs rounded-md transition-all"
                data-ocid={`nav.${tab.value}.tab`}
              >
                <tab.icon className="w-4 h-4" />
                <span className="hidden sm:inline">{tab.label}</span>
              </TabsTrigger>
            ))}
          </TabsList>

          <TabsContent value="dashboard">
            <Dashboard />
          </TabsContent>
          <TabsContent value="timer">
            <Timer />
          </TabsContent>
          <TabsContent value="subjects">
            <Subjects />
          </TabsContent>
          <TabsContent value="goals">
            <Goals />
          </TabsContent>
          <TabsContent value="history">
            <History />
          </TabsContent>
        </Tabs>
      </main>

      {/* Footer */}
      <footer className="border-t border-border py-4">
        <div className="max-w-2xl mx-auto px-4 text-center text-xs text-muted-foreground">
          © {new Date().getFullYear()}.{" "}
          <a
            href={`https://caffeine.ai?utm_source=caffeine-footer&utm_medium=referral&utm_content=${encodeURIComponent(window.location.hostname)}`}
            className="hover:text-primary transition-colors"
            target="_blank"
            rel="noopener noreferrer"
          >
            Built with ❤ using caffeine.ai
          </a>
        </div>
      </footer>

      <Toaster />
    </div>
  );
}
