import { useRef } from 'react';
import { Upload, X, ImagePlus, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { resolveImageSrc } from '@/lib/bookBuilderUtils';

/**
 * "Photos" tray — the Shutterfly-style reusable bin of the user's OWN
 * uploaded photos (as opposed to AI-illustrated pages). Click OR drag a
 * thumbnail to place it on the currently active page. Replace-confirm
 * (when the active page already has an image) is decided by the PARENT
 * (BookBuilderPage) so the exact same confirm flow covers both click-to-
 * apply here AND drag-onto-canvas in BookSpreadCanvas/PageCanvas.
 * See design_guidelines.md -> photos_tray_spec_new.
 */
export function PhotosTray({ theme, photos, uploading, onUploadFiles, onApply, onRemove }) {
  const fileInputRef = useRef(null);

  const openPicker = () => fileInputRef.current?.click();

  const handleFiles = (fileList) => {
    if (!fileList || !fileList.length) return;
    onUploadFiles(fileList);
  };

  const handleDragStart = (e, photo) => {
    e.dataTransfer.setData('application/x-bm-book-photo', JSON.stringify(photo));
    e.dataTransfer.effectAllowed = 'copy';
  };

  const mutedBg = theme.mode === 'dark' ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.02)';

  return (
    <div className="flex flex-col h-full" data-testid="photos-tray">
      <div className="flex items-start justify-between gap-2 px-1 pb-3">
        <div className="min-w-0">
          <p className="text-sm font-semibold" style={{ color: theme.text }}>Photos</p>
          <p className="text-[11px] leading-snug" style={{ color: theme.muted }}>Your own photos — click or drag onto the page</p>
        </div>
        <Button
          size="sm" variant="outline" className="h-8 gap-1.5 text-xs shrink-0"
          onClick={openPicker}
          disabled={uploading}
          data-testid="photos-tray-upload-button"
        >
          {uploading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Upload className="h-3.5 w-3.5" />}
          Upload
        </Button>
        <input
          ref={fileInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          multiple
          hidden
          aria-label="Upload photos"
          onChange={(e) => { handleFiles(e.target.files); e.target.value = ''; }}
          data-testid="photos-tray-file-input"
        />
      </div>

      {uploading && (
        <div className="px-1 pb-3" data-testid="photos-tray-upload-progress" aria-live="polite">
          <Progress value={70} className="h-1.5" />
          <p className="text-[10px] mt-1" style={{ color: theme.muted }}>Uploading…</p>
        </div>
      )}

      {photos.length === 0 && !uploading ? (
        <div
          className="flex-1 flex flex-col items-center justify-center text-center gap-2.5 rounded-xl border-2 border-dashed p-6 m-1"
          style={{ borderColor: theme.border, background: mutedBg }}
          data-testid="photos-tray-dropzone"
          aria-label="Upload photos"
        >
          <ImagePlus className="h-6 w-6" style={{ color: theme.muted }} />
          <p className="text-xs leading-relaxed" style={{ color: theme.muted }}>
            Add your own photos to use in this book.<br />JPG, PNG, or WEBP.
          </p>
          <Button
            size="sm" onClick={openPicker}
            style={{ background: theme.accent, color: '#fff' }}
            data-testid="photos-tray-upload-button-empty"
          >
            Upload photos
          </Button>
        </div>
      ) : (
        <div className="flex-1 overflow-y-auto grid grid-cols-3 gap-2 content-start p-1">
          {photos.map((p) => (
            <div
              key={p.id}
              className="relative group aspect-square rounded-lg overflow-hidden border"
              style={{ borderColor: theme.border }}
            >
              <button
                type="button"
                draggable
                onDragStart={(e) => handleDragStart(e, p)}
                onClick={() => onApply(p)}
                className="w-full h-full block cursor-grab active:cursor-grabbing focus-visible:outline-none focus-visible:ring-2"
                style={{ '--tw-ring-color': theme.accent }}
                title="Click or drag onto the page"
                data-testid="photos-tray-thumbnail"
              >
                <img loading="lazy" decoding="async" src={resolveImageSrc(p)} alt="" className="w-full h-full object-cover pointer-events-none" draggable={false} />
              </button>
              <button
                type="button"
                onClick={() => onRemove(p.id)}
                className="absolute top-1 right-1 h-5 w-5 rounded-full bg-black/55 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 focus-visible:opacity-100 transition-opacity duration-150"
                aria-label="Remove this photo from the tray"
                data-testid="photos-tray-remove-photo-button"
              >
                <X className="h-3 w-3" />
              </button>
            </div>
          ))}
        </div>
      )}

      {photos.length > 0 && (
        <p className="text-[10px] px-1 pt-2" style={{ color: theme.muted }}>
          Tip: click a photo, or drag it straight onto the page.
        </p>
      )}
    </div>
  );
}

export default PhotosTray;
