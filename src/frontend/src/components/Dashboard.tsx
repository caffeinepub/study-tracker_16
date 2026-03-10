import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useMemo } from "react";
import {
  Bar,
  BarChart,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useSessions, useSubjects } from "../hooks/useQueries";

const DAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function getWeekStart(date: Date) {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - d.getDay());
  return d;
}

function formatMinutes(mins: number) {
  if (mins < 60) return `${mins}m`;
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return m > 0 ? `${h}h ${m}m` : `${h}h`;
}

function computeStreak(
  sessions: { startTime: bigint; durationMinutes: bigint }[],
): number {
  if (sessions.length === 0) return 0;
  const daySet = new Set<string>();
  for (const s of sessions) {
    const d = new Date(Number(s.startTime));
    daySet.add(d.toDateString());
  }
  let streak = 0;
  const today = new Date();
  for (let i = 0; i < 365; i++) {
    const d = new Date(today);
    d.setDate(d.getDate() - i);
    if (daySet.has(d.toDateString())) {
      streak++;
    } else if (i > 0) {
      break;
    }
  }
  return streak;
}

function computeLongestStreak(
  sessions: { startTime: bigint; durationMinutes: bigint }[],
): number {
  if (sessions.length === 0) return 0;
  const daySet = new Set<string>();
  for (const s of sessions) {
    const d = new Date(Number(s.startTime));
    daySet.add(d.toDateString());
  }
  const sortedDays = Array.from(daySet)
    .map((ds) => new Date(ds))
    .sort((a, b) => a.getTime() - b.getTime());

  let longest = 1;
  let current = 1;
  for (let i = 1; i < sortedDays.length; i++) {
    const diff =
      (sortedDays[i].getTime() - sortedDays[i - 1].getTime()) /
      (1000 * 60 * 60 * 24);
    if (diff === 1) {
      current++;
      longest = Math.max(longest, current);
    } else {
      current = 1;
    }
  }
  return longest;
}

const CHART_COLOR = "oklch(0.72 0.16 72)";

