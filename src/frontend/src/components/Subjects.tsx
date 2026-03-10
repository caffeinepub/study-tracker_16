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
import { Skeleton } from "@/components/ui/skeleton";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import type { Subject } from "../backend.d";
import {
  useCreateSubject,
  useDeleteSubject,
  useSubjects,
  useUpdateSubject,
} from "../hooks/useQueries";

const PRESET_COLORS = [
  "#e8a045",
  "#5b8dd9",
  "#6bc46a",
  "#d96b6b",
  "#9b6bd9",
  "#6bccd9",
  "#d9a66b",
  "#d96bbb",
  "#8dd95b",
  "#d9d96b",
];

function SubjectForm({
  initial,
  onSubmit,
  onClose,
  isLoading,
}: {
  initial?: { name: string; color: string };
  onSubmit: (name: string, color: string) => void;
  onClose: () => void;
  isLoading: boolean;
}) {
  const [name, setName] = useState(initial?.name ?? "");
  const [color, setColor] = useState(initial?.color ?? PRESET_COLORS[0]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    onSubmit(name.trim(), color);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-1.5">
        <Label className="text-muted-foreground text-xs uppercase tracking-widest">
          Name
        </Label>
        <Input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="e.g. Mathematics"
          className="bg-muted border-border text-foreground"
          autoFocus
          data-ocid="subject.input"
        />
      </div>
      <div className="space-y-1.5">
        <Label className="text-muted-foreground text-xs uppercase tracking-widest">
          Color
        </Label>
        <div className="flex gap-2 flex-wrap">
          {PRESET_COLORS.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setColor(c)}
              className="w-7 h-7 rounded-full transition-transform hover:scale-110"
              style={{
                backgroundColor: c,
                outline:
                  color === c ? "2px solid white" : "2px solid transparent",
                outlineOffset: "2px",
              }}
            />
          ))}
        </div>
      </div>
      <DialogFooter className="gap-2">
        <Button
          type="button"
          variant="ghost"
          onClick={onClose}
          className="text-muted-foreground"
          data-ocid="subject.cancel_button"
        >
          Cancel
        </Button>
        <Button
          type="submit"
          disabled={isLoading || !name.trim()}
          className="bg-primary text-primary-foreground"
          data-ocid="subject.submit_button"
        >
          {isLoading ? "Saving..." : "Save"}
        </Button>
      </DialogFooter>
    </form>
  );
}

