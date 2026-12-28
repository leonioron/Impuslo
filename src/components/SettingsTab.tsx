import { useMemo, useRef, useState } from 'react';
import {
  Bell,
  BellOff,
  ClipboardCopy,
  Download,
  FileSpreadsheet,
  Moon,
  Palette,
  Pencil,
  Plus,
  RotateCcw,
  Send,
  Sun,
  Trash2,
  Upload,
} from 'lucide-react';
import type {
  AppSettings,
  AppTheme,
  Goal,
  ImpulsoData,
  MotivationTone,
  ReminderSchedule,
} from '../types';
import {
  buildPersonalizedNotificationMessage,
  TONE_META,
} from '../data/motivationalMessages';
import { WEEKDAY_LABELS } from '../utils/dates';
import { parseAndValidateBackupJson } from '../utils/validation';
import { serializeBackupJson } from '../services/portability';
import type { NotificationPermissionState } from '../services/notifications';
import { Pagination } from './Pagination';

interface SettingsTabProps {
  data: ImpulsoData;
  pendingTodayCount: number;
  notificationPermission: NotificationPermissionState;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  onRequestNotificationToggle: (nextEnabled: boolean) => void;
  onSendTestNotification: () => void;
  onOpenNewReminder: () => void;
  onOpenEditReminder: (reminder: ReminderSchedule) => void;
  onToggleReminder: (reminder: ReminderSchedule) => void;
  onRequestDeleteReminder: (reminder: ReminderSchedule) => void;
  onExportJson: () => void;
  onExportCsv: () => void;
  onCopyJsonText: () => void;
  onImportData: (incoming: ImpulsoData, mode: 'merge' | 'replace') => void;
  onRequestResetSeed: () => void;
  onShowToast: (text: string, kind?: 'success' | 'info' | 'warning' | 'error') => void;
}

const PAGE_SIZE = 5;

