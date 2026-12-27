export type UserRole = "student" | "warden" | "director" | "admin" | "parent";

export interface User {
  _id?: string;
  id?: string;
  name: string;
  email: string;
  role: UserRole;
  studentId?: string;
  phone?: string;
  roomNumber?: string;
  block?: string;
  department?: string;
  year?: string;
  bloodGroup?: string;
  emergencyContact?: string;
  profilePhoto?: string;
}

export interface Room {
  _id: string;
  roomNumber: string;
  block: string;
  hostelName?: string;
  acType?: "AC" | "Non-AC";
  floor: number;
  capacity: number;
  occupiedBeds: number;
  status: "available" | "full" | "maintenance";
  side?: string;
  view?: string;
  facilities?: string[];
  occupants?: User[];
}

export interface FeeRecord {
  _id: string;
  feeType: string;
  amount: number;
  status: "pending" | "paid";
  dueDate: string;
  paymentDate?: string;
  receiptNumber?: string;
  transactionId?: string;
  student?: User;
}

export interface LeaveRecord {
  _id: string;
  leaveType: string;
  fromDate: string;
  toDate: string;
  destination?: string;
  reason: string;
  status: "pending" | "approved" | "rejected";
  remarks?: string;
  student?: User;
}

export interface ComplaintRecord {
  _id: string;
  title: string;
  category: string;
  priority: string;
  description: string;
  status: "pending" | "in-progress" | "resolved";
  trackingId?: string;
  adminResponse?: string;
  roomNumber?: string;
  createdAt: string;
  student?: User;
}

export interface MessDay {
  _id?: string;
  day: string;
  breakfast: string;
  lunch: string;
  snacks: string;
  dinner: string;
}

export interface NotificationItem {
  _id: string;
  title: string;
  message: string;
  category: string;
  priority: string;
  isRead?: boolean;
  createdAt: string;
}

export interface ChatAction {
  label: string;
  path: string;
  actionType: "navigate" | "escalate";
  requiresConfirm: boolean;
}

export interface ChatMessage {
  _id: string;
  role: "user" | "assistant";
  text: string;
  mode?: "ai" | "fallback";
  actions?: ChatAction[];
  feedback?: "helpful" | "unhelpful" | null;
  createdAt: string;
}
