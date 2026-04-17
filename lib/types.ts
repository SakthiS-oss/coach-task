export type Priority = "high" | "medium" | "low";
export type Status   = "todo" | "inprogress" | "done";
export type RecurInterval = "days" | "weeks" | "months";

export interface Comment {
  author: string;
  role: "admin" | "coach";
  text: string;
  createdAt: string;
}

export interface ProgressNote {
  author: string;
  text: string;
  createdAt: string;
}

export interface TaskFile {
  name: string;
  url: string;
  size: number;
  uploadedBy: string;
  uploadedAt: string;
}

export interface RecurConfig {
  enabled: boolean;
  interval: number;
  unit: RecurInterval;
}

export interface Task {
  _id: string;
  title: string;
  description: string;
  priority: Priority;
  status: Status;
  dueDate: string;
  dueTime: string;
  assignedCoachId: string;
  assignedCoachName: string;
  comments: Comment[];
  progressNotes: ProgressNote[];
  files: TaskFile[];
  recur: RecurConfig;
  templateId?: string;
  createdAt: string;
  updatedAt: string;
  completedAt?: string;
}

export interface TaskTemplate {
  _id: string;
  title: string;
  description: string;
  priority: Priority;
  createdAt: string;
}

export interface Coach {
  _id: string;
  name: string;
  passwordHash: string;
  email?: string;
  phone?: string;
}
