import type { Principal } from "@icp-sdk/core/principal";
export interface Some<T> {
    __kind__: "Some";
    value: T;
}
export interface None {
    __kind__: "None";
}
export type Option<T> = Some<T> | None;
export interface Goal {
    id: GoalId;
    goalType: string;
    targetMinutes: bigint;
    subjectId: SubjectId;
}
export interface StudySession {
    id: SessionId;
    startTime: bigint;
    durationMinutes: bigint;
    subjectId: SubjectId;
    notes: string;
}
export type SessionId = bigint;
export type SubjectId = bigint;
export interface Subject {
    id: SubjectId;
    name: string;
    color: string;
}
export type GoalId = bigint;
export interface backendInterface {
    createGoal(subjectId: SubjectId, targetMinutes: bigint, goalType: string): Promise<GoalId>;
    createSession(subjectId: SubjectId, startTime: bigint, durationMinutes: bigint, notes: string): Promise<SessionId>;
    createSubject(name: string, color: string): Promise<SubjectId>;
    deleteGoal(id: GoalId): Promise<void>;
    deleteSubject(id: SubjectId): Promise<void>;
    getAllGoals(): Promise<Array<Goal>>;
    getAllSessions(): Promise<Array<StudySession>>;
    getAllSubjects(): Promise<Array<Subject>>;
    getGoal(id: GoalId): Promise<Goal>;
    getSession(id: SessionId): Promise<StudySession>;
    getSessionsBySubject(subjectId: SubjectId): Promise<Array<StudySession>>;
    getSubject(id: SubjectId): Promise<Subject>;
    updateGoal(id: GoalId, subjectId: SubjectId, targetMinutes: bigint, goalType: string): Promise<void>;
    updateSubject(id: SubjectId, name: string, color: string): Promise<void>;
}
