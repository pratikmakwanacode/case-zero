import { Award, Download, Share2 } from 'lucide-react';

function downloadCanvasPng(drawFn, filename) {
  const canvas = document.createElement('canvas');
  canvas.width = 1200;
  canvas.height = 630;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  drawFn(ctx, canvas.width, canvas.height);
  const url = canvas.toDataURL('image/png');
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

export default function ShareVerdictCard({
  caseTitle = 'Mystery Dossier',
  totalScore = 0,
  elapsedSeconds = null,
  hintsUsed = 0,
  calibrationLabel = 'Well-Calibrated',
  investigatorRank = 'Junior Analyst',
}) {
  const score = Math.round(Number(totalScore) || 0);
  const timeText =
    typeof elapsedSeconds === 'number' && elapsedSeconds > 0
      ? `${Math.floor(elapsedSeconds / 60)}m ${elapsedSeconds % 60}s`
      : 'Self-Paced';

  function handleExportSharePng() {
    downloadCanvasPng((ctx, w, h) => {
      ctx.fillStyle = '#0B0F17';
      ctx.fillRect(0, 0, w, h);

      // Subtle grid
      ctx.strokeStyle = 'rgba(245, 158, 11, 0.06)';
      ctx.lineWidth = 1;
      for (let x = 0; x < w; x += 40) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
        ctx.stroke();
      }

      // Frame
      ctx.strokeStyle = '#D97706';
      ctx.lineWidth = 4;
      ctx.strokeRect(28, 28, w - 56, h - 56);

      ctx.fillStyle = '#F59E0B';
      ctx.font = 'bold 20px monospace';
      ctx.fillText('CASE ZERO // CASE SOLVED DOSSIER', 72, 92);

      ctx.fillStyle = '#F3F4F6';
      ctx.font = 'bold 44px sans-serif';
      ctx.fillText(String(caseTitle).slice(0, 38), 72, 162);

      // Big Score Box
      ctx.fillStyle = '#111827';
      ctx.fillRect(72, 210, 280, 170);
      ctx.strokeStyle = '#F59E0B';
      ctx.lineWidth = 2;
      ctx.strokeRect(72, 210, 280, 170);
      ctx.fillStyle = '#9CA3AF';
      ctx.font = 'bold 16px monospace';
      ctx.fillText('4-DIMENSION SCORE', 98, 248);
      ctx.fillStyle = '#F59E0B';
      ctx.font = 'bold 68px monospace';
      ctx.fillText(`${score}/100`, 98, 336);

      // Metrics grid
      const stats = [
        { label: 'TIME TAKEN', value: timeText, x: 400, y: 248 },
        { label: 'HINTS USED', value: `${hintsUsed}/3`, x: 760, y: 248 },
        { label: 'CALIBRATION', value: calibrationLabel, x: 400, y: 344 },
        { label: 'RANK', value: investigatorRank, x: 760, y: 344 },
      ];
      stats.forEach((s) => {
        ctx.fillStyle = '#9CA3AF';
        ctx.font = 'bold 14px monospace';
        ctx.fillText(s.label, s.x, s.y);
        ctx.fillStyle = '#F3F4F6';
        ctx.font = 'bold 26px sans-serif';
        ctx.fillText(String(s.value).slice(0, 24), s.x, s.y + 34);
      });

      ctx.fillStyle = '#34D399';
      ctx.font = 'bold 18px monospace';
      ctx.fillText('THINK, DON\'T JUST ASK • VERIFIED REASONING PRACTICE', 72, 545);
    }, 'case-zero-verdict-card.png');
  }

  function handleExportCertificate() {
    downloadCanvasPng((ctx, w, h) => {
      ctx.fillStyle = '#0B0F17';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#F59E0B';
      ctx.lineWidth = 6;
      ctx.strokeRect(36, 36, w - 72, h - 72);

      ctx.fillStyle = '#F59E0B';
      ctx.font = 'bold 22px monospace';
      ctx.fillText('CERTIFICATE OF REASONING PRACTICE', 84, 110);

      ctx.fillStyle = '#F3F4F6';
      ctx.font = 'bold 42px sans-serif';
      ctx.fillText(String(caseTitle).slice(0, 42), 84, 185);

      ctx.fillStyle = '#D1D5DB';
      ctx.font = '24px sans-serif';
      ctx.fillText(
        `Awarded to ${investigatorRank} • Score: ${score}/100 • Calibration: ${calibrationLabel}`,
        84,
        265,
      );

      ctx.fillStyle = '#9CA3AF';
      ctx.font = '18px monospace';
      ctx.fillText(`Issued by CASE ZERO • ${new Date().toISOString().slice(0, 10)}`, 84, 525);
    }, 'case-zero-completion-certificate.png');
  }

  return (
    <div className="flex flex-wrap items-center gap-2.5 print:hidden">
      <button type="button" onClick={handleExportSharePng} className="btn-secondary text-xs">
        <Share2 className="h-3.5 w-3.5 text-amber-glow" />
        Share Verdict Card (PNG)
      </button>
      <button type="button" onClick={handleExportCertificate} className="btn-secondary text-xs">
        <Award className="h-3.5 w-3.5 text-emerald-400" />
        Download Certificate
        <Download className="h-3 w-3" />
      </button>
    </div>
  );
}
