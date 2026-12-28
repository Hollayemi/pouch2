import type { AppNotification } from "../../domain/types";

export type { AppNotification };

export type ListNotificationsResponse = {
  notifications: AppNotification[];
  unread: number;
};