export default function Subjects() {
  const { data: subjects = [], isLoading } = useSubjects();
  const createSubject = useCreateSubject();
  const updateSubject = useUpdateSubject();
  const deleteSubject = useDeleteSubject();

  const [addOpen, setAddOpen] = useState(false);
  const [editSubject, setEditSubject] = useState<Subject | null>(null);
  const [deleteConfirmId, setDeleteConfirmId] = useState<bigint | null>(null);

  const handleCreate = async (name: string, color: string) => {
    try {
      await createSubject.mutateAsync({ name, color });
      toast.success("Subject created");
      setAddOpen(false);
    } catch {
      toast.error("Failed to create subject");
    }
  };

  const handleUpdate = async (name: string, color: string) => {
    if (!editSubject) return;
    try {
      await updateSubject.mutateAsync({ id: editSubject.id, name, color });
      toast.success("Subject updated");
      setEditSubject(null);
    } catch {
      toast.error("Failed to update subject");
    }
  };

  const handleDelete = async (id: bigint) => {
    try {
      await deleteSubject.mutateAsync(id);
      toast.success("Subject deleted");
      setDeleteConfirmId(null);
    } catch {
      toast.error("Failed to delete subject");
    }
  };

  return (
    <div className="space-y-4 animate-fade-in" data-ocid="subjects.section">
      <div className="flex items-center justify-between">
        <h2 className="font-display text-lg text-foreground">Subjects</h2>
        <Dialog open={addOpen} onOpenChange={setAddOpen}>
          <DialogTrigger asChild>
            <Button
              size="sm"
              className="bg-primary text-primary-foreground gap-1"
              data-ocid="subjects.open_modal_button"
            >
              <Plus className="w-4 h-4" /> Add
            </Button>
          </DialogTrigger>
          <DialogContent
            className="bg-card border-border"
            data-ocid="subjects.dialog"
          >
            <DialogHeader>
              <DialogTitle className="font-display text-foreground">
                Add Subject
              </DialogTitle>
            </DialogHeader>
            <SubjectForm
              onSubmit={handleCreate}
              onClose={() => setAddOpen(false)}
              isLoading={createSubject.isPending}
            />
          </DialogContent>
        </Dialog>
      </div>

      {isLoading ? (
        <div className="space-y-3">
          <Skeleton className="h-16" />
          <Skeleton className="h-16" />
          <Skeleton className="h-16" />
          <Skeleton className="h-16" />
        </div>
      ) : subjects.length === 0 ? (
        <div
          className="text-center py-16 text-muted-foreground"
          data-ocid="subjects.empty_state"
        >
          <p className="text-sm">No subjects yet. Add your first one!</p>
        </div>
      ) : (
        <div className="space-y-2">
          {subjects.map((subject, i) => (
            <Card
              key={String(subject.id)}
              className="bg-card border-border hover:border-primary/40 transition-colors"
              data-ocid={`subjects.item.${i + 1}`}
            >
              <CardContent className="p-4 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <span
                    className="w-3 h-3 rounded-full flex-shrink-0"
                    style={{ backgroundColor: subject.color }}
                  />
                  <span className="font-body text-foreground">
                    {subject.name}
                  </span>
                </div>
                <div className="flex items-center gap-1">
                  <Dialog
                    open={editSubject?.id === subject.id}
                    onOpenChange={(open) => !open && setEditSubject(null)}
                  >
                    <DialogTrigger asChild>
                      <Button
                        size="icon"
                        variant="ghost"
                        className="w-8 h-8 text-muted-foreground hover:text-foreground"
                        onClick={() => setEditSubject(subject)}
                        data-ocid={`subjects.edit_button.${i + 1}`}
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </Button>
                    </DialogTrigger>
                    <DialogContent
                      className="bg-card border-border"
                      data-ocid="subjects.dialog"
                    >
                      <DialogHeader>
                        <DialogTitle className="font-display text-foreground">
                          Edit Subject
                        </DialogTitle>
                      </DialogHeader>
                      {editSubject && (
                        <SubjectForm
                          initial={{
                            name: editSubject.name,
                            color: editSubject.color,
                          }}
                          onSubmit={handleUpdate}
                          onClose={() => setEditSubject(null)}
                          isLoading={updateSubject.isPending}
                        />
                      )}
                    </DialogContent>
                  </Dialog>

                  <Dialog
                    open={deleteConfirmId === subject.id}
                    onOpenChange={(open) => !open && setDeleteConfirmId(null)}
                  >
                    <DialogTrigger asChild>
                      <Button
                        size="icon"
                        variant="ghost"
                        className="w-8 h-8 text-muted-foreground hover:text-destructive"
                        onClick={() => setDeleteConfirmId(subject.id)}
                        data-ocid={`subjects.delete_button.${i + 1}`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </Button>
                    </DialogTrigger>
                    <DialogContent
                      className="bg-card border-border"
                      data-ocid="subjects.dialog"
                    >
                      <DialogHeader>
                        <DialogTitle className="font-display text-foreground">
                          Delete Subject?
                        </DialogTitle>
                      </DialogHeader>
                      <p className="text-muted-foreground text-sm">
                        Are you sure? This will remove{" "}
                        <strong className="text-foreground">
                          {subject.name}
                        </strong>
                        . Sessions using this subject will also be affected.
                      </p>
                      <DialogFooter className="gap-2">
                        <Button
                          variant="ghost"
                          onClick={() => setDeleteConfirmId(null)}
                          className="text-muted-foreground"
                          data-ocid="subjects.cancel_button"
                        >
                          Cancel
                        </Button>
                        <Button
                          variant="destructive"
                          onClick={() => handleDelete(subject.id)}
                          disabled={deleteSubject.isPending}
                          data-ocid="subjects.confirm_button"
                        >
                          Delete
                        </Button>
                      </DialogFooter>
                    </DialogContent>
                  </Dialog>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
