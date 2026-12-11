export const MAX_VENUE_NAME_LENGTH = 120;
export const MAX_BATCH_LABEL_LENGTH = 80;

export interface AdminCodeRow {
  id: string;
  code: string;
  pack_id: string | null;
  status: string;
  invitation_id: string | null;
  used_at: string | null;
  created_at: string;
  venue_name: string | null;
  batch_label: string | null;
}

export interface VenueReportCode {
  code: string;
  venueName: string;
  batchLabel: string;
  status: string;
  statusLabel: string;
  invitationSlug: string;
  createdAtLabel: string;
  usedAtLabel: string;
}

export interface VenueReport {
  key: string;
  venueName: string;
  displayName: string;
  total: number;
  used: number;
  available: number;
  voided: number;
  consumptionPercent: number;
  availablePercent: number;
  lowStock: boolean;
  freeCodes: string[];
  csv: string;
}

export interface VenueReportOptions {
  invitationSlugs: Map<string, string>;
  packNames: Map<string, string>;
  formatDateTime: (raw: string | null) => string;
}

const UNASSIGNED_KEY = '__sin_salon__';
const STATUS_LABELS: Record<string, string> = {
  unused: 'Disponible',
  used: 'Usado',
  void: 'Anulado',
};

export function normalizeVenueName(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  return raw.replace(/\s+/g, ' ').trim().slice(0, MAX_VENUE_NAME_LENGTH);
}

export function normalizeBatchLabel(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  return raw.replace(/\s+/g, ' ').trim().slice(0, MAX_BATCH_LABEL_LENGTH);
}

export function getCodeStatusLabel(status: string): string {
  return STATUS_LABELS[status] || status;
}

export function buildDefaultBatchLabel(quantity: number): string {
  const date = new Date().toLocaleDateString('es-AR', {
    month: 'short',
    year: 'numeric',
  });
  return `Lote ${quantity} - ${date}`;
}

function csvEscape(value: string | null | undefined): string {
  return `"${(value || '').replace(/"/g, '""')}"`;
}

function buildCsv(codes: VenueReportCode[]): string {
  const header = [
    'codigo',
    'salon',
    'lote',
    'estado',
    'invitacion',
    'creado',
    'usado',
  ];
  const lines = [
    header.map(csvEscape).join(','),
    ...codes.map((code) =>
      [
        code.code,
        code.venueName,
        code.batchLabel,
        code.statusLabel,
        code.invitationSlug,
        code.createdAtLabel,
        code.usedAtLabel,
      ]
        .map(csvEscape)
        .join(',')
    ),
  ];

  return lines.join('\r\n');
}

export function buildVenueReports(
  codes: AdminCodeRow[],
  options: VenueReportOptions
): VenueReport[] {
  const groups = new Map<string, VenueReportCode[]>();

  codes.forEach((code) => {
    const venueName = normalizeVenueName(code.venue_name);
    const key = venueName
      ? venueName.toLocaleLowerCase('es-AR')
      : UNASSIGNED_KEY;
    const batchLabel =
      normalizeBatchLabel(code.batch_label) ||
      (code.pack_id
        ? options.packNames.get(code.pack_id) || 'Sin lote'
        : 'Sin lote');
    const reportCode: VenueReportCode = {
      code: code.code,
      venueName: venueName || 'Sin salón asignado',
      batchLabel,
      status: code.status,
      statusLabel: getCodeStatusLabel(code.status),
      invitationSlug: code.invitation_id
        ? options.invitationSlugs.get(code.invitation_id) || ''
        : '',
      createdAtLabel: options.formatDateTime(code.created_at),
      usedAtLabel: options.formatDateTime(code.used_at),
    };
    const list = groups.get(key) ?? [];
    list.push(reportCode);
    groups.set(key, list);
  });

  return [...groups.entries()]
    .map(([key, groupCodes]) => {
      const sortedCodes = [...groupCodes].sort((a, b) =>
        a.code.localeCompare(b.code)
      );
      const used = sortedCodes.filter((code) => code.status === 'used').length;
      const available = sortedCodes.filter(
        (code) => code.status === 'unused'
      ).length;
      const voided = sortedCodes.filter(
        (code) => code.status === 'void'
      ).length;
      const marketable = used + available;
      const consumptionPercent =
        marketable > 0 ? Math.round((used / marketable) * 100) : 0;
      const availablePercent =
        marketable > 0 ? Math.round((available / marketable) * 100) : 0;
      const unassigned = key === UNASSIGNED_KEY;

      return {
        key,
        venueName: unassigned ? '' : sortedCodes[0].venueName,
        displayName: unassigned
          ? 'Sin salón asignado'
          : sortedCodes[0].venueName,
        total: sortedCodes.length,
        used,
        available,
        voided,
        consumptionPercent,
        availablePercent,
        lowStock: marketable > 0 && availablePercent <= 20,
        freeCodes: sortedCodes
          .filter((code) => code.status === 'unused')
          .map((code) => code.code),
        csv: buildCsv(sortedCodes),
      };
    })
    .sort((a, b) => {
      if (a.key === UNASSIGNED_KEY) return 1;
      if (b.key === UNASSIGNED_KEY) return -1;
      return a.displayName.localeCompare(b.displayName, 'es-AR');
    });
}
