export type KitchenTableMode = 'CHEF' | 'QNA' | 'NOTICE';

export interface KitchenTableRsvp {
  userId: string;
  userName: string;
  attending: boolean;
  note: string;
  updatedAt: string;
}

export interface KitchenTableMeal {
  dishName: string;
  servingTime: string;
  extraPlates: number;
  chefId: string;
  chefName: string;
  broadcastAt: string;
  status: 'ACTIVE';
  rsvps: KitchenTableRsvp[];
}

export interface KitchenTableNoticeAck {
  userId: string;
  userName: string;
  acknowledgedAt: string;
}

export interface KitchenTableNotice {
  noticeId: string;
  title: string;
  urgency: string;
  authorId: string;
  authorName: string;
  broadcastAt: string;
  acknowledgments: KitchenTableNoticeAck[];
}

export interface KitchenTableQnaReply {
  replyId: string;
  userId: string;
  userName: string;
  text: string;
  createdAt: string;
}

export interface KitchenTableQna {
  qnaId: string;
  question: string;
  category: string;
  authorId: string;
  authorName: string;
  broadcastAt: string;
  replies: KitchenTableQnaReply[];
}

export interface KitchenTableState {
  activeMode?: KitchenTableMode;
  meal?: KitchenTableMeal;
  notice?: KitchenTableNotice;
  qna?: KitchenTableQna;
  dishName?: string;
  servingTime?: string;
  extraPlates?: number;
  chefId?: string;
  chefName?: string;
  broadcastAt?: string;
  status?: 'ACTIVE';
  rsvps?: KitchenTableRsvp[];
  updatedAt?: string;
}

export interface KitchenTableBroadcastPayload {
  title?: string;
  urgency?: string;
  question?: string;
  category?: string;
  dishName?: string;
  servingTime?: string;
  extraPlates?: number;
}

export interface KitchenTableBroadcastDto {
  mode?: KitchenTableMode;
  payload?: KitchenTableBroadcastPayload;
  dishName?: string;
  servingTime?: string;
  extraPlates?: number;
}

export interface HouseholdUpdateData {
  name?: string;
  settings?: Record<string, unknown>;
}

export interface LedgerExpenseRow {
  expenseId: string;
  description: string | null;
  amount: number;
  createdAt: Date;
  paidBy?: { name: string; email: string } | null;
}

export interface LedgerSettlementRow {
  settlementId: string;
  amount: number;
  createdAt: Date;
  fromUser: { name: string; email: string };
  toUser: { name: string; email: string };
}

export interface LedgerChoreRow {
  choreId: string;
  description: string | null;
  nextDue: Date;
  completed: boolean;
  assignedTo?: { name: string; email: string } | null;
}

export interface LedgerData {
  expenses: LedgerExpenseRow[];
  settlements: LedgerSettlementRow[];
  chores: LedgerChoreRow[];
}

export interface LedgerExportCsvResult {
  csv: string;
  filename: string;
}
