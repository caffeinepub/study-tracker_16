import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { ChevronLeft, ChevronRight, Clock } from "lucide-react";
import { useMemo, useState } from "react";
import { useSessions, useSubjects } from "../hooks/useQueries";

const PAGE_SIZE = 5;

function formatMinutes(mins: number) {
  if (mins < 60) return `${mins}m`;
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return m > 0 ? `${h}h ${m}m` : `${h}h`;
}

function formatDate(ts: number) {
  return new Date(ts).toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
  });
}

function formatTime(ts: number) {
  return new Date(ts).toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
  });
}

export default function History() {
  const { data: subjects = [], isLoading: loadingSubjects } = useSubjects();
  const { data: sessions = [], isLoading: loadingSessions } = useSessions();
  const [page, setPage] = useState(0);

  const subjectMap = new Map(subjects.map((s) => [String(s.id), s]));

  const sortedSessions = useMemo(() => {
    return [...sessions].sort(
      (a, b) => Number(b.startTime) - Number(a.startTime),
    );
  }, [sessions]);

  const groupedByDate = useMemo(() => {
    const groups: { date: string; sessions: typeof sortedSessions }[] = [];
    let currentDate = "";
    let currentGroup: typeof sortedSessions = [];
    for (const s of sortedSessions) {
      const d = formatDate(Number(s.startTime));
      if (d !== currentDate) {
        if (currentGroup.length > 0)
          groups.push({ date: currentDate, sessions: currentGroup });
        currentDate = d;
        currentGroup = [s];
      } else {
        currentGroup.push(s);
      }
    }
    if (currentGroup.length > 0)
      groups.push({ date: currentDate, sessions: currentGroup });
    return groups;
  }, [sortedSessions]);

  const totalPages = Math.ceil(groupedByDate.length / PAGE_SIZE);
  const paginatedGroups = groupedByDate.slice(
    page * PAGE_SIZE,
    (page + 1) * PAGE_SIZE,
  );

  const isLoading = loadingSubjects || loadingSessions;

  const sessionStartIndex = groupedByDate
    .slice(0, page * PAGE_SIZE)
    .reduce((acc, g) => acc + g.sessions.length, 0);

  return (
    <div className="space-y-4 animate-fade-in" data-ocid="history.section">
      <div className="flex items-center justify-between">
        <h2 className="font-display text-lg text-foreground">
          Session History
        </h2>
        <span className="text-sm text-muted-foreground">
          {sessions.length} sessions
        </span>
      </div>

      {isLoading ? (
        <div className="space-y-3">
          <Skeleton className="h-20" />
          <Skeleton className="h-20" />
          <Skeleton className="h-20" />
          <Skeleton className="h-20" />
        </div>
      ) : sessions.length === 0 ? (
        <div
          className="text-center py-16 text-muted-foreground"
          data-ocid="history.empty_state"
        >
          <Clock className="w-8 h-8 mx-auto mb-3 opacity-30" />
          <p className="text-sm">
            No sessions yet. Start a timer to record your first session.
          </p>
        </div>
      ) : (
        <>
          <div className="space-y-6">
            {paginatedGroups.map((group) => (
              <div key={group.date}>
                <p className="text-xs text-muted-foreground uppercase tracking-widest mb-2 font-body">
                  {group.date}
                </p>
                <div className="space-y-2">
                  {group.sessions.map((session, localIdx) => {
                    const globalIdx = sessionStartIndex + localIdx + 1;
                    const subject = subjectMap.get(String(session.subjectId));
                    return (
                      <Card
                        key={String(session.id)}
                        className="bg-card border-border"
                        data-ocid={`history.item.${globalIdx}`}
                      >
                        <CardContent className="p-4">
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex items-center gap-2 min-w-0">
                              {subject && (
                                <span
                                  className="w-2.5 h-2.5 rounded-full flex-shrink-0 mt-0.5"
                                  style={{ backgroundColor: subject.color }}
                                />
                              )}
                              <div className="min-w-0">
                                <p className="font-body text-foreground text-sm leading-snug">
                                  {subject?.name ?? "Unknown Subject"}
                                </p>
                                {session.notes && (
                                  <p className="text-xs text-muted-foreground mt-0.5 truncate">
                                    {session.notes}
                                  </p>
                                )}
                              </div>
                            </div>
                            <div className="flex items-center gap-2 flex-shrink-0">
                              <span className="text-xs text-muted-foreground">
                                {formatTime(Number(session.startTime))}
                              </span>
                              <Badge
                                variant="outline"
                                className="text-xs border-border text-primary"
                              >
                                {formatMinutes(Number(session.durationMinutes))}
                              </Badge>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>

          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-3 pt-2">
              <Button
                size="icon"
                variant="outline"
                className="w-8 h-8 border-border"
                onClick={() => setPage((p) => Math.max(0, p - 1))}
                disabled={page === 0}
                data-ocid="history.pagination_prev"
              >
                <ChevronLeft className="w-4 h-4" />
              </Button>
              <span className="text-sm text-muted-foreground">
                {page + 1} / {totalPages}
              </span>
              <Button
                size="icon"
                variant="outline"
                className="w-8 h-8 border-border"
                onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
                disabled={page === totalPages - 1}
                data-ocid="history.pagination_next"
              >
                <ChevronRight className="w-4 h-4" />
              </Button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
