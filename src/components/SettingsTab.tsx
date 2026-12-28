import { useMemo, useRef, useState } from 'react';
import {
  Bell,
  BellOff,
  ClipboardCopy,
  Download,
  FileSpreadsheet,
  Palette,
  Pencil,
  Plus,
  RotateCcw,
  Send,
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
import {
  InfiniteScrollSentinel,
  useInfiniteScroll,
} from './InfiniteScrollLoader';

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

interface ThemeOption {
  id: AppTheme;
  label: string;
  description: string;
  canvasBg: string;
  cardBg: string;
  accentBg: string;
  border: string;
}

const THEME_OPTIONS: ThemeOption[] = [
  {
    id: 'soft',
    label: 'Névoa',
    description: 'Claro suave',
    canvasBg: '#D7DFE6',
    cardBg: '#EDF2F6',
    accentBg: '#1D78B8',
    border: '#A8B5C2',
  },
  {
    id: 'cream',
    label: 'Creme',
    description: 'Clássico quente',
    canvasBg: '#EFE7A3',
    cardBg: '#FAF8F0',
    accentBg: '#EE7800',
    border: '#B9B28E',
  },
  {
    id: 'dark',
    label: 'Escuro',
    description: 'Noturno tátil',
    canvasBg: '#1E222E',
    cardBg: '#2D3346',
    accentBg: '#FF9429',
    border: '#485270',
  },
  {
    id: 'colorful',
    label: 'Colorido',
    description: 'Pastel vibrante',
    canvasBg: 'linear-gradient(135deg, #DBD0FF 0%, #CBEBFF 50%, #FFD8EA 100%)',
    cardBg: '#FAF5FF',
    accentBg: '#E03568',
    border: '#AB92E3',
  },
];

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
  const [importMode, setImportMode] = useState<'merge' | 'replace'>('merge');
  const [showTextFallback, setShowTextFallback] = useState(false);
  const [pasteJson, setPasteJson] = useState('');
  const [pendingReplaceData, setPendingReplaceData] = useState<ImpulsoData | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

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

  const { visibleCount, hasMore, isLoadingMore, sentinelRef } = useInfiniteScroll(
    sortedReminders.length,
    'reminders_list'
  );

  const visibleReminders = sortedReminders.slice(0, visibleCount);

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
          <div className="surface-card p-5 sm:p-6 space-y-5 min-w-0">
            <div className="flex items-start justify-between gap-3 pb-4 divider-dotted-b min-w-0">
              <div className="min-w-0">
                <h1 className="text-lg font-extrabold text-primary">
                  Notificações de foco
                </h1>
                <p className="text-xs font-medium text-secondary mt-0.5">
                  {permissionLabel} · alertas personalizados ao longo do dia
                </p>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={onSendTestNotification}
                  aria-label="Testar notificação agora"
                  title="Testar agora"
                  className="btn-secondary-pillow min-h-[44px] min-w-[44px] flex items-center justify-center shrink-0"
                >
                  <Send className="w-4 h-4" style={{ color: 'var(--cat-blue)' }} />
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
                  className={`min-h-[44px] min-w-[44px] flex items-center justify-center shrink-0 ${
                    data.settings.notificationsEnabled
                      ? 'btn-primary-glossy'
                      : 'btn-secondary-pillow'
                  }`}
                >
                  {data.settings.notificationsEnabled ? (
                    <Bell className="w-5 h-5" />
                  ) : (
                    <BellOff className="w-5 h-5 text-secondary" />
                  )}
                </button>
              </div>
            </div>

            {/* Seletor de Tom Motivacional */}
            <div className="space-y-2.5 min-w-0">
              <label className="text-xs font-bold text-secondary block">
                Tom das mensagens
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 min-w-0">
                {(Object.keys(TONE_META) as MotivationTone[]).map((toneId) => {
                  const active = data.settings.tone === toneId;
                  return (
                    <button
                      key={toneId}
                      type="button"
                      onClick={() => onUpdateSettings({ tone: toneId })}
                      className={`min-h-[48px] p-3 text-left transition-all min-w-0 ${
                        active ? 'chip-active' : 'chip-inactive'
                      }`}
                    >
                      <p className="text-xs font-extrabold">
                        {TONE_META[toneId].label}
                      </p>
                      <p className="text-[11px] font-normal text-secondary mt-0.5 leading-snug">
                        {TONE_META[toneId].description}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Prévia real da notificação em área inset */}
            <div className="surface-inset p-4 space-y-1 min-w-0">
              <div className="flex items-center justify-between gap-2 text-[11px] font-bold text-secondary">
                <span>Prévia do próximo aviso</span>
                <span>Agora</span>
              </div>
              <p className="text-sm font-extrabold text-primary">
                {previewMsg.title}
              </p>
              <p className="text-xs text-primary/90 leading-relaxed">
                {previewMsg.body}
              </p>
            </div>
          </div>

          {/* Lista de Horários de Lembretes (Scroll Infinito 10 itens) */}
          <div className="surface-card p-5 sm:p-6 min-w-0">
            <div className="flex items-center justify-between gap-3 pb-4 mb-4 divider-dotted-b min-w-0">
              <div className="min-w-0">
                <h2 className="text-base font-extrabold text-primary">
                  Horários programados
                </h2>
                <p className="text-xs font-medium text-secondary mt-0.5 tabular-nums">
                  {sortedReminders.length}{' '}
                  {sortedReminders.length === 1 ? 'lembrete' : 'lembretes'}
                </p>
              </div>
              <button
                type="button"
                onClick={onOpenNewReminder}
                aria-label="Adicionar horário de lembrete"
                className="btn-primary-glossy min-h-[44px] min-w-[44px] flex items-center justify-center shrink-0"
              >
                <Plus className="w-5 h-5" />
              </button>
            </div>

            {visibleReminders.length === 0 ? (
              <div className="surface-inset py-6 px-4 text-center">
                <p className="text-sm font-medium text-primary">
                  Nenhum horário configurado. Toque no botão + para agendar.
                </p>
              </div>
            ) : (
              <div className="space-y-3 min-w-0">
                {visibleReminders.map((rem) => {
                  const linked = rem.goalId ? goalById.get(rem.goalId) : null;
                  const daysText =
                    rem.activeDays.length === 7
                      ? 'Diário'
                      : rem.activeDays.map((d) => WEEKDAY_LABELS[d]).join(', ');

                  return (
                    <div
                      key={rem.id}
                      className="surface-subcard p-3.5 space-y-2.5 min-w-0"
                    >
                      {/* Linha superior: horário cadastrado + botões de ação */}
                      <div className="flex items-center justify-between gap-2 min-w-0">
                        <span className="font-mono-num text-base font-bold time-badge rounded-[10px] px-2.5 py-1 shrink-0">
                          {rem.time}
                        </span>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => onToggleReminder(rem)}
                            aria-label={
                              rem.enabled
                                ? `Pausar lembrete ${rem.label}`
                                : `Ativar lembrete ${rem.label}`
                            }
                            className={`min-h-[44px] min-w-[44px] flex items-center justify-center shrink-0 ${
                              rem.enabled
                                ? 'btn-primary-glossy'
                                : 'btn-secondary-pillow'
                            }`}
                          >
                            {rem.enabled ? (
                              <Bell className="w-4 h-4" />
                            ) : (
                              <BellOff className="w-4 h-4 text-secondary" />
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => onOpenEditReminder(rem)}
                            aria-label={`Editar lembrete ${rem.label}`}
                            className="btn-secondary-pillow min-h-[44px] min-w-[44px] flex items-center justify-center shrink-0"
                          >
                            <Pencil
                              className="w-4 h-4"
                              style={{ color: 'var(--cat-blue)' }}
                            />
                          </button>
                          <button
                            type="button"
                            onClick={() => onRequestDeleteReminder(rem)}
                            aria-label={`Excluir lembrete ${rem.label}`}
                            className="btn-secondary-pillow min-h-[44px] min-w-[44px] flex items-center justify-center shrink-0"
                          >
                            <Trash2
                              className="w-4 h-4"
                              style={{ color: 'var(--cat-coral)' }}
                            />
                          </button>
                        </div>
                      </div>

                      {/* Linha inferior: descrição em toda a largura disponível */}
                      <div className="w-full min-w-0 space-y-0.5 pt-2 divider-dotted">
                        <p
                          className={`w-full text-sm font-bold leading-snug break-words ${
                            rem.enabled ? 'text-primary' : 'text-muted'
                          }`}
                        >
                          {rem.label}
                        </p>
                        <p className="w-full text-xs text-secondary leading-relaxed break-words">
                          {daysText}
                          {linked ? ` · ${linked.title}` : ''}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            <InfiniteScrollSentinel
              hasMore={hasMore}
              isLoadingMore={isLoadingMore}
              visibleCount={visibleCount}
              totalItems={sortedReminders.length}
              sentinelRef={sentinelRef}
            />
          </div>
        </div>

        {/* Coluna 2: Aparência, Perfil e Portabilidade Offline */}
        <div className="lg:col-span-5 space-y-5 min-w-0">
          {/* Aparência e perfil */}
          <div className="surface-card p-5 sm:p-6 space-y-5 min-w-0">
            <h2 className="text-base font-extrabold text-primary pb-3 divider-dotted-b flex items-center gap-2">
              <Palette
                className="w-4 h-4 shrink-0"
                style={{ color: 'var(--accent-primary)' }}
              />
              <span>Aparência e perfil</span>
            </h2>

            {/* Seletor de Temas (4 opções táteis) */}
            <div className="space-y-2.5 min-w-0">
              <label className="text-xs font-bold text-secondary block">
                Tema visual
              </label>
              <div className="grid grid-cols-2 gap-2.5 min-w-0">
                {THEME_OPTIONS.map((opt) => {
                  const active = data.settings.theme === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => onUpdateSettings({ theme: opt.id })}
                      aria-pressed={active}
                      className={`min-h-[64px] p-2.5 text-left flex items-center gap-2.5 transition-all min-w-0 ${
                        active ? 'chip-active' : 'chip-inactive'
                      }`}
                    >
                      {/* Miniatura tátil do tema */}
                      <span
                        className="w-10 h-10 rounded-[10px] p-1.5 flex flex-col justify-between shrink-0 border-2"
                        style={{
                          background: opt.canvasBg,
                          borderColor: opt.border,
                        }}
                        aria-hidden="true"
                      >
                        <span
                          className="w-full h-3.5 rounded-[4px] block border"
                          style={{
                            backgroundColor: opt.cardBg,
                            borderColor: opt.border,
                          }}
                        />
                        <span
                          className="w-4/5 h-2 rounded-full block"
                          style={{ backgroundColor: opt.accentBg }}
                        />
                      </span>

                      <span className="min-w-0 flex-1">
                        <span className="block text-xs font-extrabold leading-tight truncate">
                          {opt.label}
                        </span>
                        <span className="block text-[11px] font-medium text-secondary leading-tight mt-0.5 truncate">
                          {opt.description}
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="pt-4 divider-dotted space-y-2 min-w-0">
              <label
                htmlFor="impulso-user-name"
                className="text-xs font-bold text-secondary block"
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
                className="input-field w-full min-w-0 min-h-[44px] px-3.5 text-sm font-medium"
              />
            </div>
          </div>

          {/* Portabilidade de Dados Offline */}
          <div className="surface-card p-5 sm:p-6 space-y-4 min-w-0">
            <div className="pb-3 divider-dotted-b min-w-0">
              <h2 className="text-base font-extrabold text-primary">
                Backup e portabilidade
              </h2>
              <p className="text-xs font-medium text-secondary mt-0.5">
                Dados salvos localmente (IndexedDB + localStorage)
              </p>
            </div>

            {/* Ações de Exportação */}
            <div className="grid grid-cols-2 gap-2.5 min-w-0">
              <button
                type="button"
                onClick={onExportJson}
                className="btn-secondary-pillow min-h-[46px] px-3 text-xs font-bold inline-flex items-center justify-center gap-2 whitespace-nowrap min-w-0"
              >
                <Download
                  className="w-4 h-4 shrink-0"
                  style={{ color: 'var(--cat-orange)' }}
                />
                <span>JSON</span>
              </button>
              <button
                type="button"
                onClick={onExportCsv}
                className="btn-secondary-pillow min-h-[46px] px-3 text-xs font-bold inline-flex items-center justify-center gap-2 whitespace-nowrap min-w-0"
              >
                <FileSpreadsheet
                  className="w-4 h-4 shrink-0"
                  style={{ color: 'var(--cat-mint)' }}
                />
                <span>CSV</span>
              </button>
            </div>

            {/* Modo de Importação */}
            <div className="pt-3 divider-dotted space-y-3 min-w-0">
              <div className="flex items-center justify-between gap-2 min-w-0">
                <span className="text-xs font-bold text-secondary">
                  Modo ao importar
                </span>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => setImportMode('merge')}
                    className={`min-h-[38px] px-3 text-xs font-bold whitespace-nowrap ${
                      importMode === 'merge' ? 'chip-active' : 'chip-inactive'
                    }`}
                  >
                    Mesclar
                  </button>
                  <button
                    type="button"
                    onClick={() => setImportMode('replace')}
                    className={`min-h-[38px] px-3 text-xs font-bold whitespace-nowrap ${
                      importMode === 'replace' ? 'chip-active' : 'chip-inactive'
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
                  className="btn-primary-glossy flex-1 min-w-0 min-h-[46px] px-3 font-bold text-xs inline-flex items-center justify-center gap-2 whitespace-nowrap"
                >
                  <Upload className="w-4 h-4 shrink-0" />
                  <span>Importar JSON</span>
                </button>
                <button
                  type="button"
                  onClick={onCopyJsonText}
                  aria-label="Copiar JSON de backup"
                  title="Copiar JSON"
                  className="btn-secondary-pillow min-h-[46px] min-w-[46px] flex items-center justify-center shrink-0"
                >
                  <ClipboardCopy
                    className="w-4 h-4"
                    style={{ color: 'var(--cat-purple)' }}
                  />
                </button>
              </div>

              <button
                type="button"
                onClick={() => setShowTextFallback((v) => !v)}
                className="w-full min-h-[40px] text-xs font-bold text-secondary hover:text-primary underline underline-offset-4 text-left"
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
                    className="input-field w-full min-w-0 p-3 font-mono-num text-xs"
                  />
                  <div className="flex items-center gap-2 min-w-0">
                    <button
                      type="button"
                      onClick={() => applyParsedImport(pasteJson)}
                      disabled={!pasteJson.trim()}
                      className="btn-primary-glossy flex-1 min-w-0 min-h-[44px] px-3 font-bold text-xs"
                    >
                      Aplicar JSON
                    </button>
                    <button
                      type="button"
                      onClick={() => setPasteJson(serializeBackupJson(data))}
                      className="btn-secondary-pillow min-h-[44px] px-3 text-xs font-bold whitespace-nowrap shrink-0"
                    >
                      Carregar atual
                    </button>
                  </div>
                </div>
              )}

              {/* Confirmação inline para Substituir Tudo */}
              {pendingReplaceData && (
                <div
                  className="p-3.5 rounded-[12px] bg-danger-soft border-2 space-y-2.5 min-w-0"
                  style={{ borderColor: 'var(--danger)' }}
                >
                  <p className="text-xs text-primary font-bold">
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
                      className="btn-danger-glossy flex-1 min-h-[44px] px-3 text-xs font-bold"
                    >
                      Confirmar
                    </button>
                    <button
                      type="button"
                      onClick={() => setPendingReplaceData(null)}
                      className="btn-secondary-pillow min-h-[44px] px-3 text-xs font-bold"
                    >
                      Cancelar
                    </button>
                  </div>
                </div>
              )}
            </div>

            <div className="pt-3 divider-dotted flex items-center justify-between gap-2 min-w-0">
              <span className="text-xs font-bold text-secondary">
                Restaurar exemplos iniciais
              </span>
              <button
                type="button"
                onClick={onRequestResetSeed}
                aria-label="Restaurar dados iniciais"
                title="Restaurar dados iniciais"
                className="btn-secondary-pillow min-h-[44px] min-w-[44px] flex items-center justify-center shrink-0"
              >
                <RotateCcw
                  className="w-4 h-4"
                  style={{ color: 'var(--cat-coral)' }}
                />
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