export function SettingsTab({
  data,
  pendingTodayCount,
  notificationPermission,
  onUpdateSettings,
  onRequestNotificationToggle,
  onSendTestNotification,
  onOpenNewReminder,
  onOpenEditReminder,
  onToggleReminder,
  onRequestDeleteReminder,
  onExportJson,
  onExportCsv,
  onCopyJsonText,
  onImportData,
  onRequestResetSeed,
  onShowToast,
}: SettingsTabProps) {
  const [reminderPage, setReminderPage] = useState(1);
  const [importMode, setImportMode] = useState<'merge' | 'replace'>('merge');
  const [showTextFallback, setShowTextFallback] = useState(false);
  const [pasteJson, setPasteJson] = useState('');
  const [pendingReplaceData, setPendingReplaceData] = useState<ImpulsoData | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const remindersTopRef = useRef<HTMLDivElement>(null);

  const previewMsg = useMemo(
    () =>
      buildPersonalizedNotificationMessage(
        data.settings.tone,
        data.goals,
        data.checkIns,
        pendingTodayCount
      ),
    [data.settings.tone, data.goals, data.checkIns, pendingTodayCount]
  );

  const sortedReminders = useMemo(
    () => [...data.reminders].sort((a, b) => a.time.localeCompare(b.time)),
    [data.reminders]
  );

  const totalReminderPages = Math.max(
    1,
    Math.ceil(sortedReminders.length / PAGE_SIZE)
  );
  const safeReminderPage = Math.min(reminderPage, totalReminderPages);
  const paginatedReminders = sortedReminders.slice(
    (safeReminderPage - 1) * PAGE_SIZE,
    safeReminderPage * PAGE_SIZE
  );

  const goalById = useMemo(() => {
    const map = new Map<string, Goal>();
    for (const g of data.goals) map.set(g.id, g);
    return map;
  }, [data.goals]);

  const applyParsedImport = (rawText: string) => {
    const { data: parsed, error } = parseAndValidateBackupJson(rawText);
    if (error || !parsed) {
      onShowToast(error ?? 'Arquivo JSON inválido.', 'error');
      return;
    }
    if (importMode === 'replace') {
      setPendingReplaceData(parsed);
    } else {
      onImportData(parsed, 'merge');
      setPasteJson('');
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      applyParsedImport(String(reader.result ?? ''));
    };
    reader.onerror = () => {
      onShowToast('Não foi possível ler o arquivo selecionado.', 'error');
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const themeOptions: Array<{
    id: AppTheme;
    label: string;
    icon: React.ReactNode;
  }> = [
    { id: 'dark', label: 'Escuro', icon: <Moon className="w-4 h-4" /> },
    { id: 'light', label: 'Claro', icon: <Sun className="w-4 h-4" /> },
    { id: 'colorful', label: 'Colorido', icon: <Palette className="w-4 h-4" /> },
  ];

  const permissionLabel =
    notificationPermission === 'granted'
      ? 'Autorizadas'
      : notificationPermission === 'denied'
        ? 'Bloqueadas no aparelho'
        : notificationPermission === 'unsupported'
          ? 'Modo alerta interno'
          : 'Aguardando permissão';

  return (
    <section className="pt-8 space-y-6 min-w-0">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 min-w-0">
        {/* Coluna 1: Notificações Push Personalizadas */}
        <div className="lg:col-span-7 space-y-5 min-w-0">
          <div className="bg-surface border border-subtle rounded-2xl p-5 sm:p-6 space-y-5 min-w-0">
            <div className="flex items-start justify-between gap-3 min-w-0">
              <div className="min-w-0">
                <h1 className="text-lg font-bold text-primary">
                  Notificações de foco
                </h1>
                <p className="text-xs text-secondary mt-0.5">
                  {permissionLabel} · alertas personalizados ao longo do dia
                </p>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={onSendTestNotification}
                  aria-label="Testar notificação agora"
                  title="Testar agora"
                  className="min-h-[44px] min-w-[44px] rounded-xl bg-surface-elevated border border-subtle text-primary flex items-center justify-center shrink-0 hover:border-accent"
                >
                  <Send className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onRequestNotificationToggle(!data.settings.notificationsEnabled)
                  }
                  aria-label={
                    data.settings.notificationsEnabled
                      ? 'Desativar notificações'
                      : 'Ativar notificações'
                  }
                  className={`min-h-[44px] min-w-[44px] rounded-xl flex items-center justify-center shrink-0 transition-colors ${
                    data.settings.notificationsEnabled
                      ? 'bg-accent'
                      : 'bg-surface-elevated border border-subtle text-secondary'
                  }`}
                >
                  {data.settings.notificationsEnabled ? (
                    <Bell className="w-5 h-5" />
                  ) : (
                    <BellOff className="w-5 h-5" />
                  )}
                </button>
              </div>
            </div>

            {/* Seletor de Tom Motivacional */}
            <div className="space-y-2.5 min-w-0">
              <label className="text-xs font-medium text-secondary block">
                Tom das mensagens
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 min-w-0">
                {(Object.keys(TONE_META) as MotivationTone[]).map((toneId) => {
                  const active = data.settings.tone === toneId;
                  return (
                    <button
                      key={toneId}
                      type="button"
                      onClick={() => onUpdateSettings({ tone: toneId })}
                      className={`min-h-[44px] p-3 rounded-xl border text-left transition-colors min-w-0 ${
                        active
                          ? 'bg-accent-soft border-accent text-primary'
                          : 'bg-surface-elevated border-subtle text-secondary hover:text-primary'
                      }`}
                    >
                      <p className="text-xs font-semibold text-primary">
                        {TONE_META[toneId].label}
                      </p>
                      <p className="text-[11px] text-secondary mt-0.5 leading-snug">
                        {TONE_META[toneId].description}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Prévia real da notificação */}
            <div className="rounded-xl bg-surface-elevated border border-subtle p-4 space-y-1 min-w-0">
              <div className="flex items-center justify-between gap-2 text-[11px] text-muted">
                <span>Prévia do próximo aviso</span>
                <span>Agora</span>
              </div>
              <p className="text-sm font-semibold text-primary">
                {previewMsg.title}
              </p>
              <p className="text-xs text-secondary leading-relaxed">
                {previewMsg.body}
              </p>
            </div>
          </div>

          {/* Lista de Horários de Lembretes (paginada em 5 itens) */}
          <div
            ref={remindersTopRef}
            className="scroll-mt-24 bg-surface border border-subtle rounded-2xl p-5 sm:p-6 min-w-0"
          >
            <div className="flex items-center justify-between gap-3 mb-4 min-w-0">
              <div className="min-w-0">
                <h2 className="text-base font-semibold text-primary">
                  Horários programados
                </h2>
                <p className="text-xs text-secondary mt-0.5 tabular-nums">
                  {sortedReminders.length}{' '}
                  {sortedReminders.length === 1 ? 'lembrete' : 'lembretes'}
                </p>
              </div>
              <button
                type="button"
                onClick={onOpenNewReminder}
                aria-label="Adicionar horário de lembrete"
                className="min-h-[44px] min-w-[44px] rounded-xl bg-accent flex items-center justify-center shrink-0"
              >
                <Plus className="w-5 h-5" />
              </button>
            </div>

            {paginatedReminders.length === 0 ? (
              <p className="text-sm text-secondary py-6 text-center">
                Nenhum horário configurado. Toque no botão + para agendar.
              </p>
            ) : (
              <div className="divide-y divide-[var(--border-subtle)] min-w-0">
                {paginatedReminders.map((rem) => {
                  const linked = rem.goalId ? goalById.get(rem.goalId) : null;
                  const daysText =
                    rem.activeDays.length === 7
                      ? 'Todos os dias'
                      : rem.activeDays.map((d) => WEEKDAY_LABELS[d]).join(', ');

                  return (
                    <div
                      key={rem.id}
                      className="py-3.5 first:pt-0 last:pb-0 flex items-center justify-between gap-3 min-w-0"
                    >
                      <div className="flex items-center gap-3 min-w-0 flex-1">
                        <span className="font-mono-num text-base font-bold text-primary shrink-0">
                          {rem.time}
                        </span>
                        <div className="min-w-0 flex-1">
                          <p
                            className={`text-sm font-medium truncate ${
                              rem.enabled ? 'text-primary' : 'text-muted'
                            }`}
                          >
                            {rem.label}
                          </p>
                          <p className="text-xs text-secondary truncate">
                            {daysText}
                            {linked ? ` · ${linked.title}` : ''}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => onToggleReminder(rem)}
                          aria-label={
                            rem.enabled
                              ? `Pausar lembrete ${rem.label}`
                              : `Ativar lembrete ${rem.label}`
                          }
                          className={`min-h-[44px] min-w-[44px] rounded-xl flex items-center justify-center shrink-0 ${
                            rem.enabled
                              ? 'text-accent bg-accent-soft'
                              : 'text-muted bg-surface-elevated'
                          }`}
                        >
                          {rem.enabled ? (
                            <Bell className="w-4 h-4" />
                          ) : (
                            <BellOff className="w-4 h-4" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => onOpenEditReminder(rem)}
                          aria-label={`Editar lembrete ${rem.label}`}
                          className="min-h-[44px] min-w-[44px] rounded-xl flex items-center justify-center text-secondary hover:text-primary hover:bg-surface-elevated shrink-0"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onRequestDeleteReminder(rem)}
                          aria-label={`Excluir lembrete ${rem.label}`}
                          className="min-h-[44px] min-w-[44px] rounded-xl flex items-center justify-center text-secondary hover:text-danger hover:bg-danger-soft shrink-0"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            <Pagination
              currentPage={safeReminderPage}
              totalItems={sortedReminders.length}
              pageSize={PAGE_SIZE}
              onPageChange={setReminderPage}
              scrollTargetRef={remindersTopRef}
            />
          </div>
        </div>

        {/* Coluna 2: Aparência, Perfil e Portabilidade Offline */}
        <div className="lg:col-span-5 space-y-5 min-w-0">
          {/* Aparência e Saudação */}
          <div className="bg-surface border border-subtle rounded-2xl p-5 sm:p-6 space-y-5 min-w-0">
            <h2 className="text-base font-semibold text-primary">
              Aparência e perfil
            </h2>

            <div className="space-y-2 min-w-0">
              <label className="text-xs font-medium text-secondary block">
                Tema visual
              </label>
              <div className="grid grid-cols-3 gap-2 min-w-0">
                {themeOptions.map((opt) => {
                  const selected = data.settings.theme === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => onUpdateSettings({ theme: opt.id })}
                      className={`min-h-[48px] px-2 rounded-xl border flex flex-col items-center justify-center gap-1 text-xs font-medium transition-colors min-w-0 ${
                        selected
                          ? 'bg-accent-soft border-accent text-accent'
                          : 'bg-surface-elevated border-subtle text-secondary hover:text-primary'
                      }`}
                    >
                      {opt.icon}
                      <span className="truncate">{opt.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2 min-w-0">
              <label
                htmlFor="impulso-user-name"
                className="text-xs font-medium text-secondary block"
              >
                Como devo te chamar? (opcional)
              </label>
              <input
                id="impulso-user-name"
                type="text"
                maxLength={32}
                placeholder="Ex.: Ana"
                value={data.settings.userName}
                onChange={(e) => onUpdateSettings({ userName: e.target.value })}
                className="w-full min-w-0 min-h-[44px] px-3.5 rounded-xl bg-surface-elevated border border-subtle text-sm text-primary placeholder:text-muted focus:outline-none focus:border-accent"
              />
            </div>
          </div>

          {/* Portabilidade de Dados Offline */}
          <div className="bg-surface border border-subtle rounded-2xl p-5 sm:p-6 space-y-4 min-w-0">
            <div className="min-w-0">
              <h2 className="text-base font-semibold text-primary">
                Backup e portabilidade
              </h2>
              <p className="text-xs text-secondary mt-0.5">
                Dados salvos localmente (IndexedDB + localStorage)
              </p>
            </div>

            {/* Ações de Exportação */}
            <div className="grid grid-cols-2 gap-2.5 min-w-0">
              <button
                type="button"
                onClick={onExportJson}
                className="min-h-[44px] px-3 rounded-xl bg-surface-elevated border border-subtle hover:border-accent text-primary text-xs font-medium inline-flex items-center justify-center gap-2 whitespace-nowrap min-w-0"
              >
                <Download className="w-4 h-4 text-accent shrink-0" />
                <span>JSON</span>
              </button>
              <button
                type="button"
                onClick={onExportCsv}
                className="min-h-[44px] px-3 rounded-xl bg-surface-elevated border border-subtle hover:border-accent text-primary text-xs font-medium inline-flex items-center justify-center gap-2 whitespace-nowrap min-w-0"
              >
                <FileSpreadsheet className="w-4 h-4 text-accent-secondary shrink-0" />
                <span>CSV</span>
              </button>
            </div>

            {/* Modo de Importação */}
            <div className="pt-2 border-t border-subtle space-y-3 min-w-0">
              <div className="flex items-center justify-between gap-2 min-w-0">
                <span className="text-xs text-secondary">Modo ao importar</span>
                <div className="flex items-center gap-1 p-1 rounded-xl bg-muted shrink-0">
                  <button
                    type="button"
                    onClick={() => setImportMode('merge')}
                    className={`min-h-[34px] px-2.5 rounded-lg text-xs font-medium whitespace-nowrap ${
                      importMode === 'merge'
                        ? 'bg-surface text-primary'
                        : 'text-secondary'
                    }`}
                  >
                    Mesclar
                  </button>
                  <button
                    type="button"
                    onClick={() => setImportMode('replace')}
                    className={`min-h-[34px] px-2.5 rounded-lg text-xs font-medium whitespace-nowrap ${
                      importMode === 'replace'
                        ? 'bg-surface text-primary'
                        : 'text-secondary'
                    }`}
                  >
                    Substituir
                  </button>
                </div>
              </div>

              <input
                ref={fileInputRef}
                type="file"
                accept="application/json,.json"
                onChange={handleFileChange}
                className="hidden"
              />

              <div className="flex items-center gap-2 min-w-0">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="flex-1 min-w-0 min-h-[44px] px-3 rounded-xl bg-accent font-semibold text-xs inline-flex items-center justify-center gap-2 whitespace-nowrap"
                >
                  <Upload className="w-4 h-4 shrink-0" />
                  <span>Importar JSON</span>
                </button>
                <button
                  type="button"
                  onClick={onCopyJsonText}
                  aria-label="Copiar JSON de backup"
                  title="Copiar JSON"
                  className="min-h-[44px] min-w-[44px] rounded-xl bg-surface-elevated border border-subtle text-primary flex items-center justify-center shrink-0 hover:border-accent"
                >
                  <ClipboardCopy className="w-4 h-4" />
                </button>
              </div>

              <button
                type="button"
                onClick={() => setShowTextFallback((v) => !v)}
                className="w-full min-h-[40px] text-xs text-secondary hover:text-primary underline underline-offset-4 text-left"
              >
                {showTextFallback
                  ? 'Ocultar colagem manual de JSON'
                  : 'Usar copiar/colar JSON em texto (WebView)'}
              </button>

              {showTextFallback && (
                <div className="space-y-2.5 pt-1 min-w-0">
                  <textarea
                    rows={4}
                    value={pasteJson}
                    onChange={(e) => setPasteJson(e.target.value)}
                    placeholder='Cole aqui o conteúdo JSON exportado...'
                    className="w-full min-w-0 p-3 rounded-xl bg-surface-elevated border border-subtle font-mono text-xs text-primary placeholder:text-muted focus:outline-none focus:border-accent"
                  />
                  <div className="flex items-center gap-2 min-w-0">
                    <button
                      type="button"
                      onClick={() => applyParsedImport(pasteJson)}
                      disabled={!pasteJson.trim()}
                      className="flex-1 min-w-0 min-h-[44px] px-3 rounded-xl bg-accent font-semibold text-xs disabled:opacity-40"
                    >
                      Aplicar JSON colado
                    </button>
                    <button
                      type="button"
                      onClick={() => setPasteJson(serializeBackupJson(data))}
                      className="min-h-[44px] px-3 rounded-xl bg-surface-elevated border border-subtle text-xs text-secondary hover:text-primary whitespace-nowrap shrink-0"
                    >
                      Carregar atual
                    </button>
                  </div>
                </div>
              )}

              {/* Confirmação inline para Substituir Tudo */}
              {pendingReplaceData && (
                <div className="p-3.5 rounded-xl bg-danger-soft border border-[var(--danger)] space-y-2.5 min-w-0">
                  <p className="text-xs text-primary font-medium">
                    Substituir todos os seus dados atuais pelo backup selecionado?
                  </p>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        onImportData(pendingReplaceData, 'replace');
                        setPendingReplaceData(null);
                        setPasteJson('');
                      }}
                      className="flex-1 min-h-[44px] px-3 rounded-xl bg-[var(--danger)] text-white text-xs font-semibold"
                    >
                      Confirmar substituição
                    </button>
                    <button
                      type="button"
                      onClick={() => setPendingReplaceData(null)}
                      className="min-h-[44px] px-3 rounded-xl bg-surface border border-subtle text-xs text-primary"
                    >
                      Cancelar
                    </button>
                  </div>
                </div>
              )}
            </div>

            <div className="pt-2 border-t border-subtle flex items-center justify-between gap-2 min-w-0">
              <span className="text-xs text-muted">Restaurar exemplos iniciais</span>
              <button
                type="button"
                onClick={onRequestResetSeed}
                aria-label="Restaurar dados iniciais"
                title="Restaurar dados iniciais"
                className="min-h-[44px] min-w-[44px] rounded-xl bg-surface-elevated border border-subtle text-secondary hover:text-danger hover:border-[var(--danger)] flex items-center justify-center shrink-0"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
