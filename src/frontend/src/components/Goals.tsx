import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Pencil, Plus, Target, Trash2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import type { Goal } from "../backend.d";
import {
  useCreateGoal,
  useDeleteGoal,
  useGoals,
  useSessions,
  useSubjects,
  useUpdateGoal,
} from "../hooks/useQueries";

const GOAL_TYPES = ["daily", "weekly"];

function getStartOfDay() {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

function getStartOfWeek() {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - d.getDay());
  return d.getTime();
}

function GoalForm({
  initial,
  onSubmit,
  onClose,
  isLoading,
  subjects,
}: {
  initial?: { subjectId: string; targetMinutes: string; goalType: string };
  onSubmit: (
    subjectId: string,
    targetMinutes: string,
    goalType: string,
  ) => void;
  onClose: () => void;
  isLoading: boolean;
  subjects: Array<{ id: bigint; name: string; color: string }>;
}) {
  const [subjectId, setSubjectId] = useState(
    initial?.subjectId ?? (subjects[0] ? String(subjects[0].id) : ""),
  );
  const [targetMinutes, setTargetMinutes] = useState(
    initial?.targetMinutes ?? "60",
  );
  const [goalType, setGoalType] = useState(initial?.goalType ?? "daily");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit(subjectId, targetMinutes, goalType);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-1.5">
        <Label className="text-muted-foreground text-xs uppercase tracking-widest">
          Subject
        </Label>
        <Select value={subjectId} onValueChange={setSubjectId}>
          <SelectTrigger
            className="bg-muted border-border text-foreground"
            data-ocid="goal.select"
          >
            <SelectValue placeholder="Select subject" />
          </SelectTrigger>
          <SelectContent className="bg-popover border-border">
            {subjects.map((s) => (
              <SelectItem key={String(s.id)} value={String(s.id)}>
                <div className="flex items-center gap-2">
                  <span
                    className="w-2 h-2 rounded-full"
                    style={{ backgroundColor: s.color }}
                  />
                  {s.name}
                </div>
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="space-y-1.5">
        <Label className="text-muted-foreground text-xs uppercase tracking-widest">
          Goal Type
        </Label>
        <Select value={goalType} onValueChange={setGoalType}>
          <SelectTrigger
            className="bg-muted border-border text-foreground"
            data-ocid="goal.select"
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent className="bg-popover border-border">
            {GOAL_TYPES.map((t) => (
              <SelectItem key={t} value={t}>
                {t.charAt(0).toUpperCase() + t.slice(1)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="space-y-1.5">
        <Label className="text-muted-foreground text-xs uppercase tracking-widest">
          Target (minutes)
        </Label>
        <Input
          type="number"
          min="1"
          max="1440"
          value={targetMinutes}
          onChange={(e) => setTargetMinutes(e.target.value)}
          className="bg-muted border-border text-foreground"
          data-ocid="goal.input"
        />
      </div>
      <DialogFooter className="gap-2">
        <Button
          type="button"
          variant="ghost"
          onClick={onClose}
          className="text-muted-foreground"
          data-ocid="goal.cancel_button"
        >
          Cancel
        </Button>
        <Button
          type="submit"
          disabled={isLoading || !subjectId}
          className="bg-primary text-primary-foreground"
          data-ocid="goal.submit_button"
        >
          {isLoading ? "Saving..." : "Save"}
        </Button>
      </DialogFooter>
    </form>
  );
}

export default function Goals() {
  const { data: subjects = [], isLoading: loadingSubjects } = useSubjects();
  const { data: sessions = [], isLoading: loadingSessions } = useSessions();
  const { data: goals = [], isLoading: loadingGoals } = useGoals();
  const createGoal = useCreateGoal();
  const updateGoal = useUpdateGoal();
  const deleteGoal = useDeleteGoal();

  const [addOpen, setAddOpen] = useState(false);
  const [editGoal, setEditGoal] = useState<Goal | null>(null);

  const subjectMap = new Map(subjects.map((s) => [String(s.id), s]));

  const getProgress = (goal: Goal) => {
    const windowStart =
      goal.goalType === "daily" ? getStartOfDay() : getStartOfWeek();
    const mins = sessions
      .filter(
        (s) =>
          s.subjectId === goal.subjectId && Number(s.startTime) >= windowStart,
      )
      .reduce((acc, s) => acc + Number(s.durationMinutes), 0);
    const target = Number(goal.targetMinutes);
    return { mins, target, pct: Math.min((mins / target) * 100, 100) };
  };

  const handleCreate = async (
    subjectId: string,
    targetMinutes: string,
    goalType: string,
  ) => {
    try {
      await createGoal.mutateAsync({
        subjectId: BigInt(subjectId),
        targetMinutes: BigInt(Number(targetMinutes)),
        goalType,
      });
      toast.success("Goal created");
      setAddOpen(false);
    } catch {
      toast.error("Failed to create goal");
    }
  };

  const handleUpdate = async (
    subjectId: string,
    targetMinutes: string,
    goalType: string,
  ) => {
    if (!editGoal) return;
    try {
      await updateGoal.mutateAsync({
        id: editGoal.id,
        subjectId: BigInt(subjectId),
        targetMinutes: BigInt(Number(targetMinutes)),
        goalType,
      });
      toast.success("Goal updated");
      setEditGoal(null);
    } catch {
      toast.error("Failed to update goal");
    }
  };

  const handleDelete = async (id: bigint) => {
    try {
      await deleteGoal.mutateAsync(id);
      toast.success("Goal deleted");
    } catch {
      toast.error("Failed to delete goal");
    }
  };

  const isLoading = loadingSubjects || loadingSessions || loadingGoals;

  return (
    <div className="space-y-4 animate-fade-in" data-ocid="goals.section">
      <div className="flex items-center justify-between">
        <h2 className="font-display text-lg text-foreground">Study Goals</h2>
        <Dialog open={addOpen} onOpenChange={setAddOpen}>
          <DialogTrigger asChild>
            <Button
              size="sm"
              className="bg-primary text-primary-foreground gap-1"
              disabled={subjects.length === 0}
              data-ocid="goals.open_modal_button"
            >
              <Plus className="w-4 h-4" /> Add Goal
            </Button>
          </DialogTrigger>
          <DialogContent
            className="bg-card border-border"
            data-ocid="goals.dialog"
          >
            <DialogHeader>
              <DialogTitle className="font-display text-foreground">
                Add Goal
              </DialogTitle>
            </DialogHeader>
            <GoalForm
              onSubmit={handleCreate}
              onClose={() => setAddOpen(false)}
              isLoading={createGoal.isPending}
              subjects={subjects}
            />
          </DialogContent>
        </Dialog>
      </div>

      {isLoading ? (
        <div className="space-y-3">
          <Skeleton className="h-24" />
          <Skeleton className="h-24" />
          <Skeleton className="h-24" />
        </div>
      ) : goals.length === 0 ? (
        <div
          className="text-center py-16 text-muted-foreground"
          data-ocid="goals.empty_state"
        >
          <Target className="w-8 h-8 mx-auto mb-3 opacity-30" />
          <p className="text-sm">No goals yet. Set a daily or weekly target.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {goals.map((goal, i) => {
            const { mins, target, pct } = getProgress(goal);
            const subject = subjectMap.get(String(goal.subjectId));
            const isComplete = pct >= 100;
            return (
              <Card
                key={String(goal.id)}
                className="bg-card border-border"
                data-ocid={`goals.item.${i + 1}`}
              >
                <CardContent className="p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      {subject && (
                        <span
                          className="w-2.5 h-2.5 rounded-full flex-shrink-0"
                          style={{ backgroundColor: subject.color }}
                        />
                      )}
                      <span className="font-body text-foreground">
                        {subject?.name ?? "Unknown"}
                      </span>
                      <Badge
                        variant="outline"
                        className="text-xs border-border text-muted-foreground capitalize"
                      >
                        {goal.goalType}
                      </Badge>
                      {isComplete && (
                        <Badge className="text-xs bg-primary/20 text-primary border-primary/30">
                          ✓ Done
                        </Badge>
                      )}
                    </div>
                    <div className="flex items-center gap-1">
                      <Dialog
                        open={editGoal?.id === goal.id}
                        onOpenChange={(open) => !open && setEditGoal(null)}
                      >
                        <DialogTrigger asChild>
                          <Button
                            size="icon"
                            variant="ghost"
                            className="w-8 h-8 text-muted-foreground hover:text-foreground"
                            onClick={() => setEditGoal(goal)}
                            data-ocid={`goals.edit_button.${i + 1}`}
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </Button>
                        </DialogTrigger>
                        <DialogContent
                          className="bg-card border-border"
                          data-ocid="goals.dialog"
                        >
                          <DialogHeader>
                            <DialogTitle className="font-display text-foreground">
                              Edit Goal
                            </DialogTitle>
                          </DialogHeader>
                          {editGoal && (
                            <GoalForm
                              initial={{
                                subjectId: String(editGoal.subjectId),
                                targetMinutes: String(editGoal.targetMinutes),
                                goalType: editGoal.goalType,
                              }}
                              onSubmit={handleUpdate}
                              onClose={() => setEditGoal(null)}
                              isLoading={updateGoal.isPending}
                              subjects={subjects}
                            />
                          )}
                        </DialogContent>
                      </Dialog>
                      <Button
                        size="icon"
                        variant="ghost"
                        className="w-8 h-8 text-muted-foreground hover:text-destructive"
                        onClick={() => handleDelete(goal.id)}
                        data-ocid={`goals.delete_button.${i + 1}`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </Button>
                    </div>
                  </div>
                  <div className="space-y-1">
                    <div className="flex justify-between text-xs text-muted-foreground">
                      <span>{mins}m studied</span>
                      <span>Goal: {target}m</span>
                    </div>
                    <Progress
                      value={pct}
                      className="h-2 bg-muted"
                      style={
                        subject
                          ? ({
                              "--progress-color": subject.color,
                            } as React.CSSProperties)
                          : undefined
                      }
                    />
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
