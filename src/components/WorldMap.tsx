import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import * as d3 from 'd3';
import type { World } from '../data/world';

interface Props {
  world: World;
  current: string;
  stamped: Set<string>;
  passed: Set<string>;
  /** Next-move options, numbered on the map. */
  options: string[];
  highlighted: string | null;
  /** Countries in travel order, for the optional route line. */
  route: string[];
  showRoute: boolean;
  /** Countries the camera should frame. */
  focus: string[];
  onSelect: (code: string) => void;
  onHover: (code: string | null) => void;
}

const FLY_MS = 1600;
/** Touch screens get bigger pins to tap. */
const coarse = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
/** Latitude range shown. Mercator stretches the poles, and Antarctica isn't playable. */
const NORTH = 84;
const SOUTH = -60;
/** The world is drawn three times side by side so panning wraps around forever. */
const COPIES = [-1, 0, 1];

/** Wraps a horizontal offset into (-span, 0], so the middle copies always cover the screen. */
function wrapX(x: number, span: number): number {
  let w = x % span;
  if (w > 0) w -= span;
  return w;
}

export function WorldMap({ world, current, stamped, passed, options, highlighted, route, showRoute, focus, onSelect, onHover }: Props) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const gRef = useRef<SVGGElement>(null);
  const pinsRef = useRef<SVGGElement>(null);
  const zoomRef = useRef<d3.ZoomBehavior<SVGSVGElement, unknown> | null>(null);
  const flownRef = useRef<{ focus: string; size: string } | null>(null);
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);

  useLayoutEffect(() => {
    const el = wrapRef.current!;
    const ro = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      if (width < 1 || height < 1) return;
      setSize((s) => (s && Math.abs(s.w - width) < 1 && Math.abs(s.h - height) < 1 ? s : { w: width, h: height }));
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const geo = useMemo(() => {
    if (!size) return null;
    const { w, h } = size;
    // Size one copy of the world so it is at least as wide and as tall as the view.
    const unit = d3.geoMercator().scale(1 / (2 * Math.PI)).translate([0, 0]);
    const aspect = unit([0, SOUTH])![1] - unit([0, NORTH])![1]; // height / width
    const worldW = Math.max(w, h / aspect);
    const worldH = worldW * aspect;
    const projection = d3.geoMercator().scale(worldW / (2 * Math.PI)).translate([worldW / 2, 0]);
    projection.translate([worldW / 2, -projection([0, NORTH])![1]]);
    projection.clipExtent([[0, 0], [worldW, worldH]]);
    const path = d3.geoPath(projection);
    return {
      w,
      h,
      worldW,
      worldH,
      projection,
      path,
      shapes: world.features.map((f) => path(f) ?? ''),
      graticule: path(d3.geoGraticule10()) ?? '',
    };
  }, [size, world]);

  /** Draws the camera transform, wrapped horizontally so the world loops. */
  const render = useCallback(
    (t: d3.ZoomTransform) => {
      if (!geo) return;
      const x = wrapX(t.x, geo.worldW * t.k);
      gRef.current?.setAttribute('transform', `translate(${x},${t.y}) scale(${t.k})`);
      pinsRef.current?.querySelectorAll<SVGGElement>('[data-x]').forEach((el) => {
        const px = x + t.k * Number(el.dataset.x);
        const py = t.y + t.k * Number(el.dataset.y);
        el.setAttribute('transform', `translate(${px},${py})`);
      });
    },
    [geo],
  );

  // Pan and zoom: endless sideways, limited top and bottom to the map's edges.
  useEffect(() => {
    const svg = svgRef.current;
    if (!svg || !geo) return;
    const zoom = d3
      .zoom<SVGSVGElement, unknown>()
      .scaleExtent([1, 40])
      .extent([[0, 0], [geo.w, geo.h]])
      .translateExtent([[-Infinity, 0], [Infinity, geo.worldH]])
      .on('zoom', (e: d3.D3ZoomEvent<SVGSVGElement, unknown>) => render(e.transform));
    d3.select(svg).call(zoom).on('dblclick.zoom', null);
    zoomRef.current = zoom;
    return () => {
      d3.select(svg).on('.zoom', null);
    };
  }, [geo, render]);

  // Fly to the focus countries when they change; jump without animation on resize.
  const focusKey = focus.join(',');
  useEffect(() => {
    const svg = svgRef.current;
    const zoom = zoomRef.current;
    if (!svg || !zoom || !geo || !focus.length) return;
    const sizeKey = `${geo.w}x${geo.h}`;
    const prev = flownRef.current;
    if (prev && prev.focus === focusKey && prev.size === sizeKey) return;
    const animate = !prev || prev.focus !== focusKey;
    flownRef.current = { focus: focusKey, size: sizeKey };

    const sel = d3.select(svg);
    // Bring the camera back to the middle copy (invisible, since the copies are identical).
    let now = d3.zoomTransform(svg);
    const wrapped = wrapX(now.x, geo.worldW * now.k);
    if (wrapped !== now.x) {
      now = d3.zoomIdentity.translate(wrapped, now.y).scale(now.k);
      sel.interrupt().call(zoom.transform, now);
    }

    const countries = focus.map((code) => world.countries.get(code)).filter((c) => c != null);
    if (!countries.length) return;
    // Pick the copy of each country that's closest, so flights take the short way round.
    const nearestCopy = (x: number, ref: number) => COPIES.map((c) => c * geo.worldW).reduce((a, b) => (Math.abs(x + b - ref) < Math.abs(x + a - ref) ? b : a));
    const viewCentre = (geo.w / 2 - now.x) / now.k;
    const anchorX = geo.projection(countries[0].centroid)![0];
    const anchor = anchorX + nearestCopy(anchorX, viewCentre);
    // Frame the current country's outline, plus just the pins of any options, so a
    // huge neighbour like Russia doesn't zoom the map out to the whole world.
    const boxes = countries.map((c, i) => {
      const [px, py] = geo.projection(c.centroid)!;
      const dx = nearestCopy(px, anchor);
      if (i > 0) return [[px + dx - 20, py - 20], [px + dx + 20, py + 20]];
      const [[x0, y0], [x1, y1]] = geo.path.bounds(c.focus);
      return [[x0 + dx, y0], [x1 + dx, y1]];
    });
    const x0 = Math.min(...boxes.map((b) => b[0][0]));
    const y0 = Math.min(...boxes.map((b) => b[0][1]));
    const x1 = Math.max(...boxes.map((b) => b[1][0]));
    const y1 = Math.max(...boxes.map((b) => b[1][1]));
    const pad = boxes.length > 1 ? 0.75 : 0.5;
    const maxZoom = boxes.length > 1 ? 6 : 10;
    const k = Math.max(1, Math.min(maxZoom, pad / Math.max((x1 - x0) / geo.w, (y1 - y0) / geo.h)));
    const target = d3.zoomIdentity.translate(geo.w / 2, geo.h / 2).scale(k).translate(-(x0 + x1) / 2, -(y0 + y1) / 2);
    if (animate) sel.transition().duration(FLY_MS).ease(d3.easeCubicInOut).call(zoom.transform, target);
    else sel.call(zoom.transform, target);
  }, [focusKey, geo, focus, world]);

  // Keep pins in place after every render.
  useLayoutEffect(() => {
    if (svgRef.current) render(d3.zoomTransform(svgRef.current));
  });

  const optionSet = new Set(options);
  const classFor = (code: string | null) => {
    if (!code) return 'shape shape-unplayable';
    if (code === current) return 'shape shape-current';
    if (optionSet.has(code)) return `shape shape-option${code === highlighted ? ' is-highlighted' : ''}`;
    if (stamped.has(code)) return 'shape shape-stamped';
    if (passed.has(code)) return 'shape shape-passed';
    return 'shape';
  };

  const pinAt = (code: string) => {
    const c = world.countries.get(code);
    const p = c && geo?.projection(c.centroid);
    return p ? { x: p[0], y: p[1] } : null;
  };

  const routeLine =
    showRoute && geo && route.length > 1
      ? geo.path({
          type: 'LineString',
          coordinates: route.map((code) => world.countries.get(code)?.centroid).filter((p) => p != null),
        })
      : null;

  const currentPin = pinAt(current);

  const worldCopy = (copy: number) =>
    geo && (
      <g key={copy} transform={`translate(${copy * geo.worldW},0)`}>
        <path className="graticule" d={geo.graticule} />
        {world.features.map((_, i) => {
          const code = world.featureCode[i];
          const isOption = code != null && optionSet.has(code);
          return (
            <path
              key={i}
              d={geo.shapes[i]}
              className={classFor(code)}
              onClick={isOption ? () => onSelect(code) : undefined}
              onMouseEnter={isOption ? () => onHover(code) : undefined}
              onMouseLeave={isOption ? () => onHover(null) : undefined}
            >
              <title>{code ? world.countries.get(code)?.name : world.features[i].properties.name}</title>
            </path>
          );
        })}
        {routeLine && <path className="route" d={routeLine} />}
      </g>
    );

  return (
    <div className="map" ref={wrapRef}>
      {geo && (
        <svg ref={svgRef} width={geo.w} height={geo.h} role="img" aria-label="World map">
          <g ref={gRef}>{COPIES.map(worldCopy)}</g>
          <g ref={pinsRef}>
            {COPIES.flatMap((copy) => {
              const dx = copy * geo.worldW;
              const pins = options.map((code, i) => {
                const p = pinAt(code);
                if (!p) return null;
                return (
                  <g
                    key={`${code}:${copy}`}
                    data-x={p.x + dx}
                    data-y={p.y}
                    className={`pin pin-option${code === highlighted ? ' is-highlighted' : ''}`}
                    onClick={() => onSelect(code)}
                    onMouseEnter={() => onHover(code)}
                    onMouseLeave={() => onHover(null)}
                  >
                    <circle r={coarse ? 15 : 11} />
                    <text dy="0.35em">{i + 1}</text>
                  </g>
                );
              });
              if (currentPin) {
                pins.push(
                  <g key={`current:${copy}`} data-x={currentPin.x + dx} data-y={currentPin.y} className="pin pin-current">
                    <circle className="pulse" r={8} />
                    <circle r={6} />
                  </g>,
                );
              }
              return pins;
            })}
          </g>
        </svg>
      )}
    </div>
  );
}
