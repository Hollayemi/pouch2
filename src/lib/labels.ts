import { ArrowDownToLine, ArrowRightLeft, ArrowUpRight, BookOpen, Bus, House, Lock, Plus, Receipt, ReceiptText, RotateCcw, Smartphone, Undo2, Utensils, WalletCards, Wifi } from 'lucide-react-native';
import type { Tone } from '../components/kit/kit';
import type { HistoryItem, HistoryKind } from '../domain/selectors';
import type { PayoutStatus, PouchBalanceState, RefundReason, RefundStatus, ScheduleStatus } from '../domain/types';
import type { IconType } from '../types';

export const POUCH_CATEGORIES: Array<[string, IconType]> = [
  ['Feeding', Utensils],
  ['Transport', Bus],
  ['Rent', House],
  ['Data', Wifi],
  ['Bills', ReceiptText],
  ['Subscriptions', Smartphone],
  ['School', BookOpen],
  ['Others', Plus],
];

export const categoryIcon = (category: string): IconType => POUCH_CATEGORIES.find(([name]) => name === category)?.[1] ?? WalletCards;

export const BALANCE_STATE: Record<PouchBalanceState, { label: string; tone: Tone }> = {
  UNFUNDED: { label: 'EMPTY', tone: 'neutral' },
  FUNDED_UNSCHEDULED: { label: 'READY TO SCHEDULE', tone: 'info' },
  PARTIALLY_ALLOCATED: { label: 'PARTLY SCHEDULED', tone: 'success' },
  FULLY_ALLOCATED: { label: 'FULLY SCHEDULED', tone: 'success' },
  EXCEPTION: { label: 'NEEDS ATTENTION', tone: 'warn' },
};

export const PAYOUT_STATUS: Record<PayoutStatus, { label: string; tone: Tone }> = {
  SCHEDULED: { label: 'SCHEDULED', tone: 'neutral' },
  PROCESSING: { label: 'PROCESSING', tone: 'info' },
  PENDING_CONFIRMATION: { label: 'PENDING', tone: 'info' },
  SUCCESSFUL: { label: 'SENT', tone: 'success' },
  FAILED: { label: 'RETRYING', tone: 'warn' },
  REVIEW_REQUIRED: { label: 'UNDER REVIEW', tone: 'warn' },
  REVERSED: { label: 'CANCELLED', tone: 'neutral' },
};

export const SCHEDULE_STATUS: Record<ScheduleStatus, { label: string; tone: Tone }> = {
  DRAFT: { label: 'DRAFT', tone: 'neutral' },
  ACTIVE: { label: 'ACTIVE', tone: 'success' },
  COMPLETED: { label: 'COMPLETED', tone: 'info' },
  EXCEPTION: { label: 'NEEDS ATTENTION', tone: 'warn' },
  CANCELLED: { label: 'CANCELLED', tone: 'neutral' },
};

export const REFUND_STATUS: Record<RefundStatus, { label: string; tone: Tone }> = {
  SUBMITTED: { label: 'SUBMITTED', tone: 'info' },
  UNDER_REVIEW: { label: 'UNDER REVIEW', tone: 'info' },
  APPROVED: { label: 'APPROVED', tone: 'success' },
  REJECTED: { label: 'DECLINED', tone: 'danger' },
  PROCESSING: { label: 'PROCESSING', tone: 'info' },
  COMPLETED: { label: 'COMPLETED', tone: 'success' },
  FAILED: { label: 'FAILED', tone: 'danger' },
};

export const REFUND_REASONS: Array<{ value: RefundReason; title: string; description: string }> = [
  { value: 'emergency', title: 'Emergency', description: 'An urgent need that cannot wait for the schedule.' },
  { value: 'sent_in_error', title: 'Deposited in error', description: 'Money was deposited by mistake or for the wrong amount.' },
  { value: 'legal', title: 'Legally required', description: 'A legal or regulatory reason to return the money.' },
  { value: 'other', title: 'Something else', description: 'Tell us what happened and we will review it.' },
];

export const HISTORY_ICON: Record<HistoryKind, IconType> = {
  deposit: ArrowDownToLine,
  funding: ArrowRightLeft,
  payout: ArrowUpRight,
  fee: Receipt,
  reservation: Lock,
  refund: Undo2,
  reversal: RotateCcw,
};

export const HISTORY_STATUS: Record<HistoryItem['status'], { label: string; tone: Tone } | null> = {
  completed: null,
  pending: { label: 'PENDING', tone: 'info' },
  failed: { label: 'FAILED', tone: 'danger' },
  review: { label: 'UNDER REVIEW', tone: 'warn' },
};

export const frequencyLabel = (frequency: 'daily' | 'weekly', pattern: 'every_day' | 'weekdays_only') =>
  frequency === 'weekly' ? (pattern === 'weekdays_only' ? 'Weekly, on weekdays' : 'Weekly') : pattern === 'weekdays_only' ? 'Daily, weekdays only' : 'Daily, every day';
