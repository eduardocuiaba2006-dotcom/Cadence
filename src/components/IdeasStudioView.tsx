import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Eraser,
  Pin,
  Plus,
  Search,
  Trash2,
  Undo2,
} from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import {
  FIELD_LIMITS,
  type IdeaItem,
  type IdeaKind,
  type SketchStroke,
} from '../types';
import { isValidHexColor } from '../utils/plannerMath';

interface IdeasStudioViewProps {
  ideas: IdeaItem[];
  onCreateIdea: (input: Omit<IdeaItem, 'id' | 'ownerId' | 'createdAtMs'>) => Promise<void>;
  onTogglePin: (ideaId: string, pinned: boolean) => Promise<void>;
  onDeleteIdea: (ideaId: string) => Promise<void>;
}

const IDEA_KINDS: IdeaKind[] = ['Idea', 'Design', 'Sketch', 'Palette', 'Reference'];
const SKETCH_COLORS = ['#0F172A', '#2563EB', '#059669', '#D97706', '#DC2626', '#F8FAFC'];

function renderStrokesOnCanvas(canvas: HTMLCanvasElement, strokes: SketchStroke[]): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const stroke of strokes) {
    if (stroke.points.length < 2) continue;
    ctx.strokeStyle = stroke.color;
    ctx.lineWidth = stroke.width;
    ctx.beginPath();
    ctx.moveTo(stroke.points[0].x, stroke.points[0].y);
    for (let i = 1; i < stroke.points.length; i += 1) {
      ctx.lineTo(stroke.points[i].x, stroke.points[i].y);
    }
    ctx.stroke();
  }
}

