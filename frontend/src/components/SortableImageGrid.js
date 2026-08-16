/**
 * SortableImageGrid — a drag-to-reorder grid of image thumbnails for
 * composer attachments. Powered by @dnd-kit.
 *
 * Props:
 *   images:   Array<File>  — the attached image files, in send order
 *   max:      number       — cap (default 20)
 *   onChange: (next: File[]) => void — called after reorder / remove
 *
 * Behavior:
 *   - 4-col responsive grid (2 on tiny screens, up to 5 on wide)
 *   - Long-press or click-drag to reorder; keyboard: Tab to focus, Space
 *     to pick up, arrows to move, Space to drop (built-in dnd-kit a11y)
 *   - Hover shows an "X" remove chip
 *   - A trailing "counter" tile shows `{n}/{max}` so users know the limit
 *   - Uses a per-file stable key derived from name+size+lastModified so
 *     the same File object doesn't cause double-mount issues
 */
import { useMemo, useEffect, useRef } from 'react';
import { X, GripVertical } from 'lucide-react';
import {
  DndContext, closestCenter, PointerSensor, KeyboardSensor,
  useSensor, useSensors,
} from '@dnd-kit/core';
import {
  SortableContext, arrayMove, rectSortingStrategy,
  sortableKeyboardCoordinates, useSortable,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';

function keyFor(f, i) {
  if (!f) return `slot-${i}`;
  return `${f.name}-${f.size}-${f.lastModified || 0}-${i}`;
}

function SortableTile({ id, file, onRemove }) {
  const {
    attributes, listeners, setNodeRef, transform, transition, isDragging,
  } = useSortable({ id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    zIndex: isDragging ? 40 : undefined,
  };

  // Manage object URL lifecycle so we don't leak memory on re-renders.
  const urlRef = useRef(null);
  useEffect(() => {
    if (file && !urlRef.current) {
      urlRef.current = URL.createObjectURL(file);
    }
    return () => {
      if (urlRef.current) {
        URL.revokeObjectURL(urlRef.current);
        urlRef.current = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [file]);

  return (
    <div
      ref={setNodeRef}
      style={{
        ...style,
        borderColor: 'color-mix(in oklab, var(--studio-accent, hsl(45 92% 60%)) 50%, rgba(255,255,255,0.15))',
      }}
      className={
        'relative group rounded-xl overflow-hidden border-2 bg-black/40 ' +
        'aspect-square shadow-sm transition-shadow ' +
        (isDragging
          ? 'shadow-lg ring-2 ring-[var(--studio-accent,hsl(45_92%_60%))] cursor-grabbing'
          : 'cursor-grab hover:shadow-md')
      }
      data-testid={`composer-image-tile-${id}`}
    >
      {urlRef.current ? (
        <img
          src={urlRef.current}
          alt={file?.name || ''}
          className="w-full h-full object-cover pointer-events-none select-none"
          draggable={false}
        />
      ) : (
        <div className="w-full h-full bg-secondary" />
      )}
      {/* Drag handle overlay — covers whole tile so users can grab anywhere. */}
      <button
        type="button"
        {...attributes}
        {...listeners}
        className="absolute inset-0 w-full h-full flex items-start justify-start p-1 opacity-0 group-hover:opacity-100 focus:opacity-100 focus:outline-none transition-opacity"
        aria-label={`Reorder ${file?.name || 'image'}`}
        data-testid={`composer-image-drag-${id}`}
      >
        <span className="inline-flex items-center justify-center h-5 w-5 rounded bg-black/60 text-white">
          <GripVertical className="h-3 w-3" />
        </span>
      </button>
      <button
        type="button"
        onClick={(e) => { e.stopPropagation(); onRemove(); }}
        className="absolute top-1 right-1 h-5 w-5 rounded-full bg-black/70 text-white inline-flex items-center justify-center opacity-0 group-hover:opacity-100 focus:opacity-100 transition-opacity"
        aria-label={`Remove ${file?.name || 'image'}`}
        data-testid={`composer-image-remove-${id}`}
      >
        <X className="h-3 w-3" />
      </button>
      {/* File name tag on hover */}
      <div className="absolute bottom-0 inset-x-0 px-1 py-0.5 text-[10px] leading-tight text-white/90 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity truncate">
        {file?.name || ''}
      </div>
    </div>
  );
}

export default function SortableImageGrid({ images = [], max = 20, onChange, testId }) {
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const items = useMemo(
    () => images.map((f, i) => ({ id: keyFor(f, i), file: f, i })),
    [images],
  );

  if (!images || images.length === 0) return null;

  const handleDragEnd = (event) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const oldIndex = items.findIndex((it) => it.id === active.id);
    const newIndex = items.findIndex((it) => it.id === over.id);
    if (oldIndex < 0 || newIndex < 0) return;
    onChange(arrayMove(images, oldIndex, newIndex));
  };

  return (
    <div className="mb-2" data-testid={testId || 'composer-image-grid'}>
      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
        <SortableContext items={items.map((it) => it.id)} strategy={rectSortingStrategy}>
          <div
            className="grid gap-2"
            style={{
              gridTemplateColumns: 'repeat(auto-fill, minmax(84px, 1fr))',
            }}
          >
            {items.map((it) => (
              <SortableTile
                key={it.id}
                id={it.id}
                file={it.file}
                onRemove={() => onChange(images.filter((_, idx) => idx !== it.i))}
              />
            ))}
            <div
              className="aspect-square rounded-xl border-2 border-dashed flex items-center justify-center text-[11px] text-muted-foreground select-none"
              style={{
                borderColor: 'color-mix(in oklab, var(--studio-accent, hsl(45 92% 60%)) 40%, transparent)',
              }}
              data-testid="composer-image-grid-counter"
            >
              {images.length}/{max}
            </div>
          </div>
        </SortableContext>
      </DndContext>
    </div>
  );
}
