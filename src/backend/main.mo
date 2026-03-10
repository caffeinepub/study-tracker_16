import Array "mo:core/Array";
import Text "mo:core/Text";
import Map "mo:core/Map";
import List "mo:core/List";
import Iter "mo:core/Iter";
import Int "mo:core/Int";
import Nat "mo:core/Nat";
import Time "mo:core/Time";
import Runtime "mo:core/Runtime";
import Order "mo:core/Order";

actor {
  // Types
  type SubjectId = Nat;
  type SessionId = Nat;
  type GoalId = Nat;

  type Subject = {
    id : SubjectId;
    name : Text;
    color : Text;
  };

  type StudySession = {
    id : SessionId;
    subjectId : SubjectId;
    startTime : Int; // Time in nanoseconds since epoch
    durationMinutes : Nat;
    notes : Text;
  };

  type Goal = {
    id : GoalId;
    subjectId : SubjectId;
    targetMinutes : Nat;
    goalType : Text; // "daily" or "weekly"
  };

  module Subject {
    public func compare(subject1 : Subject, subject2 : Subject) : Order.Order {
      Nat.compare(subject1.id, subject2.id);
    };
  };

  module StudySession {
    public func compare(session1 : StudySession, session2 : StudySession) : Order.Order {
      Int.compare(session1.startTime, session2.startTime);
    };
  };

  // State
  let subjects = Map.empty<SubjectId, Subject>();
  let sessions = Map.empty<SessionId, StudySession>();
  let goals = Map.empty<GoalId, Goal>();

  var nextSubjectId = 1;
  var nextSessionId = 1;
  var nextGoalId = 1;

  // Subjects CRUD
  public shared ({ caller }) func createSubject(name : Text, color : Text) : async SubjectId {
    let id = nextSubjectId;
    let subject : Subject = {
      id;
      name;
      color;
    };
    subjects.add(id, subject);
    nextSubjectId += 1;
    id;
  };

  public query ({ caller }) func getSubject(id : SubjectId) : async Subject {
    switch (subjects.get(id)) {
      case (null) { Runtime.trap("Subject not found") };
      case (?subject) { subject };
    };
  };

  public shared ({ caller }) func updateSubject(id : SubjectId, name : Text, color : Text) : async () {
    if (not subjects.containsKey(id)) {
      Runtime.trap("Subject not found");
    };
    let updated : Subject = {
      id;
      name;
      color;
    };
    subjects.add(id, updated);
  };

  public shared ({ caller }) func deleteSubject(id : SubjectId) : async () {
    if (not subjects.containsKey(id)) {
      Runtime.trap("Subject not found");
    };
    subjects.remove(id);
  };

  public query ({ caller }) func getAllSubjects() : async [Subject] {
    subjects.values().toArray().sort();
  };

  // Study Sessions
  public shared ({ caller }) func createSession(subjectId : SubjectId, startTime : Int, durationMinutes : Nat, notes : Text) : async SessionId {
    if (not subjects.containsKey(subjectId)) {
      Runtime.trap("Invalid subject ID");
    };
    let id = nextSessionId;
    let session : StudySession = {
      id;
      subjectId;
      startTime;
      durationMinutes;
      notes;
    };
    sessions.add(id, session);
    nextSessionId += 1;
    id;
  };

  public query ({ caller }) func getSession(id : SessionId) : async StudySession {
    switch (sessions.get(id)) {
      case (null) { Runtime.trap("Session not found") };
      case (?session) { session };
    };
  };

  public query ({ caller }) func getAllSessions() : async [StudySession] {
    sessions.values().toArray().sort();
  };

  public query ({ caller }) func getSessionsBySubject(subjectId : SubjectId) : async [StudySession] {
    sessions.values().toArray().filter(func(s) { s.subjectId == subjectId }).sort();
  };

  // Goals CRUD
  public shared ({ caller }) func createGoal(subjectId : SubjectId, targetMinutes : Nat, goalType : Text) : async GoalId {
    if (not subjects.containsKey(subjectId)) {
      Runtime.trap("Invalid subject ID");
    };
    let id = nextGoalId;
    let goal : Goal = {
      id;
      subjectId;
      targetMinutes;
      goalType;
    };
    goals.add(id, goal);
    nextGoalId += 1;
    id;
  };

  public query ({ caller }) func getGoal(id : GoalId) : async Goal {
    switch (goals.get(id)) {
      case (null) { Runtime.trap("Goal not found") };
      case (?goal) { goal };
    };
  };

  public shared ({ caller }) func updateGoal(id : GoalId, subjectId : SubjectId, targetMinutes : Nat, goalType : Text) : async () {
    if (not goals.containsKey(id)) {
      Runtime.trap("Goal not found");
    };
    if (not subjects.containsKey(subjectId)) {
      Runtime.trap("Invalid subject ID");
    };
    let updated : Goal = {
      id;
      subjectId;
      targetMinutes;
      goalType;
    };
    goals.add(id, updated);
  };

  public shared ({ caller }) func deleteGoal(id : GoalId) : async () {
    if (not goals.containsKey(id)) {
      Runtime.trap("Goal not found");
    };
    goals.remove(id);
  };

  public query ({ caller }) func getAllGoals() : async [Goal] {
    goals.values().toArray();
  };

  // Helper functions
  func getCurrentDayStart() : Int {
    let now = Time.now();
    let dayNanos = 24 * 60 * 60 * 1_000_000_000;
    now - (now % dayNanos);
  };

  func getCurrentWeekStart() : Int {
    let dayStart = getCurrentDayStart();
    let weekNanos = 7 * 24 * 60 * 60 * 1_000_000_000;
    dayStart - (dayStart % weekNanos);
  };
};
