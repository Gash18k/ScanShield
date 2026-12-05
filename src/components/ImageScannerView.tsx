import { useRef, useState } from 'react';
import {
  ArrowRight,
  ImagePlus,
  Loader2,
  Trash2,
} from 'lucide-react';
import type { NavSection, ScanReport } from '../types/scam';
import {
  formatFileSize,
  validateUploadFile,
} from '../utils/mediaValidation';
import { RiskReportCard } from './RiskReportCard';

export interface ImageScanPayload {
  fileName: string;
  fileSize: number;
  mimeType: string;
  base64Data: string;
  note: string;
}

interface ImageScannerViewProps {
  onAnalyzeImage: (payload: ImageScanPayload) => Promise<ScanReport>;
  onNavigate: (section: NavSection) => void;
}

interface SelectedImage {
  fileName: string;
  fileSize: number;
  mimeType: string;
  dataUrl: string;
}

function createSampleScamScreenshotFile(): Promise<File> {
  return new Promise((resolve, reject) => {
    const canvas = document.createElement('canvas');
    canvas.width = 760;
    canvas.height = 440;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      reject(new Error('Canvas not supported'));
      return;
    }

    // Dark phone screenshot background
    ctx.fillStyle = '#0F172A';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Top chat header bar
    ctx.fillStyle = '#1E293B';
    ctx.fillRect(0, 0, canvas.width, 64);
    ctx.fillStyle = '#F8FAFC';
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText('WhatsApp Alert: +91 98XXX-XX219 (Bank Security Desk)', 28, 40);

    // Message bubble
    ctx.fillStyle = '#1F3A52';
    ctx.fillRect(28, 92, 704, 300);

    ctx.fillStyle = '#FBBF24';
    ctx.font = 'bold 22px sans-serif';
    ctx.fillText('FINAL NOTICE: ACCOUNT & UPI BLOCKED TODAY', 52, 134);

    ctx.fillStyle = '#E2E8F0';
    ctx.font = '18px sans-serif';
    ctx.fillText(
      'Dear Customer, your PAN & KYC verification expired.',
      52,
      176,
    );
    ctx.fillText(
      'Tap the link below or scan the QR to pay Rs.1 refundable fee',
      52,
      208,
    );
    ctx.fillText(
      'and enter your UPI PIN within 30 minutes to keep account active:',
      52,
      240,
    );

    ctx.fillStyle = '#93C5FD';
    ctx.font = 'bold 19px monospace';
    ctx.fillText('http://sbi-kyc-update-alert.xyz/verify-now', 52, 290);

    ctx.fillStyle = '#FCA5A5';
    ctx.font = 'bold 17px sans-serif';
    ctx.fillText(
      'Do not share this notice. Failure will permanently freeze funds.',
      52,
      344,
    );

    canvas.toBlob((blob) => {
      if (!blob) {
        reject(new Error('Could not generate sample screenshot'));
        return;
      }
      resolve(
        new File([blob], 'fake-kyc-whatsapp-screenshot.png', {
          type: 'image/png',
        }),
      );
    }, 'image/png');
  });
}

