import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Pause, Play, Square } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { useCreateSession, useSubjects } from "../hooks/useQueries";

type TimerState = "idle" | "running" | "paused";

function pad(n: number) {
  return String(n).padStart(2, "0");
}

function formatElapsed(seconds: number) {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  if (h > 0) return `${pad(h)}:${pad(m)}:${pad(s)}`;
  return `${pad(m)}:${pad(s)}`;
}

function TimerRing({
  seconds,
  maxSeconds = 3600,
  isRunning,
}: {
  seconds: number;
  maxSeconds?: number;
  isRunning: boolean;
}) {
  const r = 90;
  const circumference = 2 * Math.PI * r;
  const progress = Math.min(seconds / maxSeconds, 1);
  const dashoffset = circumference * (1 - progress);

  return (
    <svg
      viewBox="0 0 200 200"
      className="w-52 h-52 sm:w-64 sm:h-64 -rotate-90"
      aria-hidden="true"
    >
      <title>Timer progress ring</title>
      <circle
        cx="100"
        cy="100"
        r={r}
        fill="none"
        stroke="oklch(0.22 0.01 55)"
        strokeWidth="8"
      />
      <circle
        cx="100"
        cy="100"
        r={r}
        fill="none"
        stroke="oklch(0.72 0.16 72)"
        strokeWidth="8"
        strokeLinecap="round"
        strokeDasharray={circumference}
        strokeDashoffset={dashoffset}
        className={
          isRunning
            ? "transition-all duration-1000 ease-linear"
            : "transition-all duration-300"
        }
        style={
          isRunning
            ? { filter: "drop-shadow(0 0 8px oklch(0.72 0.16 72 / 0.6))" }
            : undefined
        }
      />
    </svg>
  );
}

