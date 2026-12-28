import { Capacitor } from '@capacitor/core';
import { LocalNotifications } from '@capacitor/local-notifications';
import type { CheckInLog, Goal, MotivationTone, ReminderSchedule } from '../types';
import { buildPersonalizedNotificationMessage } from '../data/motivationalMessages';

export type NotificationPermissionState = 'granted' | 'denied' | 'default' | 'unsupported';

export async function getNotificationPermission(): Promise<NotificationPermissionState> {
  if (Capacitor.isNativePlatform()) {
    try {
      const status = await LocalNotifications.checkPermissions();
      if (status.display === 'granted') return 'granted';
      if (status.display === 'denied') return 'denied';
      return 'default';
    } catch {
      return 'unsupported';
    }
  }

  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  return Notification.permission;
}

export async function requestNotificationPermission(): Promise<NotificationPermissionState> {
  if (Capacitor.isNativePlatform()) {
    try {
      const result = await LocalNotifications.requestPermissions();
      return result.display === 'granted' ? 'granted' : 'denied';
    } catch {
      return 'unsupported';
    }
  }

  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }

  try {
    const result = await Notification.requestPermission();
    return result;
  } catch {
    return 'denied';
  }
}

/**
 * Envia uma notificação motivacional imediata (teste ou disparo no horário).
 */
export async function sendImmediateNotification(
  title: string,
  body: string
): Promise<{ delivered: 'native' | 'web' | 'in_app' }> {
  if (Capacitor.isNativePlatform()) {
    try {
      const perm = await LocalNotifications.checkPermissions();
      if (perm.display === 'granted') {
        await LocalNotifications.schedule({
          notifications: [
            {
              id: Math.floor(Date.now() % 2000000000),
              title,
              body,
              schedule: { at: new Date(Date.now() + 800) },
            },
          ],
        });
        return { delivered: 'native' };
      }
    } catch {
      // Cai para notificação interna na UI
    }
  }

  if (
    typeof window !== 'undefined' &&
    'Notification' in window &&
    Notification.permission === 'granted'
  ) {
    try {
      new Notification(title, {
        body,
        icon: '/icon-192.png',
        badge: '/icon-192.png',
      });
      return { delivered: 'web' };
    } catch {
      // Alguns WebViews/iframes bloqueiam construtor Notification; cai para in_app
    }
  }

  return { delivered: 'in_app' };
}

/**
 * Sincroniza agendamentos recorrentes no Android nativo via Capacitor LocalNotifications.
 */
export async function syncNativeReminders(
  enabled: boolean,
  reminders: ReminderSchedule[],
  tone: MotivationTone,
  goals: Goal[],
  checkIns: CheckInLog[],
  pendingTodayCount: number
): Promise<void> {
  if (!Capacitor.isNativePlatform()) return;

  try {
    const pending = await LocalNotifications.getPending();
    if (pending.notifications.length > 0) {
      await LocalNotifications.cancel({
        notifications: pending.notifications.map((n) => ({ id: n.id })),
      });
    }

    if (!enabled) return;

    const perm = await LocalNotifications.checkPermissions();
    if (perm.display !== 'granted') return;

    const toSchedule: Array<{
      id: number;
      title: string;
      body: string;
      schedule: { on: { weekday: number; hour: number; minute: number }; allowWhileIdle: boolean };
    }> = [];

    let numericId = 1000;
    for (const reminder of reminders) {
      if (!reminder.enabled) continue;
      const [hourStr, minuteStr] = reminder.time.split(':');
      const hour = Number(hourStr);
      const minute = Number(minuteStr);
      if (!Number.isFinite(hour) || !Number.isFinite(minute)) continue;

      const msg = buildPersonalizedNotificationMessage(
        tone,
        goals,
        checkIns,
        pendingTodayCount,
        reminder.goalId
      );

      for (const day of reminder.activeDays) {
        // Capacitor weekday: 1 = Domingo .. 7 = Sábado
        toSchedule.push({
          id: numericId++,
          title: `${reminder.label} · ${msg.title}`,
          body: msg.body,
          schedule: {
            on: {
              weekday: day + 1,
              hour,
              minute,
            },
            allowWhileIdle: true,
          },
        });
      }
    }

    if (toSchedule.length > 0) {
      await LocalNotifications.schedule({ notifications: toSchedule });
    }
  } catch {
    // Mantém app estável mesmo se o plugin nativo não responder em preview
  }
}