export function ImageScannerView({
  onAnalyzeImage,
  onNavigate,
}: ImageScannerViewProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [selectedImage, setSelectedImage] = useState<SelectedImage | null>(null);
  const [note, setNote] = useState('');
  const [isDragging, setIsDragging] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [report, setReport] = useState<ScanReport | null>(null);

  const readImageFile = (file: File) => {
    setError(null);
    const validation = validateUploadFile(
      { name: file.name, type: file.type, size: file.size },
      'image',
    );
    if (!validation.valid) {
      setError(validation.error || 'Please choose a valid PNG, JPG, WebP, or GIF image.');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== 'string') {
        setError('Could not read this image. Please try another file.');
        return;
      }
      setSelectedImage({
        fileName: file.name,
        fileSize: file.size,
        mimeType: validation.normalizedMime,
        dataUrl: reader.result,
      });
    };
    reader.onerror = () => {
      setError('Could not read this image file. Please try again.');
    };
    reader.readAsDataURL(file);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      readImageFile(file);
    }
    e.target.value = '';
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      readImageFile(file);
    }
  };

  const handleLoadSampleScreenshot = async () => {
    try {
      const sampleFile = await createSampleScamScreenshotFile();
      readImageFile(sampleFile);
      setNote('WhatsApp screenshot asking me to tap a link and enter my UPI PIN.');
    } catch {
      setError('Could not create sample screenshot in this browser.');
    }
  };

  const handleClear = () => {
    setSelectedImage(null);
    setNote('');
    setError(null);
    if (inputRef.current) {
      inputRef.current.value = '';
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!selectedImage) {
      setError('Please upload a screenshot or image first.');
      return;
    }

    setIsLoading(true);
    try {
      const result = await onAnalyzeImage({
        fileName: selectedImage.fileName,
        fileSize: selectedImage.fileSize,
        mimeType: selectedImage.mimeType,
        base64Data: selectedImage.dataUrl,
        note: note.trim(),
      });
      setReport(result);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to analyze this image right now.',
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="space-y-8">
      <div className="space-y-2">
        <h1 className="font-display text-3xl font-bold text-white sm:text-4xl">
          AI Image Scanner
        </h1>
        <p className="max-w-2xl text-base text-slate-300">
          Upload a screenshot of a WhatsApp chat, SMS, UPI QR payment request, fake payment receipt, or social media ad. ScamShield AI reads the image and spots scam traps before you tap or pay.
        </p>
      </div>

      <section className="cyber-card section-pop rounded-2xl p-6 sm:p-8">
        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Upload Dropzone */}
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-4">
              <span className="text-sm font-semibold text-slate-200">
                Screenshot or Image (PNG, JPG, WebP, GIF · up to 8 MB)
              </span>
              {selectedImage && (
                <button
                  type="button"
                  onClick={handleClear}
                  className="inline-flex items-center gap-1 text-xs font-medium text-slate-400 hover:text-white"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Remove Image</span>
                </button>
              )}
            </div>

            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleDrop}
              className={`rounded-xl border-2 border-dashed p-6 text-center transition-colors sm:p-8 ${
                isDragging
                  ? 'border-[#2DD4BF] bg-[#14B8A6]/10'
                  : 'border-[#1B3E3B] bg-[#041111] hover:border-[#2DD4BF]/50'
              }`}
            >
              <input
                ref={inputRef}
                id="image-upload-input"
                type="file"
                accept="image/png,image/jpeg,image/webp,image/gif"
                onChange={handleFileChange}
                className="sr-only"
              />

              {selectedImage ? (
                <div className="space-y-4">
                  <div className="flex justify-center">
                    <img
                      src={selectedImage.dataUrl}
                      alt={`Preview of ${selectedImage.fileName}`}
                      className="max-h-64 w-auto rounded-lg border border-[#173533] object-contain"
                    />
                  </div>
                  <div className="flex flex-col items-center justify-between gap-3 border-t border-[#122D2B] pt-4 sm:flex-row sm:text-left">
                    <div className="min-w-0">
                      <p className="truncate font-medium text-white">
                        {selectedImage.fileName}
                      </p>
                      <p className="font-mono text-xs text-slate-400 tabular-nums">
                        {selectedImage.mimeType.replace('image/', '').toUpperCase()} ·{' '}
                        {formatFileSize(selectedImage.fileSize)}
                      </p>
                    </div>
                    <label
                      htmlFor="image-upload-input"
                      className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-[#173533] bg-[#081919] px-4 py-2 text-xs font-semibold text-slate-200 transition-colors hover:border-[#2DD4BF] hover:text-[#2DD4BF] whitespace-nowrap"
                    >
                      Choose Another Image
                    </label>
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl border border-[#173533] bg-[#081A1A] text-[#2DD4BF]">
                    <ImagePlus className="h-6 w-6" aria-hidden="true" />
                  </div>
                  <div className="space-y-1">
                    <p className="text-base font-semibold text-white">
                      Drop a screenshot or photo here, or browse from your device
                    </p>
                    <p className="text-sm text-slate-400">
                      Only metadata and your verdict are saved to your account — the raw image file is not stored.
                    </p>
                  </div>
                  <div>
                    <label
                      htmlFor="image-upload-input"
                      className="inline-flex min-h-[42px] cursor-pointer items-center justify-center gap-2 rounded-lg border border-[#173533] bg-[#081919] px-5 py-2 text-sm font-semibold text-white transition-colors hover:border-[#2DD4BF] hover:text-[#2DD4BF]"
                    >
                      Select Image File
                    </label>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Optional Note */}
          <div className="space-y-2">
            <label
              htmlFor="image-context-note"
              className="block text-sm font-semibold text-slate-200"
            >
              What is happening in this screenshot? (optional)
            </label>
            <input
              id="image-context-note"
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              maxLength={400}
              placeholder="Example: Buyer on OLX sent this QR code saying I will receive money when I scan it"
              className="min-h-[46px] w-full rounded-xl border border-[#173533] bg-[#041111] px-4 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-[#14B8A6] focus:outline-none sm:text-base"
            />
          </div>

          {/* Sample Screenshot Preset */}
          <div className="space-y-2 border-t border-[#122D2B] pt-4">
            <div className="text-xs font-medium text-slate-400">
              Or test with a sample scam screenshot:
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleLoadSampleScreenshot}
                className="rounded-lg border border-[#173533] bg-[#041111] px-3 py-1.5 text-xs font-medium text-slate-200 transition-colors hover:border-[#2DD4BF] hover:text-[#2DD4BF] whitespace-nowrap shrink-0"
              >
                Load Sample WhatsApp KYC Screenshot
              </button>
            </div>
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-lg border border-red-400/40 bg-red-500/15 px-4 py-3 text-sm text-red-200"
            >
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={isLoading || !selectedImage}
            className="inline-flex min-h-[48px] items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-[#14B8A6] px-6 py-3 text-base font-bold text-[#041111] transition-colors hover:bg-[#2DD4BF] disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          >
            {isLoading ? (
              <>
                <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
                <span>Scanning Image...</span>
              </>
            ) : (
              <>
                <span>Scan Image / Screenshot</span>
                <ArrowRight className="h-5 w-5" aria-hidden="true" />
              </>
            )}
          </button>
        </form>
      </section>

      {isLoading && (
        <div
          aria-live="polite"
          className="cyber-card rounded-2xl p-6 sm:p-8"
        >
          <div className="flex items-center gap-3 text-base font-medium text-slate-200">
            <Loader2 className="h-5 w-5 animate-spin text-[#2DD4BF]" aria-hidden="true" />
            <span>Reading text, links, and visual cues in your image...</span>
          </div>
        </div>
      )}

      {!isLoading && report && (
        <RiskReportCard
          report={report}
          onOpenEmergency={() => onNavigate('emergency')}
        />
      )}
    </div>
  );
}
