import { formatDistanceM } from '@/features/dispatch/filters';
import type { VehicleType } from '@/features/fleet/types';
import { fromTimeInput, toTimeInput } from '@/features/ops/dates';
import { formatPoint } from '@/lib/format';
import type { LatLng } from '@/lib/geo';
import { oneOf, type ParamSource, positiveInt, toSearch } from '@/lib/query-params';
import {
  CORNERS_MAX,
  type NewZoneRule,
  RADIUS_MAX_M,
  type StaffFloodReport,
  ZONE_KINDS,
  type ZoneKind,
  type ZoneRule,
  type ZoneRuleChange,
} from './types';

export const ZONE_PAGE_SIZE = 20;

export const LIVE = ['yes', 'no'] as const;

export interface ZoneFilters {
  page: number;
  live?: (typeof LIVE)[number];
  kind?: ZoneKind;
}

export const parseZoneFilters = (params: ParamSource): ZoneFilters => ({
  page: positiveInt(params.get('page')) ?? 1,
  live: oneOf(params.get('live'), LIVE),
  kind: oneOf(params.get('kind'), ZONE_KINDS),
});

export const zoneFiltersToSearch = ({ page, live, kind }: ZoneFilters): string => toSearch({ live, kind, page: page === 1 ? undefined : page });

/** The query of GET /zone-rules. */
export const zonesQuery = ({ page, live, kind }: ZoneFilters) => ({ page, limit: ZONE_PAGE_SIZE, active: live && live === 'yes', kind });

export const FLOOD_LISTS = ['live', 'over', 'all'] as const;

export interface FloodFilters {
  page: number;
  /** The page opens with the water that is there now. */
  list: (typeof FLOOD_LISTS)[number];
}

export const parseFloodFilters = (params: ParamSource): FloodFilters => ({
  page: positiveInt(params.get('page')) ?? 1,
  list: oneOf(params.get('list'), FLOOD_LISTS) ?? 'live',
});

export const floodFiltersToSearch = ({ page, list }: FloodFilters): string =>
  toSearch({ list: list === 'live' ? undefined : list, page: page === 1 ? undefined : page });

/** The query of GET /flood-reports. */
export const floodsQuery = ({ page, list }: FloodFilters) => ({ page, limit: ZONE_PAGE_SIZE, active: list === 'all' ? undefined : list === 'live' });

export type FloodState = 'CONFIRMED' | 'NEW' | 'LOOKS_FALSE' | 'ENDED' | 'REMOVED';

/** The API counts the reporter as the first who says there is water, and confirms a report. The rest is for the eye. */
export function floodState(report: Pick<StaffFloodReport, 'removed_at' | 'active' | 'confirmed' | 'confirms' | 'denials'>): FloodState {
  if (report.removed_at) return 'REMOVED';
  if (!report.active) return 'ENDED';
  if (report.confirmed) return 'CONFIRMED';
  return report.denials > report.confirms + 1 ? 'LOOKS_FALSE' : 'NEW';
}

export type ZoneState = 'IN_FORCE' | 'NOT_STARTED' | 'ENDED' | 'REMOVED';

export function zoneState(rule: Pick<ZoneRule, 'starts_at' | 'ends_at' | 'removed_at'>, now = Date.now()): ZoneState {
  if (rule.removed_at) return 'REMOVED';
  if (Date.parse(rule.ends_at) <= now) return 'ENDED';
  return Date.parse(rule.starts_at) > now ? 'NOT_STARTED' : 'IN_FORCE';
}

/** A circle's centre and radius, or the corners of a polygon. */
export type Area = { center: LatLng; radiusM: number } | { corners: LatLng[] };

export interface MapShape {
  id: number | string;
  label: string;
  tone: 'ban' | 'water';
  /** Drawn with a broken line: nobody has confirmed it. */
  unsure?: boolean;
  area: Area;
}

export function zoneArea(rule: Pick<ZoneRule, 'polygon' | 'center_lat' | 'center_lng' | 'radius_m'>): Area {
  return rule.polygon ? { corners: rule.polygon } : { center: { lat: rule.center_lat ?? 0, lng: rule.center_lng ?? 0 }, radiusM: rule.radius_m ?? 0 };
}

export function areaText(rule: Pick<ZoneRule, 'polygon' | 'center_lat' | 'center_lng' | 'radius_m'>): string {
  const area = zoneArea(rule);
  return 'corners' in area ? `a polygon with ${area.corners.length} corners` : `${formatDistanceM(area.radiusM)} around ${formatPoint(area.center)}`;
}

export const zoneShape = (rule: ZoneRule): MapShape => ({
  id: rule.id,
  label: `Zone #${rule.id}: ${rule.reason}`,
  tone: rule.kind === 'DIRECTIVE' ? 'ban' : 'water',
  area: zoneArea(rule),
});

/** The water is reported as one point. */
export const floodShape = (report: StaffFloodReport): MapShape => ({
  id: report.id,
  label: `Report #${report.id}${report.note ? `: ${report.note}` : ''}`,
  tone: 'water',
  unsure: !report.confirmed,
  area: { center: { lat: report.lat, lng: report.lng }, radiusM: 0 },
});

