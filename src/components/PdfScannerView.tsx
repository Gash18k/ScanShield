import { useRef, useState } from 'react';
import {
  ArrowRight,
  FileText,
  FileUp,
  Loader2,
  Trash2,
} from 'lucide-react';
import type { NavSection, ScanReport } from '../types/scam';
import {
  buildSampleScamPdfString,
  formatFileSize,
  validateUploadFile,
} from '../utils/mediaValidation';
import { RiskReportCard } from './RiskReportCard';

export interface PdfScanPayload {
  fileName: string;
  fileSize: number;
  base64Data: string;
  note: string;
}

interface PdfScannerViewProps {
  onAnalyzePdf: (payload: PdfScanPayload) => Promise<ScanReport>;
  onNavigate: (section: NavSection) => void;
}

interface SelectedPdf {
  fileName: string;
  fileSize: number;
  base64Data: string;
}

export function PdfScannerView({
  onAnalyzePdf,
  onNavigate,
}: PdfScannerViewProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [selectedPdf, setSelectedPdf] = useState<SelectedPdf | null>(null);
  const [note, setNote] = useState('');
  const [isDragging, setIsDragging] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [report, setReport] = useState<ScanReport | null>(null);

  const readPdfFile = (file: File) => {
    setError(null);
    const validation = validateUploadFile(
      { name: file.name, type: file.type, size: file.size },
      'pdf',
    );
    if (!validation.valid) {
      setError(validation.error || 'Please choose a valid PDF file.');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== 'string') {
        setError('Could not read this PDF file. Please try another file.');
        return;
      }
      setSelectedPdf({
        fileName: file.name,
        fileSize: file.size,
        base64Data: reader.result,
      });
    };
    reader.onerror = () => {
      setError('Could not read this PDF file. Please try again.');
    };
    reader.readAsDataURL(file);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      readPdfFile(file);
    }
    e.target.value = '';
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      readPdfFile(file);
    }
  };

  const handleLoadSamplePdf = () => {
    const pdfContent = buildSampleScamPdfString();
    const sampleFile = new File([pdfContent], 'urgent-bank-kyc-notice.pdf', {
      type: 'application/pdf',
    });
    readPdfFile(sampleFile);
    setNote('Received on WhatsApp claiming my bank account will be frozen.');
  };

  const handleClear = () => {
    setSelectedPdf(null);
    setNote('');
    setError(null);
    if (inputRef.current) {
      inputRef.current.value = '';
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!selectedPdf) {
      setError('Please upload a PDF document first.');
      return;
    }

    setIsLoading(true);
    try {
      const result = await onAnalyzePdf({
        fileName: selectedPdf.fileName,
        fileSize: selectedPdf.fileSize,
        base64Data: selectedPdf.base64Data,
        note: note.trim(),
      });
      setReport(result);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to analyze this PDF document right now.',
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="space-y-8">
      <div className="space-y-2">
        <h1 className="font-display text-3xl font-bold text-white sm:text-4xl">
          AI PDF Scanner
        </h1>
        <p className="max-w-2xl text-base text-slate-300">
          Upload any suspicious PDF letter, fake court or police notice, bank KYC attachment, job offer letter, or invoice. ScamShield AI inspects the text, links, and pressure tactics in plain English.
        </p>
      </div>

      <section className="cyber-card section-pop rounded-2xl p-6 sm:p-8">
        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Upload Dropzone */}
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-4">
              <span className="text-sm font-semibold text-slate-200">
                PDF Document (up to 8 MB)
              </span>
              {selectedPdf && (
                <button
                  type="button"
                  onClick={handleClear}
                  className="inline-flex items-center gap-1 text-xs font-medium text-slate-400 hover:text-white"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Remove PDF</span>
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
                id="pdf-upload-input"
                type="file"
                accept="application/pdf,.pdf"
                onChange={handleFileChange}
                className="sr-only"
              />

              {selectedPdf ? (
                <div className="flex flex-col items-center gap-3 sm:flex-row sm:justify-between sm:text-left">
                  <div className="flex items-center gap-3.5">
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-[#14B8A6]/15 text-[#2DD4BF]">
                      <FileText className="h-6 w-6" aria-hidden="true" />
                    </span>
                    <div className="min-w-0">
                      <p className="truncate font-medium text-white">
                        {selectedPdf.fileName}
                      </p>
                      <p className="font-mono text-xs text-slate-400 tabular-nums">
                        PDF · {formatFileSize(selectedPdf.fileSize)}
                      </p>
                    </div>
                  </div>
                  <label
                    htmlFor="pdf-upload-input"
                    className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-[#173533] bg-[#081919] px-4 py-2 text-xs font-semibold text-slate-200 transition-colors hover:border-[#2DD4BF] hover:text-[#2DD4BF] whitespace-nowrap"
                  >
                    Choose Another File
                  </label>
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl border border-[#173533] bg-[#081A1A] text-[#2DD4BF]">
                    <FileUp className="h-6 w-6" aria-hidden="true" />
                  </div>
                  <div className="space-y-1">
                    <p className="text-base font-semibold text-white">
                      Drop a PDF document here, or browse from your device
                    </p>
                    <p className="text-sm text-slate-400">
                      Only metadata and your verdict are saved to your account — the raw PDF file is not stored.
                    </p>
                  </div>
                  <div>
                    <label
                      htmlFor="pdf-upload-input"
                      className="inline-flex min-h-[42px] cursor-pointer items-center justify-center gap-2 rounded-lg border border-[#173533] bg-[#081919] px-5 py-2 text-sm font-semibold text-white transition-colors hover:border-[#2DD4BF] hover:text-[#2DD4BF]"
                    >
                      Select PDF File
                    </label>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Optional Note */}
          <div className="space-y-2">
            <label
              htmlFor="pdf-context-note"
              className="block text-sm font-semibold text-slate-200"
            >
              Where did you receive this PDF? (optional)
            </label>
            <input
              id="pdf-context-note"
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              maxLength={400}
              placeholder="Example: Emailed from an unknown recruiter asking for a security deposit"
              className="min-h-[46px] w-full rounded-xl border border-[#173533] bg-[#041111] px-4 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-[#14B8A6] focus:outline-none sm:text-base"
            />
          </div>

          {/* Sample PDF Preset */}
          <div className="space-y-2 border-t border-[#122D2B] pt-4">
            <div className="text-xs font-medium text-slate-400">
              Or try a realistic example PDF:
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleLoadSamplePdf}
                className="rounded-lg border border-[#173533] bg-[#041111] px-3 py-1.5 text-xs font-medium text-slate-200 transition-colors hover:border-[#2DD4BF] hover:text-[#2DD4BF] whitespace-nowrap shrink-0"
              >
                Load Sample Bank KYC Scam PDF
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
            disabled={isLoading || !selectedPdf}
            className="inline-flex min-h-[48px] items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-[#14B8A6] px-6 py-3 text-base font-bold text-[#041111] transition-colors hover:bg-[#2DD4BF] disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          >
            {isLoading ? (
              <>
                <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
                <span>Scanning PDF...</span>
              </>
            ) : (
              <>
                <span>Scan PDF Document</span>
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
            <span>Reading PDF pages, checking links and impersonation cues...</span>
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