export const IdeasStudioView: React.FC<IdeasStudioViewProps> = ({
  ideas,
  onCreateIdea,
  onTogglePin,
  onDeleteIdea,
}) => {
  const { t } = useLanguage();
  const [kindFilter, setKindFilter] = useState<'All' | IdeaKind>('All');
  const [searchQuery, setSearchQuery] = useState('');

  // Composer State
  const [title, setTitle] = useState('');
  const [kind, setKind] = useState<IdeaKind>('Design');
  const [body, setBody] = useState('');
  const [swatches, setSwatches] = useState<string[]>([]);
  const [swatchPicker, setSwatchPicker] = useState('#2563EB');
  const [showSketchPad, setShowSketchPad] = useState(false);
  const [strokes, setStrokes] = useState<SketchStroke[]>([]);
  const [brushColor, setBrushColor] = useState('#2563EB');
  const [brushWidth, setBrushWidth] = useState(3);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [copiedHex, setCopiedHex] = useState<string | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawingRef = useRef(false);
  const activePointsRef = useRef<{ x: number; y: number }[]>([]);

  useEffect(() => {
    if (showSketchPad && canvasRef.current) {
      renderStrokesOnCanvas(canvasRef.current, strokes);
    }
  }, [showSketchPad, strokes]);

  const getCanvasPoint = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return {
      x: Math.round((e.clientX - rect.left) * scaleX),
      y: Math.round((e.clientY - rect.top) * scaleY),
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (strokes.length >= FIELD_LIMITS.ideaStrokes) return;
    drawingRef.current = true;
    const pt = getCanvasPoint(e);
    activePointsRef.current = [pt];
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current || !canvasRef.current) return;
    const pt = getCanvasPoint(e);
    const pts = activePointsRef.current;
    // Decimate points slightly so Firestore vector docs stay compact
    const last = pts[pts.length - 1];
    if (!last || Math.hypot(pt.x - last.x, pt.y - last.y) >= 4) {
      pts.push(pt);
      renderStrokesOnCanvas(canvasRef.current, [
        ...strokes,
        { color: brushColor, width: brushWidth, points: pts },
      ]);
    }
  };

  const handlePointerUp = () => {
    if (!drawingRef.current) return;
    drawingRef.current = false;
    if (activePointsRef.current.length >= 2) {
      setStrokes((prev) => [
        ...prev.slice(0, FIELD_LIMITS.ideaStrokes - 1),
        { color: brushColor, width: brushWidth, points: [...activePointsRef.current] },
      ]);
    }
    activePointsRef.current = [];
  };

  const handleAddSwatch = () => {
    const upper = swatchPicker.toUpperCase();
    if (!isValidHexColor(upper)) return;
    if (swatches.includes(upper) || swatches.length >= FIELD_LIMITS.ideaSwatches) return;
    setSwatches((prev) => [...prev, upper]);
  };

  const handleCopyHex = async (hex: string) => {
    try {
      await navigator.clipboard.writeText(hex);
      setCopiedHex(hex);
      window.setTimeout(() => setCopiedHex(null), 1400);
    } catch {
      // Clipboard unavailable in headless browser
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setFormError(t.studio.errTitleRequired);
      return;
    }
    setFormError(null);
    setSaving(true);
    try {
      await onCreateIdea({
        title: title.trim(),
        kind,
        body: body.trim(),
        swatches,
        sketchStrokes: strokes,
        pinned: false,
      });
      setTitle('');
      setBody('');
      setSwatches([]);
      setStrokes([]);
      setShowSketchPad(false);
    } finally {
      setSaving(false);
    }
  };

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return ideas
      .filter((item) => {
        if (kindFilter !== 'All' && item.kind !== kindFilter) return false;
        if (q && !item.title.toLowerCase().includes(q) && !item.body.toLowerCase().includes(q)) {
          return false;
        }
        return true;
      })
      .sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.createdAtMs - a.createdAtMs);
  }, [ideas, kindFilter, searchQuery]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
          {t.studio.title}
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          {t.studio.subtitle}
        </p>
      </div>

      {/* Idea / Design Capture Composer */}
      <form
        onSubmit={handleSubmit}
        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4"
      >
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
          <div className="sm:col-span-8">
            <label htmlFor="idea-title" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
              {t.common.title}
            </label>
            <input
              id="idea-title"
              type="text"
              maxLength={FIELD_LIMITS.ideaTitle}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={t.studio.titlePlaceholder}
              className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[var(--accent-500)]"
            />
          </div>
          <div className="sm:col-span-4">
            <label htmlFor="idea-kind" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
              {t.common.type}
            </label>
            <select
              id="idea-kind"
              value={kind}
              onChange={(e) => setKind(e.target.value as IdeaKind)}
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
            >
              {IDEA_KINDS.map((k) => (
                <option key={k} value={k}>
                  {t.enums.ideaKind[k]}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label htmlFor="idea-body" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
            {t.studio.notesLabel}
          </label>
          <textarea
            id="idea-body"
            rows={3}
            maxLength={FIELD_LIMITS.ideaBody}
            value={body}
            onChange={(e) => setBody(e.target.value)}
            placeholder={t.studio.notesPlaceholder}
            className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[var(--accent-500)]"
          />
        </div>

        {/* Swatch Collector + Sketch Pad Toggle */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
          <div className="flex flex-wrap items-center gap-2">
            <label htmlFor="swatch-color-input" className="text-xs text-slate-500 dark:text-slate-400">
              {t.studio.paletteSwatchLabel}
            </label>
            <input
              id="swatch-color-input"
              type="color"
              value={swatchPicker}
              onChange={(e) => setSwatchPicker(e.target.value)}
              className="w-8 h-8 rounded cursor-pointer border border-slate-200 dark:border-slate-700 bg-transparent"
            />
            <button
              type="button"
              onClick={handleAddSwatch}
              className="px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-[var(--accent-500)] transition-colors whitespace-nowrap"
            >
              {t.studio.addSwatchBtn}
            </button>
            <button
              type="button"
              onClick={() => setShowSketchPad((s) => !s)}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap ${
                showSketchPad
                  ? 'border-[var(--accent-500)] bg-[var(--accent-soft)] text-[var(--accent-link)]'
                  : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-[var(--accent-500)]'
              }`}
            >
              {showSketchPad ? t.studio.hideSketchPad : t.studio.attachQuickSketch}
            </button>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-5 py-2 text-sm font-medium rounded-lg bg-[var(--accent-500)] text-[var(--accent-contrast)] hover:bg-[var(--accent-600)] transition-colors whitespace-nowrap disabled:opacity-60"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>{saving ? t.common.saving : t.studio.saveEntry}</span>
          </button>
        </div>

        {swatches.length > 0 && (
          <div className="flex flex-wrap items-center gap-2">
            {swatches.map((hex) => (
              <button
                key={hex}
                type="button"
                onClick={() => setSwatches((prev) => prev.filter((c) => c !== hex))}
                aria-label={t.studio.removeSwatchAria(hex)}
                className="inline-flex items-center gap-1.5 px-2 py-1 text-xs font-mono-num rounded-md border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-red-400"
              >
                <span className="w-3.5 h-3.5 rounded-sm border border-black/10" style={{ backgroundColor: hex }} />
                <span>{hex}</span>
              </button>
            ))}
          </div>
        )}

        {showSketchPad && (
          <div className="space-y-2.5 pt-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                {SKETCH_COLORS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setBrushColor(c)}
                    aria-label={t.studio.setBrushColorAria(c)}
                    className={`w-6 h-6 rounded-full border border-slate-300 dark:border-slate-700 ${
                      brushColor === c ? 'ring-2 ring-[var(--accent-500)] ring-offset-1' : ''
                    }`}
                    style={{ backgroundColor: c }}
                  />
                ))}
                <select
                  aria-label={t.studio.brushWidthAria}
                  value={brushWidth}
                  onChange={(e) => setBrushWidth(Number(e.target.value))}
                  className="ml-2 px-2 py-1 text-xs rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-200"
                >
                  <option value={2}>{t.studio.brushFine}</option>
                  <option value={3}>{t.studio.brushMedium}</option>
                  <option value={6}>{t.studio.brushBold}</option>
                </select>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setStrokes((prev) => prev.slice(0, -1))}
                  disabled={strokes.length === 0}
                  aria-label={t.studio.undoAria}
                  className="inline-flex items-center gap-1 px-2.5 py-1 text-xs rounded-md border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 disabled:opacity-40 whitespace-nowrap"
                >
                  <Undo2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{t.studio.undo}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setStrokes([])}
                  disabled={strokes.length === 0}
                  aria-label={t.studio.clearAria}
                  className="inline-flex items-center gap-1 px-2.5 py-1 text-xs rounded-md border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 disabled:opacity-40 whitespace-nowrap"
                >
                  <Eraser className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{t.studio.clear}</span>
                </button>
              </div>
            </div>

            <canvas
              ref={canvasRef}
              width={640}
              height={220}
              data-testid="idea-sketch-canvas"
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerCancel={handlePointerUp}
              className="w-full h-[200px] rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 touch-none cursor-crosshair"
            />
          </div>
        )}

        {formError && (
          <p role="alert" className="text-xs text-red-600 dark:text-red-400">
            {formError}
          </p>
        )}
      </form>

      {/* Filter & Search Row */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search
            className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            aria-label={t.studio.searchAria}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={t.studio.searchPlaceholder}
            className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
          />
        </div>

        <div className="flex items-center gap-1 overflow-x-auto">
          {(['All', ...IDEA_KINDS] as const).map((k) => (
            <button
              key={k}
              type="button"
              onClick={() => setKindFilter(k)}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                kindFilter === k
                  ? 'bg-[var(--accent-soft)] text-[var(--accent-link)]'
                  : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              {k === 'All' ? t.common.all : t.enums.ideaKind[k]}
            </button>
          ))}
        </div>
      </div>

      {/* Ideas Grid */}
      {filtered.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-10 text-center space-y-2">
          <p className="text-sm font-medium text-slate-800 dark:text-slate-200">
            {ideas.length === 0 ? t.studio.emptySpaceTitle : t.studio.emptyFilteredTitle}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {ideas.length === 0 ? t.studio.emptySpaceDesc : t.studio.emptyFilteredDesc}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map((item) => (
            <article
              key={item.id}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-col justify-between gap-4"
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white break-words">
                      {item.title}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      {t.enums.ideaKind[item.kind]}
                      {item.pinned ? ` · ${t.studio.pinnedBadge}` : ''}
                    </p>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => onTogglePin(item.id, !item.pinned)}
                      aria-label={t.studio.togglePinAria(item.pinned, item.title)}
                      className={`p-1.5 rounded-lg transition-colors ${
                        item.pinned
                          ? 'text-[var(--accent-link)] bg-[var(--accent-soft)]'
                          : 'text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'
                      }`}
                    >
                      <Pin className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteIdea(item.id)}
                      aria-label={t.studio.deleteIdeaAria(item.title)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-red-600"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>

                {item.sketchStrokes.length > 0 && (
                  <svg
                    viewBox="0 0 640 220"
                    aria-label={t.studio.sketchAria(item.title)}
                    className="w-full h-32 rounded-lg border border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-950"
                  >
                    {item.sketchStrokes.map((s, idx) => (
                      <polyline
                        key={idx}
                        fill="none"
                        stroke={s.color}
                        strokeWidth={s.width}
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        points={s.points.map((p) => `${p.x},${p.y}`).join(' ')}
                      />
                    ))}
                  </svg>
                )}

                {item.body && (
                  <p className="text-sm text-slate-600 dark:text-slate-300 whitespace-pre-wrap leading-relaxed break-words">
                    {item.body}
                  </p>
                )}
              </div>

              {item.swatches.length > 0 && (
                <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center gap-2">
                  {item.swatches.map((hex) => (
                    <button
                      key={hex}
                      type="button"
                      onClick={() => handleCopyHex(hex)}
                      aria-label={t.studio.copyColorAria(hex)}
                      className="inline-flex items-center gap-1.5 text-xs font-mono-num text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
                    >
                      <span
                        className="w-4 h-4 rounded border border-black/10 shrink-0"
                        style={{ backgroundColor: hex }}
                      />
                      <span>{copiedHex === hex ? t.studio.copied : hex}</span>
                      {copiedHex === hex && <Check className="w-3 h-3 text-emerald-600" aria-hidden="true" />}
                    </button>
                  ))}
                </div>
              )}
            </article>
          ))}
        </div>
      )}
    </div>
  );
};
