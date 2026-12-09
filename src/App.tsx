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
  DayPeriod,
  Goal,
  GoalCategory,
  ImpulsoData,
  ReminderSchedule,
  RoutineTask,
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
  buildAutoRoutineTaskForGoal,
  getCompletedAmountForTaskOnDate,
  getTasksForDate,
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
import { RoutineTaskModal } from './components/RoutineTaskModal';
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

  // Estados de modais
  const [goalModalState, setGoalModalState] = useState<{
    open: boolean;
    editing: Goal | null;
  }>({ open: false, editing: null });

  const [taskModalState, setTaskModalState] = useState<{
    open: boolean;
    editing: RoutineTask | null;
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

  // Carrega dados persistidos (IndexedDB + localStorage) na inicialização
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

  // Persiste alterações após hidratação
  useEffect(() => {
    if (!hydrated) return;
    void saveAppState(data);
  }, [data, hydrated]);

  // Aplica tema semântico no documento raiz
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
    const todayTasks = getTasksForDate(data.routineTasks, data.goals, todayKey);
    return todayTasks.filter(
      (task) =>
        getCompletedAmountForTaskOnDate(data.checkIns, task.id, todayKey) <
        task.dailyAmount
    ).length;
  }, [data.routineTasks, data.goals, data.checkIns, todayKey]);

  // Sincroniza notificações locais no Android nativo (Capacitor)
  useEffect(() => {
    if (!hydrated) return;
    void syncNativeReminders(
      data.settings.notificationsEnabled,
      data.reminders,
      data.settings.tone,
      data.goals,
      pendingTodayCount
    );
  }, [
    hydrated,
    data.settings.notificationsEnabled,
    data.settings.tone,
    data.reminders,
    data.goals,
    pendingTodayCount,
  ]);

  // Agendador ativo na Web para disparar lembretes no horário exato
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
      currentValue: number;
      unit: string;
      deadline: string;
      preferredPeriod: DayPeriod;
      activeDays: WeekdayIndex[];
      notes: string;
      autoGenerateRoutine: boolean;
    },
    editingId: string | null
  ) => {
    const nowIso = new Date().toISOString();
    const isCompleted = payload.currentValue >= payload.targetValue;

    setData((prev) => {
      let nextGoal: Goal;
      let nextGoals: Goal[];

      if (editingId) {
        const existing = prev.goals.find((g) => g.id === editingId);
        nextGoal = {
          id: editingId,
          title: payload.title,
          category: payload.category,
          targetValue: payload.targetValue,
          currentValue: payload.currentValue,
          unit: payload.unit,
          startDate: existing?.startDate ?? todayKey,
          deadline: payload.deadline,
          preferredPeriod: payload.preferredPeriod,
          activeDays: payload.activeDays,
          status: isCompleted ? 'completed' : 'active',
          notes: payload.notes || undefined,
          createdAt: existing?.createdAt ?? nowIso,
          updatedAt: nowIso,
        };
        nextGoals = prev.goals.map((g) => (g.id === editingId ? nextGoal : g));
      } else {
        nextGoal = {
          id: createId('goal'),
          title: payload.title,
          category: payload.category,
          targetValue: payload.targetValue,
          currentValue: payload.currentValue,
          unit: payload.unit,
          startDate: todayKey,
          deadline: payload.deadline,
          preferredPeriod: payload.preferredPeriod,
          activeDays: payload.activeDays,
          status: isCompleted ? 'completed' : 'active',
          notes: payload.notes || undefined,
          createdAt: nowIso,
          updatedAt: nowIso,
        };
        nextGoals = [nextGoal, ...prev.goals];
      }

      let nextTasks = [...prev.routineTasks];
      if (payload.autoGenerateRoutine) {
        const existingAutoTask = nextTasks.find(
          (t) => t.goalId === nextGoal.id && t.autoGenerated
        );
        const generated = buildAutoRoutineTaskForGoal(
          nextGoal,
          existingAutoTask,
          todayKey
        );
        if (existingAutoTask) {
          nextTasks = nextTasks.map((t) =>
            t.id === existingAutoTask.id ? generated : t
          );
        } else {
          nextTasks = [generated, ...nextTasks];
        }
      }

      return {
        ...prev,
        goals: nextGoals,
        routineTasks: nextTasks,
      };
    });

    setGoalModalState({ open: false, editing: null });
    showToast(
      editingId
        ? 'Meta atualizada com sucesso.'
        : payload.autoGenerateRoutine
          ? 'Meta criada e rotina diária sugerida!'
          : 'Meta criada com sucesso.'
    );
  };

  const handleRequestDeleteGoal = (goal: Goal) => {
    setConfirmState({
      open: true,
      title: 'Excluir meta',
      message: `Deseja remover "${goal.title}" e seus blocos automáticos da rotina?`,
      confirmLabel: 'Excluir',
      onConfirm: () => {
        setData((prev) => ({
          ...prev,
          goals: prev.goals.filter((g) => g.id !== goal.id),
          routineTasks: prev.routineTasks.filter((t) => t.goalId !== goal.id),
          reminders: prev.reminders.map((r) =>
            r.goalId === goal.id ? { ...r, goalId: null } : r
          ),
        }));
        setConfirmState(null);
        showToast('Meta excluída.', 'info');
      },
    });
  };

  const handleAdjustGoalProgress = (goal: Goal, delta: number) => {
    if (delta === 0) return;
    const nowIso = new Date().toISOString();
    let justCompleted = false;

    setData((prev) => {
      const nextGoals = prev.goals.map((g) => {
        if (g.id !== goal.id) return g;
        const nextVal = Math.max(0, Number((g.currentValue + delta).toFixed(2)));
        const reached = nextVal >= g.targetValue;
        if (reached && g.status !== 'completed') {
          justCompleted = true;
        }
        return {
          ...g,
          currentValue: nextVal,
          status: reached ? ('completed' as const) : ('active' as const),
          updatedAt: nowIso,
        };
      });

      const nextLogs: CheckInLog[] =
        delta > 0
          ? [
              {
                id: createId('log'),
                date: todayKey,
                goalId: goal.id,
                taskId: null,
                title: goal.title,
                amount: delta,
                unit: goal.unit,
                timestamp: nowIso,
              },
              ...prev.checkIns,
            ]
          : prev.checkIns;

      return {
        ...prev,
        goals: nextGoals,
        checkIns: nextLogs,
      };
    });

    if (justCompleted) {
      showToast(`Parabéns! Você alcançou "${goal.title}"!`, 'success');
    } else if (delta > 0) {
      showToast(`+${delta} ${goal.unit} registrado.`, 'success');
    }
  };

  const handleLogTaskAmount = (
    task: RoutineTask,
    delta: number,
    dateKey: string
  ) => {
    if (delta === 0) return;
    const nowIso = new Date().toISOString();
    let goalCompletedTitle: string | null = null;

    setData((prev) => {
      const newLog: CheckInLog = {
        id: createId('log'),
        date: dateKey,
        goalId: task.goalId,
        taskId: task.id,
        title: task.title,
        amount: delta,
        unit: task.unit,
        timestamp: nowIso,
      };

      const nextGoals = task.goalId
        ? prev.goals.map((g) => {
            if (g.id !== task.goalId) return g;
            const nextVal = Math.max(
              0,
              Number((g.currentValue + delta).toFixed(2))
            );
            const reached = nextVal >= g.targetValue;
            if (reached && g.status !== 'completed') {
              goalCompletedTitle = g.title;
            }
            return {
              ...g,
              currentValue: nextVal,
              status: reached ? ('completed' as const) : ('active' as const),
              updatedAt: nowIso,
            };
          })
        : prev.goals;

      return {
        ...prev,
        goals: nextGoals,
        checkIns: [newLog, ...prev.checkIns],
      };
    });

    if (goalCompletedTitle) {
      showToast(`Meta alcançada: "${goalCompletedTitle}"!`, 'success');
    } else if (delta > 0) {
      showToast(`Avanço registrado (+${delta} ${task.unit}).`, 'success');
    }
  };

  const handleSaveTask = (
    payload: {
      title: string;
      goalId: string | null;
      period: DayPeriod;
      dailyAmount: number;
      unit: string;
      activeDays: WeekdayIndex[];
    },
    editingId: string | null
  ) => {
    const nowIso = new Date().toISOString();

    setData((prev) => {
      if (editingId) {
        return {
          ...prev,
          routineTasks: prev.routineTasks.map((t) =>
            t.id === editingId
              ? {
                  ...t,
                  ...payload,
                  autoGenerated: false,
                  updatedAt: nowIso,
                }
              : t
          ),
        };
      }

      const created: RoutineTask = {
        id: createId('task'),
        ...payload,
        autoGenerated: false,
        enabled: true,
        createdAt: nowIso,
        updatedAt: nowIso,
      };
      return {
        ...prev,
        routineTasks: [created, ...prev.routineTasks],
      };
    });

    setTaskModalState({ open: false, editing: null });
    showToast(editingId ? 'Bloco da rotina atualizado.' : 'Bloco adicionado à rotina.');
  };

  const handleDeleteTask = (task: RoutineTask) => {
    setTaskModalState({ open: false, editing: null });
    setConfirmState({
      open: true,
      title: 'Excluir bloco da rotina',
      message: `Remover "${task.title}" da sua rotina diária?`,
      confirmLabel: 'Excluir',
      onConfirm: () => {
        setData((prev) => ({
          ...prev,
          routineTasks: prev.routineTasks.filter((t) => t.id !== task.id),
        }));
        setConfirmState(null);
        showToast('Bloco removido da rotina.', 'info');
      },
    });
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
        'Isso substituirá suas metas e rotina pelos exemplos iniciais do Impulso.',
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

      {/* Cabeçalho sticky abaixo da faixa segura: apenas Logo + versão no mobile; nav superior no desktop */}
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
            routineTasks={data.routineTasks}
            checkIns={data.checkIns}
            settings={data.settings}
            selectedDate={selectedDate}
            onSelectDate={setSelectedDate}
            onLogTaskAmount={handleLogTaskAmount}
            onOpenNewTask={() =>
              setTaskModalState({ open: true, editing: null })
            }
            onOpenEditTask={(task) =>
              setTaskModalState({ open: true, editing: task })
            }
            onTriggerQuickBoostNotification={handleSendTestNotification}
          />
        )}

        {activeTab === 'goals' && (
          <GoalsTab
            goals={data.goals}
            onOpenNewGoal={() =>
              setGoalModalState({ open: true, editing: null })
            }
            onOpenEditGoal={(goal) =>
              setGoalModalState({ open: true, editing: goal })
            }
            onRequestDeleteGoal={handleRequestDeleteGoal}
            onAdjustGoalProgress={handleAdjustGoalProgress}
          />
        )}

        {activeTab === 'progress' && (
          <ProgressTab
            goals={data.goals}
            routineTasks={data.routineTasks}
            checkIns={data.checkIns}
          />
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

      {taskModalState.open && (
        <RoutineTaskModal
          initialTask={taskModalState.editing}
          goals={data.goals}
          onClose={() => setTaskModalState({ open: false, editing: null })}
          onSave={handleSaveTask}
          onDelete={handleDeleteTask}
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