export default function Dashboard() {
  const { data: subjects = [], isLoading: loadingSubjects } = useSubjects();
  const { data: sessions = [], isLoading: loadingSessions } = useSessions();

  const todayMs = useMemo(() => {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    return d.getTime();
  }, []);

  const weekStartMs = useMemo(() => getWeekStart(new Date()).getTime(), []);

  const todayMinutes = useMemo(() => {
    return sessions
      .filter((s) => {
        const t = Number(s.startTime);
        return t >= todayMs && t < todayMs + 86400000;
      })
      .reduce((acc, s) => acc + Number(s.durationMinutes), 0);
  }, [sessions, todayMs]);

  const weekMinutes = useMemo(() => {
    return sessions
      .filter((s) => Number(s.startTime) >= weekStartMs)
      .reduce((acc, s) => acc + Number(s.durationMinutes), 0);
  }, [sessions, weekStartMs]);

  const currentStreak = useMemo(() => computeStreak(sessions), [sessions]);
  const longestStreak = useMemo(
    () => computeLongestStreak(sessions),
    [sessions],
  );

  const weekChartData = useMemo(() => {
    return Array.from({ length: 7 }, (_, i) => {
      const dayStart = weekStartMs + i * 86400000;
      const dayEnd = dayStart + 86400000;
      const mins = sessions
        .filter((s) => {
          const t = Number(s.startTime);
          return t >= dayStart && t < dayEnd;
        })
        .reduce((acc, s) => acc + Number(s.durationMinutes), 0);
      return {
        day: DAY_NAMES[i],
        minutes: mins,
        isToday: dayStart === todayMs,
      };
    });
  }, [sessions, weekStartMs, todayMs]);

  const subjectBreakdown = useMemo(() => {
    return subjects
      .map((sub) => {
        const mins = sessions
          .filter((s) => s.subjectId === sub.id)
          .reduce((acc, s) => acc + Number(s.durationMinutes), 0);
        return { ...sub, totalMinutes: mins };
      })
      .sort((a, b) => b.totalMinutes - a.totalMinutes);
  }, [subjects, sessions]);

  const totalMinutes = subjectBreakdown.reduce(
    (acc, s) => acc + s.totalMinutes,
    0,
  );

  const isLoading = loadingSubjects || loadingSessions;

  const stats = [
    { label: "Today", value: formatMinutes(todayMinutes), sub: "studied" },
    { label: "This Week", value: formatMinutes(weekMinutes), sub: "studied" },
    { label: "Current Streak", value: `${currentStreak}d`, sub: "in a row" },
    { label: "Best Streak", value: `${longestStreak}d`, sub: "record" },
  ];

  return (
    <div className="space-y-6 animate-fade-in" data-ocid="dashboard.section">
      {/* Stats row */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {isLoading ? (
          <>
            <Skeleton className="h-24 rounded-lg" />
            <Skeleton className="h-24 rounded-lg" />
            <Skeleton className="h-24 rounded-lg" />
            <Skeleton className="h-24 rounded-lg" />
          </>
        ) : (
          stats.map((stat) => (
            <Card
              key={stat.label}
              className="bg-card border-border"
              data-ocid="dashboard.card"
            >
              <CardContent className="p-4">
                <p className="text-xs text-muted-foreground uppercase tracking-widest font-body">
                  {stat.label}
                </p>
                <p className="text-3xl font-display text-primary mt-1">
                  {stat.value}
                </p>
                <p className="text-xs text-muted-foreground mt-0.5">
                  {stat.sub}
                </p>
              </CardContent>
            </Card>
          ))
        )}
      </div>

      {/* Weekly chart */}
      <Card className="bg-card border-border">
        <CardHeader className="pb-2">
          <CardTitle className="text-base font-display text-foreground">
            Weekly Study Time
          </CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <Skeleton className="h-40 w-full" />
          ) : (
            <ResponsiveContainer width="100%" height={160}>
              <BarChart data={weekChartData} barSize={28}>
                <XAxis
                  dataKey="day"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: "oklch(0.55 0.012 60)", fontSize: 12 }}
                />
                <YAxis hide />
                <Tooltip
                  cursor={{ fill: "oklch(0.22 0.01 55)" }}
                  contentStyle={{
                    background: "oklch(0.18 0.01 55)",
                    border: "1px solid oklch(0.24 0.01 55)",
                    borderRadius: "6px",
                    color: "oklch(0.93 0.02 75)",
                    fontSize: "12px",
                  }}
                  formatter={(value: number) => [`${value}m`, "Study"]}
                />
                <Bar dataKey="minutes" radius={[4, 4, 0, 0]}>
                  {weekChartData.map((entry) => (
                    <Cell
                      key={entry.day}
                      fill={
                        entry.isToday ? CHART_COLOR : "oklch(0.28 0.015 55)"
                      }
                      data-ocid="dashboard.chart_point"
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          )}
        </CardContent>
      </Card>

      {/* Subject breakdown */}
      <Card className="bg-card border-border">
        <CardHeader className="pb-2">
          <CardTitle className="text-base font-display text-foreground">
            Subjects
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {isLoading ? (
            <>
              <Skeleton className="h-10" />
              <Skeleton className="h-10" />
              <Skeleton className="h-10" />
            </>
          ) : subjectBreakdown.length === 0 ? (
            <div
              className="text-center py-8 text-muted-foreground"
              data-ocid="dashboard.empty_state"
            >
              No subjects yet. Add some in the Subjects tab.
            </div>
          ) : (
            subjectBreakdown.map((sub, i) => {
              const pct =
                totalMinutes > 0 ? (sub.totalMinutes / totalMinutes) * 100 : 0;
              return (
                <div
                  key={String(sub.id)}
                  className="space-y-1"
                  data-ocid={`dashboard.item.${i + 1}`}
                >
                  <div className="flex items-center justify-between text-sm">
                    <div className="flex items-center gap-2">
                      <span
                        className="inline-block w-2.5 h-2.5 rounded-full flex-shrink-0"
                        style={{ backgroundColor: sub.color }}
                      />
                      <span className="font-body text-foreground">
                        {sub.name}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-muted-foreground">
                        {formatMinutes(sub.totalMinutes)}
                      </span>
                      <Badge
                        variant="outline"
                        className="text-xs border-border text-muted-foreground"
                      >
                        {pct.toFixed(0)}%
                      </Badge>
                    </div>
                  </div>
                  <div className="h-1.5 bg-muted rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full progress-bar-fill"
                      style={{ width: `${pct}%`, backgroundColor: sub.color }}
                    />
                  </div>
                </div>
              );
            })
          )}
        </CardContent>
      </Card>
    </div>
  );
}
