import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BarChart3,
  CheckSquare,
  SlidersHorizontal,
  Target,
} from 'lucide-react';
import type {
  AppSettings,
  CheckInLog,
  Goal,
  GoalCategory,
  ImpulsoData,
  ReminderSchedule,
  TabId,
  ToastMessage,
  WeekdayIndex,
} from './types';
import { createSeedData } from './data/seed';
import { buildPersonalizedNotificationMessage } from './data/motivationalMessages';
import {
  formatTimeNow,
  getWeekdayIndex,
  toLocalDateKey,
} from './utils/dates';
import {
  getCompletedAmountForGoalOnDate,
  getGoalsForDate,
  isGoalCompletedOnDate,
} from './utils/routineEngine';
import {
  loadAppState,
  resetToSeedState,
  saveAppState,
} from './services/storage';
import {
  copyTextSafe,
  exportBackupJson,
  exportReportCsv,
  mergeImpulsoData,
  serializeBackupJson,
} from './services/portability';
import {
  getNotificationPermission,
  requestNotificationPermission,
  sendImmediateNotification,
  syncNativeReminders,
  type NotificationPermissionState,
} from './services/notifications';
import { AppLogo } from './components/AppLogo';
import { TodayTab } from './components/TodayTab';
import { GoalsTab } from './components/GoalsTab';
import { ProgressTab } from './components/ProgressTab';
import { SettingsTab } from './components/SettingsTab';
import { GoalModal } from './components/GoalModal';
import { ReminderModal } from './components/ReminderModal';
import { ConfirmModal } from './components/ConfirmModal';
import { Toast } from './components/Toast';

const THEME_META_COLOR: Record<AppSettings['theme'], string> = {
  dark: '#090D14',
  light: '#F4F7FA',
  colorful: '#14102B',
};

function createId(prefix: string): string {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}

