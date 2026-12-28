import { Capacitor } from '@capacitor/core';
import { Directory, Encoding, Filesystem } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import type { ImpulsoData } from '../types';
import { APP_VERSION } from '../data/seed';
import { formatNumberCompact, toLocalDateKey } from '../utils/dates';
import { CATEGORY_LABELS, getLastCompletedDate } from '../utils/routineEngine';

function csvEscape(value: string | number): string {
  const str = String(value ?? '');
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function serializeBackupJson(data: ImpulsoData): string {
  const payload: ImpulsoData = {
    ...data,
    version: APP_VERSION,
    exportedAt: new Date().toISOString(),
  };
  return JSON.stringify(payload, null, 2);
}

export function buildGoalsCsvReport(data: ImpulsoData): string {
  const header = [
    'Meta',
    'Categoria',
    'Meta Diaria',
    'Unidade',
    'Dias Concluidos',
    'Ultima Conclusao',
    'Datas Concluidas',
  ].join(',');

  const rows = data.goals.map((goal) => {
    const lastDate = getLastCompletedDate(goal) ?? '-';
    const sortedDates = [...goal.completedDates].sort().join(' | ');
    return [
      csvEscape(goal.title),
      csvEscape(CATEGORY_LABELS[goal.category]),
      csvEscape(formatNumberCompact(goal.targetValue)),
      csvEscape(goal.unit),
      csvEscape(goal.completedDates.length),
      csvEscape(lastDate),
      csvEscape(sortedDates),
    ].join(',');
  });

  const logsHeader = '\n\nData,Meta,Quantidade,Unidade';
  const logRows = data.checkIns.map((log) =>
    [
      csvEscape(log.date),
      csvEscape(log.title),
      csvEscape(formatNumberCompact(log.amount)),
      csvEscape(log.unit),
    ].join(',')
  );

  return [header, ...rows, logsHeader, ...logRows].join('\n');
}

async function exportFileContent(
  filename: string,
  content: string,
  mimeType: string,
  shareTitle: string
): Promise<'native_share' | 'web_download'> {
  if (Capacitor.isNativePlatform()) {
    const written = await Filesystem.writeFile({
      path: filename,
      data: content,
      directory: Directory.Cache,
      encoding: Encoding.UTF8,
    });

    await Share.share({
      title: shareTitle,
      text: `Exportação do Impulso (${filename})`,
      url: written.uri,
      dialogTitle: shareTitle,
    });
    return 'native_share';
  }

  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
  return 'web_download';
}

export async function exportBackupJson(data: ImpulsoData): Promise<'native_share' | 'web_download'> {
  const dateStamp = toLocalDateKey();
  const filename = `impulso-backup-${dateStamp}.json`;
  const content = serializeBackupJson(data);
  return exportFileContent(filename, content, 'application/json;charset=utf-8', 'Exportar backup JSON');
}

export async function exportReportCsv(data: ImpulsoData): Promise<'native_share' | 'web_download'> {
  const dateStamp = toLocalDateKey();
  const filename = `impulso-relatorio-${dateStamp}.csv`;
  const content = '\uFEFF' + buildGoalsCsvReport(data);
  return exportFileContent(filename, content, 'text/csv;charset=utf-8', 'Exportar relatório CSV');
}

export async function copyTextSafe(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Continua para fallback manual abaixo
  }

  try {
    const area = document.createElement('textarea');
    area.value = text;
    area.style.position = 'fixed';
    area.style.opacity = '0';
    document.body.appendChild(area);
    area.focus();
    area.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(area);
    return ok;
  } catch {
    return false;
  }
}

export function mergeImpulsoData(current: ImpulsoData, incoming: ImpulsoData): ImpulsoData {
  const mergeById = <T extends { id: string }>(base: T[], extra: T[]): T[] => {
    const map = new Map<string, T>();
    for (const item of base) map.set(item.id, item);
    for (const item of extra) map.set(item.id, item);
    return Array.from(map.values());
  };

  return {
    version: APP_VERSION,
    goals: mergeById(current.goals, incoming.goals),
    checkIns: mergeById(current.checkIns, incoming.checkIns),
    reminders: mergeById(current.reminders, incoming.reminders),
    settings: {
      ...current.settings,
      ...incoming.settings,
    },
  };
}
