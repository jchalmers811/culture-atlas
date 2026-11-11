import * as d3 from 'd3';
import { feature, neighbors } from 'topojson-client';
import type { GeometryCollection, Topology } from 'topojson-specification';
import type { Feature, FeatureCollection, MultiPolygon, Polygon, Position } from 'geojson';
import isoCountries from 'i18n-iso-countries';
import worldUrl from 'world-atlas/countries-50m.json?url';
import { SEA_ROUTES } from './seaRoutes';

type ShapeProps = { name: string };
export type CountryFeature = Feature<Polygon | MultiPolygon, ShapeProps>;

export interface Country {
  code: string; // ISO 3166-1 alpha-2, as used by TMDB
  name: string;
  /** The country's largest landmass, used for centring the map and distances. */
  focus: CountryFeature;
  centroid: [number, number];
  land: string[];
  sea: string[];
}

export interface World {
  features: CountryFeature[];
  /** Country code for each feature, or null when the shape isn't playable. */
  featureCode: (string | null)[];
  countries: Map<string, Country>;
  /** Playable countries, sorted by name. */
  playable: Country[];
}

/** Uninhabited territories that can't be travelled to. */
const EXCLUDED = new Set(['AQ', 'HM', 'GS', 'TF', 'IO', 'BV', 'UM']);
/** Shapes without an ISO numeric id on the map, matched by name. */
const CODE_BY_SHAPE_NAME: Record<string, string> = { Kosovo: 'XK' };
const NAME_FIXES: Record<string, string> = {
  CD: 'DR Congo',
  CG: 'Republic of the Congo',
  MM: 'Myanmar',
  HK: 'Hong Kong',
  MO: 'Macau',
  PS: 'Palestine',
  CI: "Côte d'Ivoire",
  FM: 'Micronesia',
  VA: 'Vatican City',
  KP: 'North Korea',
  KR: 'South Korea',
};

const regionNames = new Intl.DisplayNames(['en'], { type: 'region' });

function countryName(code: string, fallback: string): string {
  if (NAME_FIXES[code]) return NAME_FIXES[code];
  try {
    const name = regionNames.of(code);
    if (name && name !== code) return name.replace(/ & /g, ' and ');
  } catch {
    // fall through to the map's own name
  }
  return fallback;
}

function largestPolygon(f: CountryFeature): CountryFeature {
  if (f.geometry.type === 'Polygon') return f;
  let best: Position[][] = f.geometry.coordinates[0];
  let bestArea = -1;
  for (const poly of f.geometry.coordinates) {
    const area = d3.geoArea({ type: 'Polygon', coordinates: poly });
    if (area > bestArea) {
      bestArea = area;
      best = poly;
    }
  }
  return { type: 'Feature', properties: f.properties, geometry: { type: 'Polygon', coordinates: best } };
}

export async function loadWorld(): Promise<World> {
  const res = await fetch(worldUrl);
  if (!res.ok) throw new Error(`Could not load the world map (${res.status}).`);
  const topo = (await res.json()) as Topology<{ countries: GeometryCollection<ShapeProps> }>;
  const geoms = topo.objects.countries.geometries;
  const fc = feature(topo, topo.objects.countries) as FeatureCollection<Polygon | MultiPolygon, ShapeProps>;
  const features = fc.features as CountryFeature[];

  const featureCode = geoms.map((g) => {
    const code =
      CODE_BY_SHAPE_NAME[(g.properties as ShapeProps | undefined)?.name ?? ''] ??
      (g.id != null ? isoCountries.numericToAlpha2(String(g.id).padStart(3, '0')) : undefined);
    return code && !EXCLUDED.has(code) ? code : null;
  });

  // Group shapes by country code (a few countries have more than one shape).
  const shapesByCode = new Map<string, number[]>();
  featureCode.forEach((code, i) => {
    if (!code) return;
    shapesByCode.set(code, [...(shapesByCode.get(code) ?? []), i]);
  });

  // Layer 1: land borders, from shapes that share a boundary on the map.
  const adjacency = neighbors(geoms);
  const land = new Map<string, Set<string>>();
  adjacency.forEach((others, i) => {
    const a = featureCode[i];
    if (!a) return;
    for (const j of others) {
      const b = featureCode[j];
      if (!b || b === a) continue;
      if (!land.has(a)) land.set(a, new Set());
      land.get(a)!.add(b);
    }
  });

  // Layer 2: hand-made sea routes.
  const sea = new Map<string, Set<string>>();
  for (const [a, b] of SEA_ROUTES) {
    if (!shapesByCode.has(a) || !shapesByCode.has(b)) continue;
    if (!sea.has(a)) sea.set(a, new Set());
    if (!sea.has(b)) sea.set(b, new Set());
    sea.get(a)!.add(b);
    sea.get(b)!.add(a);
  }

  const countries = new Map<string, Country>();
  for (const [code, indices] of shapesByCode) {
    const primary = indices
      .map((i) => features[i])
      .reduce((a, b) => (d3.geoArea(b) > d3.geoArea(a) ? b : a));
    const focus = largestPolygon(primary);
    const landSet = land.get(code) ?? new Set<string>();
    countries.set(code, {
      code,
      name: countryName(code, primary.properties.name),
      focus,
      centroid: d3.geoCentroid(focus) as [number, number],
      land: [...landSet],
      sea: [...(sea.get(code) ?? [])].filter((c) => !landSet.has(c)),
    });
  }

  const playable = [...countries.values()].sort((a, b) => a.name.localeCompare(b.name));
  return { features, featureCode, countries, playable };
}

const EARTH_RADIUS_KM = 6371;

export function distanceKm(a: Country, b: Country): number {
  return Math.round(d3.geoDistance(a.centroid, b.centroid) * EARTH_RADIUS_KM);
}
