import { useRef, useState } from 'react';
import { Upload, X, ImagePlus, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { resolveImageSrc } from '@/lib/bookBuilderUtils';

/**
 * "Photos" tray — the Shutterfly-style reusable bin of the user's OWN
 * uploaded photos (as opposed to AI-illustrated pages). Click a thumbnail
 * to place it on the currently active page; if that page already has an
 * image, a confirm step runs first so nothing is silently overwritten.
 * See design_guidelines.md -> photos_tray_spec_new.
 */
export function PhotosTray({ theme, photos, uploading, onUploadFiles, onApply, onRemove, activeHasImage }) {
  const fileInputRef = useRef(null);
  const [pendingPhoto, setPendingPhoto] = useState(null);

  const openPicker = () => fileInputRef.current?.click();

  const handleFiles = (fileList) => {
    if (!fileList || !fileList.length) return;
    onUploadFiles(fileList);
  };

  const handleThumbClick = (photo) => {
    if (activeHasImage) { setPendingPhoto(photo); return; }
    onApply(photo);
  };

  const confirmReplace = () => {
    if (pendingPhoto) onApply(pendingPhoto);
    setPendingPhoto(null);
  };

  const mutedBg = theme.mode === 'dark' ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.02)';

  return (
    <div className="flex flex-col h-full" data-testid="photos-tray">
      <div className="flex items-start justify-between gap-2 px-1 pb-3">
        <div className="min-w-0">
          <p className="text-sm font-semibold" style={{ color: theme.text }}>Photos</p>
          <p className="text-[11px] leading-snug" style={{ color: theme.muted }}>Your own photos — click to place on this page</p>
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
                onClick={() => handleThumbClick(p)}
                className="w-full h-full block focus-visible:outline-none focus-visible:ring-2"
                style={{ '--tw-ring-color': theme.accent }}
                title="Click to place on this page"
                data-testid="photos-tray-thumbnail"
              >
                <img src={resolveImageSrc(p)} alt="" className="w-full h-full object-cover" />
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
          Tip: click a photo to place it on the current page.
        </p>
      )}

      <AlertDialog open={!!pendingPhoto} onOpenChange={(v) => !v && setPendingPhoto(null)}>
        <AlertDialogContent data-testid="photos-tray-replace-confirm-dialog">
          <AlertDialogHeader>
            <AlertDialogTitle>Replace current image?</AlertDialogTitle>
            <AlertDialogDescription>
              This page already has an image — placing this photo will replace it.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={confirmReplace} data-testid="photos-tray-replace-confirm-button">
              Replace
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

export default PhotosTray;