export default function App() {
  const [data, setData] = useState<ImpulsoData>(() => createSeedData());
  const [hydrated, setHydrated] = useState(false);
  const [activeTab, setActiveTab] = useState<TabId>('today');
  const [selectedDate, setSelectedDate] = useState<string>(() => toLocalDateKey());

  const [toast, setToast] = useState<ToastMessage | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const [notificationPermission, setNotificationPermission] =
    useState<NotificationPermissionState>('default');
  const firedMinuteRef = useRef<string>('');

  const [goalModalState, setGoalModalState] = useState<{
    open: boolean;
    editing: Goal | null;
  }>({ open: false, editing: null });

  const [reminderModalState, setReminderModalState] = useState<{
    open: boolean;
    editing: ReminderSchedule | null;
  }>({ open: false, editing: null });

  const [confirmState, setConfirmState] = useState<{
    open: boolean;
    title: string;
    message: string;
    confirmLabel: string;
    onConfirm: () => void;
  } | null>(null);

  const showToast = useCallback(
    (text: string, kind: ToastMessage['kind'] = 'success') => {
      if (toastTimerRef.current) {
        window.clearTimeout(toastTimerRef.current);
      }
      setToast({ id: createId('toast'), text, kind });
      toastTimerRef.current = window.setTimeout(() => {
        setToast(null);
      }, 3600);
    },
    []
  );

  // Carrega dados persistidos (IndexedDB + localStorage)
  useEffect(() => {
    let active = true;
    loadAppState().then((loaded) => {
      if (!active) return;
      setData(loaded);
      setHydrated(true);
    });
    getNotificationPermission().then((perm) => {
      if (active) setNotificationPermission(perm);
    });
    return () => {
      active = false;
    };
  }, []);

  // Salva automaticamente após hidratação
  useEffect(() => {
    if (!hydrated) return;
    void saveAppState(data);
  }, [data, hydrated]);

  // Aplica tema semântico
  useEffect(() => {
    const theme = data.settings.theme;
    const root = document.documentElement;
    root.setAttribute('data-theme', theme);
    if (theme === 'light') {
      root.classList.remove('dark');
    } else {
      root.classList.add('dark');
    }

    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', THEME_META_COLOR[theme]);
    }
  }, [data.settings.theme]);

  const todayKey = toLocalDateKey();

  const pendingTodayCount = useMemo(() => {
    const todayGoals = getGoalsForDate(data.goals, todayKey);
    return todayGoals.filter(
      (goal) => !isGoalCompletedOnDate(goal, data.checkIns, todayKey)
    ).length;
  }, [data.goals, data.checkIns, todayKey]);

  // Sincroniza notificações locais no Android nativo (Capacitor)
  useEffect(() => {
    if (!hydrated) return;
    void syncNativeReminders(
      data.settings.notificationsEnabled,
      data.reminders,
      data.settings.tone,
      data.goals,
      data.checkIns,
      pendingTodayCount
    );
  }, [
    hydrated,
    data.settings.notificationsEnabled,
    data.settings.tone,
    data.reminders,
    data.goals,
    data.checkIns,
    pendingTodayCount,
  ]);

  // Agendador ativo na Web
  useEffect(() => {
    if (!data.settings.notificationsEnabled) return;

    const tick = () => {
      const nowTime = formatTimeNow();
      const nowDate = toLocalDateKey();
      const stamp = `${nowDate}_${nowTime}`;
      if (firedMinuteRef.current === stamp) return;

      const weekday = getWeekdayIndex(nowDate);
      const due = data.reminders.find(
        (r) =>
          r.enabled &&
          r.time === nowTime &&
          r.activeDays.includes(weekday)
      );

      if (!due) return;
      firedMinuteRef.current = stamp;

      const msg = buildPersonalizedNotificationMessage(
        data.settings.tone,
        data.goals,
        data.checkIns,
        pendingTodayCount,
        due.goalId
      );
      void sendImmediateNotification(`${due.label} · ${msg.title}`, msg.body).then(
        () => {
          showToast(`${due.label}: ${msg.body}`, 'info');
        }
      );
    };

    const interval = window.setInterval(tick, 20000);
    return () => window.clearInterval(interval);
  }, [
    data.settings.notificationsEnabled,
    data.settings.tone,
    data.reminders,
    data.goals,
    data.checkIns,
    pendingTodayCount,
    showToast,
  ]);

  const handleUpdateSettings = (patch: Partial<AppSettings>) => {
    setData((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        ...patch,
      },
    }));
  };

  const handleRequestNotificationToggle = async (nextEnabled: boolean) => {
    if (!nextEnabled) {
      handleUpdateSettings({ notificationsEnabled: false });
      showToast('Lembretes motivacionais pausados.', 'info');
      return;
    }

    const perm = await requestNotificationPermission();
    setNotificationPermission(perm);
    handleUpdateSettings({ notificationsEnabled: true });

    if (perm === 'granted') {
      showToast('Notificações personalizadas ativadas!', 'success');
    } else if (perm === 'denied') {
      showToast(
        'Permissão bloqueada no navegador. Avisos aparecerão dentro do app.',
        'warning'
      );
    } else {
      showToast('Lembretes ativados em modo alerta interno.', 'info');
    }
  };

  const handleSendTestNotification = async () => {
    const msg = buildPersonalizedNotificationMessage(
      data.settings.tone,
      data.goals,
      data.checkIns,
      pendingTodayCount
    );
    const res = await sendImmediateNotification(msg.title, msg.body);
    if (res.delivered === 'native' || res.delivered === 'web') {
      showToast('Notificação enviada!', 'success');
    } else {
      showToast(`${msg.title} — ${msg.body}`, 'info');
    }
  };

  const handleSaveGoal = (
    payload: {
      title: string;
      category: GoalCategory;
      targetValue: number;
      unit: string;
      activeDays: WeekdayIndex[];
      notes: string;
    },
    editingId: string | null
  ) => {
    const nowIso = new Date().toISOString();

    setData((prev) => {
      if (editingId) {
        return {
          ...prev,
          goals: prev.goals.map((g) =>
            g.id === editingId
              ? {
                  ...g,
                  title: payload.title,
                  category: payload.category,
                  targetValue: payload.targetValue,
                  unit: payload.unit,
                  activeDays: payload.activeDays,
                  notes: payload.notes || undefined,
                  updatedAt: nowIso,
                }
              : g
          ),
        };
      }

      const created: Goal = {
        id: createId('goal'),
        title: payload.title,
        category: payload.category,
        targetValue: payload.targetValue,
        unit: payload.unit,
        startDate: todayKey,
        activeDays: payload.activeDays,
        completedDates: [],
        enabled: true,
        notes: payload.notes || undefined,
        createdAt: nowIso,
        updatedAt: nowIso,
      };

      return {
        ...prev,
        goals: [created, ...prev.goals],
      };
    });

    setGoalModalState({ open: false, editing: null });
    showToast(
      editingId
        ? 'Meta atualizada com sucesso.'
        : 'Meta criada para hoje e para os próximos dias!'
    );
  };

  const handleRequestDeleteGoal = (goal: Goal) => {
    setConfirmState({
      open: true,
      title: 'Excluir meta',
      message: `Deseja remover "${goal.title}"?`,
      confirmLabel: 'Excluir',
      onConfirm: () => {
        setData((prev) => ({
          ...prev,
          goals: prev.goals.filter((g) => g.id !== goal.id),
          reminders: prev.reminders.map((r) =>
            r.goalId === goal.id ? { ...r, goalId: null } : r
          ),
        }));
        setConfirmState(null);
        showToast('Meta excluída.', 'info');
      },
    });
  };

  const handleLogGoalAmount = (
    goal: Goal,
    delta: number,
    dateKey: string
  ) => {
    if (delta === 0) return;
    const nowIso = new Date().toISOString();
    let justCompleted = false;

    setData((prev) => {
      const currentLogged = getCompletedAmountForGoalOnDate(
        prev.checkIns,
        goal.id,
        dateKey
      );
      const nextTotal = Math.max(
        0,
        Number((currentLogged + delta).toFixed(2))
      );
      const effectiveDelta = Number((nextTotal - currentLogged).toFixed(2));

      const nextCheckIns: CheckInLog[] =
        effectiveDelta !== 0
          ? [
              {
                id: createId('log'),
                date: dateKey,
                goalId: goal.id,
                title: goal.title,
                amount: effectiveDelta,
                unit: goal.unit,
                timestamp: nowIso,
              },
              ...prev.checkIns,
            ]
          : prev.checkIns;

      const reachedTarget = nextTotal >= goal.targetValue;

      const nextGoals = prev.goals.map((g) => {
        if (g.id !== goal.id) return g;
        const alreadyCompleted = g.completedDates.includes(dateKey);
        if (reachedTarget && !alreadyCompleted) {
          justCompleted = true;
          return {
            ...g,
            completedDates: [...g.completedDates, dateKey].sort(),
            updatedAt: nowIso,
          };
        }
        if (!reachedTarget && alreadyCompleted) {
          return {
            ...g,
            completedDates: g.completedDates.filter((d) => d !== dateKey),
            updatedAt: nowIso,
          };
        }
        return g;
      });

      return {
        ...prev,
        goals: nextGoals,
        checkIns: nextCheckIns,
      };
    });

    if (justCompleted) {
      showToast(`Parabéns! "${goal.title}" concluída!`, 'success');
    }
  };

  const handleSaveReminder = (
    payload: {
      time: string;
      label: string;
      activeDays: WeekdayIndex[];
      goalId: string | null;
      enabled: boolean;
    },
    editingId: string | null
  ) => {
    setData((prev) => {
      if (editingId) {
        return {
          ...prev,
          reminders: prev.reminders.map((r) =>
            r.id === editingId ? { ...r, ...payload } : r
          ),
        };
      }
      return {
        ...prev,
        reminders: [...prev.reminders, { id: createId('rem'), ...payload }],
      };
    });
    setReminderModalState({ open: false, editing: null });
    showToast(editingId ? 'Lembrete atualizado.' : 'Novo lembrete agendado.');
  };

  const handleToggleReminder = (rem: ReminderSchedule) => {
    setData((prev) => ({
      ...prev,
      reminders: prev.reminders.map((r) =>
        r.id === rem.id ? { ...r, enabled: !r.enabled } : r
      ),
    }));
  };

  const handleRequestDeleteReminder = (rem: ReminderSchedule) => {
    setConfirmState({
      open: true,
      title: 'Excluir lembrete',
      message: `Deseja remover o lembrete "${rem.label}" das ${rem.time}?`,
      confirmLabel: 'Excluir',
      onConfirm: () => {
        setData((prev) => ({
          ...prev,
          reminders: prev.reminders.filter((r) => r.id !== rem.id),
        }));
        setConfirmState(null);
        showToast('Lembrete excluído.', 'info');
      },
    });
  };

  const handleExportJson = async () => {
    try {
      const mode = await exportBackupJson(data);
      showToast(
        mode === 'native_share'
          ? 'Backup JSON pronto para compartilhar.'
          : 'Backup JSON baixado no dispositivo.'
      );
    } catch {
      showToast('Erro ao exportar JSON. Use a opção de copiar texto.', 'error');
    }
  };

  const handleExportCsv = async () => {
    try {
      const mode = await exportReportCsv(data);
      showToast(
        mode === 'native_share'
          ? 'Relatório CSV pronto para compartilhar.'
          : 'Relatório CSV baixado no dispositivo.'
      );
    } catch {
      showToast('Não foi possível exportar o relatório CSV.', 'error');
    }
  };

  const handleCopyJsonText = async () => {
    const ok = await copyTextSafe(serializeBackupJson(data));
    if (ok) {
      showToast('Backup JSON copiado para a área de transferência.');
    } else {
      showToast('Abra a opção de texto manual para copiar o JSON.', 'warning');
    }
  };

  const handleImportData = (
    incoming: ImpulsoData,
    mode: 'merge' | 'replace'
  ) => {
    if (mode === 'replace') {
      setData(incoming);
      showToast('Todos os dados foram substituídos pelo backup.');
    } else {
      setData((prev) => mergeImpulsoData(prev, incoming));
      showToast('Backup mesclado com seus dados atuais.');
    }
  };

  const handleRequestResetSeed = () => {
    setConfirmState({
      open: true,
      title: 'Restaurar dados iniciais',
      message:
        'Isso substituirá suas metas pelos exemplos iniciais do Impulso.',
      confirmLabel: 'Restaurar',
      onConfirm: () => {
        void resetToSeedState().then((fresh) => {
          setData(fresh);
          setConfirmState(null);
          showToast('Exemplos iniciais restaurados.', 'info');
        });
      },
    });
  };

  const navItems: Array<{
    id: TabId;
    label: string;
    icon: React.ReactNode;
  }> = [
    { id: 'today', label: 'Hoje', icon: <CheckSquare className="w-5 h-5" /> },
    { id: 'goals', label: 'Metas', icon: <Target className="w-5 h-5" /> },
    { id: 'progress', label: 'Evolução', icon: <BarChart3 className="w-5 h-5" /> },
    {
      id: 'settings',
      label: 'Ajustes',
      icon: <SlidersHorizontal className="w-5 h-5" />,
    },
  ];

  const handleSwitchTab = (tab: TabId) => {
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="app-root">
      {/* Faixa fixa superior de proteção contra a barra de status do Android (>= 32px) */}
      <div
        className="fixed top-0 left-0 right-0 z-50 h-safe-top bg-canvas"
        aria-hidden="true"
      />
      <div className="h-safe-top" aria-hidden="true" />

      {/* Cabeçalho sticky abaixo da faixa segura */}
      <header className="sticky top-safe-top z-40 bg-canvas/95 backdrop-blur-md border-b border-subtle">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-8 min-w-0">
          <AppLogo />

          <nav
            aria-label="Navegação principal"
            className="hidden md:flex items-center gap-6"
          >
            {navItems.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSwitchTab(item.id)}
                  className={`min-h-[44px] px-1 text-sm font-medium whitespace-nowrap shrink-0 border-b-2 transition-colors ${
                    active
                      ? 'border-accent text-primary'
                      : 'border-transparent text-secondary hover:text-primary'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>
        </div>
      </header>

      {/* Conteúdo principal */}
      <main className="max-w-6xl mx-auto px-4 sm:px-6 pb-28 md:pb-12 min-w-0">
        {activeTab === 'today' && (
          <TodayTab
            goals={data.goals}
            checkIns={data.checkIns}
            selectedDate={selectedDate}
            onSelectDate={setSelectedDate}
            onLogGoalAmount={handleLogGoalAmount}
            onOpenNewGoal={() =>
              setGoalModalState({ open: true, editing: null })
            }
          />
        )}

        {activeTab === 'goals' && (
          <GoalsTab
            goals={data.goals}
            checkIns={data.checkIns}
            onOpenNewGoal={() =>
              setGoalModalState({ open: true, editing: null })
            }
            onOpenEditGoal={(goal) =>
              setGoalModalState({ open: true, editing: goal })
            }
            onRequestDeleteGoal={handleRequestDeleteGoal}
          />
        )}

        {activeTab === 'progress' && (
          <ProgressTab goals={data.goals} checkIns={data.checkIns} />
        )}

        {activeTab === 'settings' && (
          <SettingsTab
            data={data}
            pendingTodayCount={pendingTodayCount}
            notificationPermission={notificationPermission}
            onUpdateSettings={handleUpdateSettings}
            onRequestNotificationToggle={handleRequestNotificationToggle}
            onSendTestNotification={handleSendTestNotification}
            onOpenNewReminder={() =>
              setReminderModalState({ open: true, editing: null })
            }
            onOpenEditReminder={(rem) =>
              setReminderModalState({ open: true, editing: rem })
            }
            onToggleReminder={handleToggleReminder}
            onRequestDeleteReminder={handleRequestDeleteReminder}
            onExportJson={handleExportJson}
            onExportCsv={handleExportCsv}
            onCopyJsonText={handleCopyJsonText}
            onImportData={handleImportData}
            onRequestResetSeed={handleRequestResetSeed}
            onShowToast={showToast}
          />
        )}
      </main>

      {/* Barra de navegação fixa na base no celular (4 abas) */}
      <nav
        aria-label="Navegação inferior"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-surface/95 backdrop-blur-md border-t border-subtle pb-safe-bottom"
      >
        <div className="grid grid-cols-4 items-center px-2 pt-1.5">
          {navItems.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSwitchTab(item.id)}
                aria-current={active ? 'page' : undefined}
                className={`min-h-[48px] flex flex-col items-center justify-center gap-1 rounded-xl transition-colors ${
                  active ? 'text-accent' : 'text-secondary'
                }`}
              >
                {item.icon}
                <span className="text-[11px] font-medium leading-none">
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Modais */}
      {goalModalState.open && (
        <GoalModal
          initialGoal={goalModalState.editing}
          onClose={() => setGoalModalState({ open: false, editing: null })}
          onSave={handleSaveGoal}
        />
      )}

      {reminderModalState.open && (
        <ReminderModal
          initialReminder={reminderModalState.editing}
          goals={data.goals}
          onClose={() => setReminderModalState({ open: false, editing: null })}
          onSave={handleSaveReminder}
        />
      )}

      {confirmState?.open && (
        <ConfirmModal
          title={confirmState.title}
          message={confirmState.message}
          confirmLabel={confirmState.confirmLabel}
          onConfirm={confirmState.onConfirm}
          onCancel={() => setConfirmState(null)}
        />
      )}

      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}