export default function Timer() {
  const { data: subjects = [] } = useSubjects();
  const createSession = useCreateSession();

  const [timerState, setTimerState] = useState<TimerState>("idle");
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [pausedElapsed, setPausedElapsed] = useState(0);
  const [startTimestamp, setStartTimestamp] = useState<number>(0);
  const [sessionStartTime, setSessionStartTime] = useState<number>(0);
  const [selectedSubjectId, setSelectedSubjectId] = useState<string>("");
  const [notes, setNotes] = useState("");

  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const clearTimer = useCallback(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  }, []);

  useEffect(() => {
    if (timerState === "running") {
      intervalRef.current = setInterval(() => {
        setElapsedSeconds(
          pausedElapsed + Math.floor((Date.now() - startTimestamp) / 1000),
        );
      }, 1000);
    } else {
      clearTimer();
    }
    return clearTimer;
  }, [timerState, startTimestamp, pausedElapsed, clearTimer]);

  useEffect(() => {
    if (subjects.length > 0 && !selectedSubjectId) {
      setSelectedSubjectId(String(subjects[0].id));
    }
  }, [subjects, selectedSubjectId]);

  const handleStart = () => {
    const now = Date.now();
    setStartTimestamp(now);
    if (timerState === "idle") {
      setSessionStartTime(now);
      setPausedElapsed(0);
      setElapsedSeconds(0);
    }
    setTimerState("running");
  };

  const handlePause = () => {
    setPausedElapsed(elapsedSeconds);
    setTimerState("paused");
  };

  const handleStop = async () => {
    clearTimer();
    const totalMinutes = Math.max(1, Math.floor(elapsedSeconds / 60));

    if (!selectedSubjectId) {
      toast.error("Please select a subject");
      return;
    }

    try {
      await createSession.mutateAsync({
        subjectId: BigInt(selectedSubjectId),
        startTime: BigInt(sessionStartTime),
        durationMinutes: BigInt(totalMinutes),
        notes,
      });
      toast.success(`Session saved — ${totalMinutes} minutes!`);
    } catch {
      toast.error("Failed to save session");
    }

    setTimerState("idle");
    setElapsedSeconds(0);
    setPausedElapsed(0);
    setNotes("");
  };

  const handleDiscard = () => {
    clearTimer();
    setTimerState("idle");
    setElapsedSeconds(0);
    setPausedElapsed(0);
    setNotes("");
  };

  const isRunning = timerState === "running";
  const isPaused = timerState === "paused";
  const isActive = isRunning || isPaused;

  return (
    <div className="animate-fade-in" data-ocid="timer.section">
      <div className="flex flex-col items-center gap-6">
        <div className="relative flex items-center justify-center">
          <TimerRing seconds={elapsedSeconds} isRunning={isRunning} />
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span
              className={`font-display text-4xl sm:text-5xl tracking-tight text-foreground select-none${
                isRunning ? " timer-pulse" : ""
              }`}
            >
              {formatElapsed(elapsedSeconds)}
            </span>
            <span className="text-xs text-muted-foreground mt-1 uppercase tracking-widest">
              {timerState === "idle"
                ? "Ready"
                : timerState === "running"
                  ? "Studying"
                  : "Paused"}
            </span>
          </div>
        </div>

        <div className="w-full max-w-sm space-y-1.5">
          <Label className="text-muted-foreground text-xs uppercase tracking-widest">
            Subject
          </Label>
          <Select
            value={selectedSubjectId}
            onValueChange={setSelectedSubjectId}
            disabled={isActive}
          >
            <SelectTrigger
              className="bg-muted border-border text-foreground"
              data-ocid="timer.select"
            >
              <SelectValue placeholder="Select a subject" />
            </SelectTrigger>
            <SelectContent className="bg-popover border-border">
              {subjects.length === 0 ? (
                <SelectItem value="__none" disabled>
                  No subjects — add one first
                </SelectItem>
              ) : (
                subjects.map((s) => (
                  <SelectItem key={String(s.id)} value={String(s.id)}>
                    <div className="flex items-center gap-2">
                      <span
                        className="w-2 h-2 rounded-full flex-shrink-0"
                        style={{ backgroundColor: s.color }}
                      />
                      {s.name}
                    </div>
                  </SelectItem>
                ))
              )}
            </SelectContent>
          </Select>
        </div>

        <div className="w-full max-w-sm space-y-1.5">
          <Label className="text-muted-foreground text-xs uppercase tracking-widest">
            Notes
          </Label>
          <Textarea
            placeholder="What are you focusing on?"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            className="bg-muted border-border text-foreground placeholder:text-muted-foreground resize-none h-20"
            data-ocid="timer.textarea"
          />
        </div>

        <div className="flex items-center gap-3">
          {!isActive && (
            <Button
              size="lg"
              className="bg-primary text-primary-foreground hover:bg-primary/90 shadow-glow gap-2 px-8"
              onClick={handleStart}
              disabled={!selectedSubjectId}
              data-ocid="timer.primary_button"
            >
              <Play className="w-4 h-4" />
              Start
            </Button>
          )}

          {isRunning && (
            <Button
              size="lg"
              variant="outline"
              className="border-border text-foreground hover:bg-muted gap-2 px-8"
              onClick={handlePause}
              data-ocid="timer.secondary_button"
            >
              <Pause className="w-4 h-4" />
              Pause
            </Button>
          )}

          {isPaused && (
            <Button
              size="lg"
              className="bg-primary text-primary-foreground hover:bg-primary/90 shadow-glow gap-2 px-8"
              onClick={handleStart}
              data-ocid="timer.primary_button"
            >
              <Play className="w-4 h-4" />
              Resume
            </Button>
          )}

          {isActive && (
            <>
              <Button
                size="lg"
                variant="outline"
                className="border-border text-foreground hover:bg-muted gap-2"
                onClick={handleStop}
                disabled={createSession.isPending}
                data-ocid="timer.save_button"
              >
                <Square className="w-4 h-4" />
                Save
              </Button>
              <Button
                size="sm"
                variant="ghost"
                className="text-muted-foreground hover:text-destructive"
                onClick={handleDiscard}
                data-ocid="timer.delete_button"
              >
                Discard
              </Button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