/** The form of a new zone, as it is typed. Times are Dhaka times. */
export interface ZoneDraft {
  kind: ZoneKind;
  vehicles: VehicleType[];
  shape: 'circle' | 'polygon';
  /** "latitude, longitude", one point per line: the centre, or the corners in order. */
  points: string;
  radius: string;
  starts: string;
  ends: string;
  reason: string;
}

export const EMPTY_DRAFT: ZoneDraft = { kind: 'DIRECTIVE', vehicles: ['BIKE'], shape: 'circle', points: '', radius: '500', starts: '', ends: '', reason: '' };

/** The points that were typed, or null when a line is not "latitude, longitude". */
export function readPoints(text: string): LatLng[] | null {
  const points: LatLng[] = [];
  for (const line of text.split('\n')) {
    if (!line.trim()) continue;
    const parts = /^(-?\d+(?:\.\d+)?)(?:\s*,\s*|\s+)(-?\d+(?:\.\d+)?)$/.exec(line.trim());
    const [lat, lng] = parts ? [Number(parts[1]), Number(parts[2])] : [NaN, NaN];
    if (!(Math.abs(lat) <= 90 && Math.abs(lng) <= 180)) return null;
    points.push({ lat, lng });
  }
  return points;
}

/** A click on the map: the centre of a circle moves there, a polygon gets one more corner. */
export function addPoint(draft: Pick<ZoneDraft, 'shape' | 'points'>, { lat, lng }: LatLng): string {
  const line = `${lat}, ${lng}`;
  return draft.shape === 'circle' || !draft.points.trim() ? line : `${draft.points.trimEnd()}\n${line}`;
}

/** What the map can already draw of the draft. */
export function draftArea(draft: Pick<ZoneDraft, 'shape' | 'points' | 'radius'>): Area | null {
  const points = readPoints(draft.points);
  if (!points || points.length === 0) return null;
  return draft.shape === 'polygon' ? { corners: points } : { center: points[0], radiusM: Number(draft.radius) || 0 };
}

/** Why these points are no centre or no polygon, or undefined. */
function pointsError({ shape, points: text }: Pick<ZoneDraft, 'shape' | 'points'>): string | undefined {
  const points = readPoints(text);
  if (!points) return 'Write each point as latitude, longitude. Example: 23.7806, 90.4070';
  if (shape === 'circle') return points.length === 1 ? undefined : 'Choose one place, the centre';
  return points.length < 3 || points.length > CORNERS_MAX ? `Choose 3 to ${CORNERS_MAX} corners` : undefined;
}

/** Why a zone cannot end then, or undefined. Without a start it starts now. */
export function endError({ starts, ends }: Pick<ZoneDraft, 'starts' | 'ends'>, now = Date.now()): string | undefined {
  const end = Date.parse(fromTimeInput(ends));
  if (starts && end <= Date.parse(fromTimeInput(starts))) return 'The end must be after the start';
  return end <= now ? 'The end must be in the future' : undefined;
}

/** What is wrong with a draft beyond its single fields (CreateZoneRuleDto and the service behind it). */
export function zoneErrors(draft: ZoneDraft, now = Date.now()): Partial<Record<'points' | 'radius' | 'ends', string>> {
  const radius = Number(draft.radius);
  const errors = {
    points: pointsError(draft),
    radius:
      draft.shape === 'circle' && !(/^\d+$/.test(draft.radius.trim()) && radius >= 1 && radius <= RADIUS_MAX_M)
        ? `Type whole metres, 1 to ${RADIUS_MAX_M.toLocaleString('en-US')}`
        : undefined,
    ends: draft.ends ? endError(draft, now) : draft.kind === 'DIRECTIVE' ? 'A directive needs an end' : undefined,
  };
  return Object.fromEntries(Object.entries(errors).filter(([, error]) => error));
}

export function zoneInput(draft: ZoneDraft): NewZoneRule {
  const points = readPoints(draft.points) ?? [];
  return {
    kind: draft.kind,
    vehicle_types: draft.vehicles,
    ...(draft.shape === 'polygon' ? { polygon: points } : { center_lat: points[0]?.lat, center_lng: points[0]?.lng, radius_m: Number(draft.radius) }),
    ...(draft.starts ? { starts_at: fromTimeInput(draft.starts) } : {}),
    ...(draft.ends ? { ends_at: fromTimeInput(draft.ends) } : {}),
    reason: draft.reason.trim(),
  };
}

export type ZoneEdit = Pick<ZoneDraft, 'vehicles' | 'starts' | 'ends' | 'reason'>;

export const zoneEdit = (rule: ZoneRule): ZoneEdit => ({
  vehicles: rule.vehicle_types,
  starts: toTimeInput(rule.starts_at),
  ends: toTimeInput(rule.ends_at),
  reason: rule.reason,
});

/** Only what is different: the API refuses an empty change, and checks times only when they are sent. */
export function zoneChanges(rule: ZoneRule, form: ZoneEdit): ZoneRuleChange {
  const old = zoneEdit(rule);
  return {
    ...([...form.vehicles].sort().join() !== [...old.vehicles].sort().join() ? { vehicle_types: form.vehicles } : {}),
    ...(form.starts !== old.starts ? { starts_at: fromTimeInput(form.starts) } : {}),
    ...(form.ends !== old.ends ? { ends_at: fromTimeInput(form.ends) } : {}),
    ...(form.reason.trim() !== old.reason ? { reason: form.reason.trim() } : {}),
  };
}
