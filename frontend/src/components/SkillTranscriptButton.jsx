import { useState } from 'react';
import { ChevronDown, Download, FileJson, Printer } from 'lucide-react';

export default function SkillTranscriptButton({ analytics, displayName = 'Investigator' }) {
  const [open, setOpen] = useState(false);

  function handleDownloadJson() {
    const payload = {
      platform: 'CASE ZERO',
      exported_at: new Date().toISOString(),
      investigator: displayName,
      rank: analytics?.investigator_rank ?? 'Junior Analyst',
      cases_completed: analytics?.cases_completed ?? 0,
      average_score: analytics?.average_score ?? 0,
      practice_disclaimer:
        'Skill scores are platform practice indicators derived from completed CASE ZERO mysteries, not validated psychological assessments.',
      skills: (analytics?.skills ?? []).map((s) => ({
        skill_name: s.skill_name,
        score: s.score,
        evidence_count: s.evidence_count,
        updated_at: s.updated_at ?? null,
      })),
      completed_cases: (analytics?.history ?? []).map((h) => ({
        case_title: h.case_title,
        category: h.category,
        total_score: h.total_score,
        completed_at: h.completed_at,
      })),
    };

    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'case-zero-skill-transcript.json';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setOpen(false);
  }

  function handlePrintPdf() {
    setOpen(false);
    setTimeout(() => window.print(), 50);
  }

  return (
    <>
      <div className="relative print:hidden">
        <button
          type="button"
          onClick={() => setOpen((prev) => !prev)}
          aria-haspopup="menu"
          aria-expanded={open}
          className="btn-secondary text-xs"
        >
          <Download className="h-3.5 w-3.5 text-amber-glow" />
          Export Transcript
          <ChevronDown className="h-3 w-3" />
        </button>

        {open && (
          <div
            role="menu"
            className="absolute right-0 top-full z-20 mt-1.5 w-56 rounded-lg border border-dossier-border bg-obsidian-surface p-1 shadow-dossier"
          >
            <button
              type="button"
              role="menuitem"
              onClick={handlePrintPdf}
              className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-left font-mono text-[11px] text-dossier-text transition-colors hover:bg-obsidian"
            >
              <Printer className="h-3.5 w-3.5 text-amber-glow" />
              <span>Print / Save as PDF</span>
            </button>
            <button
              type="button"
              role="menuitem"
              onClick={handleDownloadJson}
              className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-left font-mono text-[11px] text-dossier-text transition-colors hover:bg-obsidian"
            >
              <FileJson className="h-3.5 w-3.5 text-amber-glow" />
              <span>Download JSON Transcript</span>
            </button>
          </div>
        )}
      </div>

      {/* Crisp Print-Only White-Paper Skill Transcript */}
      <div className="hidden print:block print:bg-white print:p-6 print:text-slate-900">
        <div className="border-b border-slate-300 pb-4">
          <p className="font-mono text-xs uppercase tracking-widest text-slate-500">
            CASE ZERO // Skill Practice Transcript
          </p>
          <h1 className="mt-1 text-2xl font-bold text-slate-900">{displayName}</h1>
          <p className="mt-1 text-sm text-slate-600">
            Rank: <strong>{analytics?.investigator_rank}</strong> • Completed Cases:{' '}
            <strong>{analytics?.cases_completed ?? 0}</strong> • Average Score:{' '}
            <strong>{analytics?.average_score ?? 0}/100</strong>
          </p>
        </div>

        <h2 className="mt-5 font-mono text-xs font-semibold uppercase tracking-wider text-slate-700">
          7 Practice Skill Indicators
        </h2>
        <table className="mt-2 w-full border-collapse text-left text-xs">
          <thead>
            <tr className="border-b border-slate-300 text-slate-600">
              <th className="py-1.5">Skill Dimension</th>
              <th className="py-1.5">Practice Indicator</th>
              <th className="py-1.5">Evidence Count</th>
            </tr>
          </thead>
          <tbody>
            {(analytics?.skills ?? []).map((skill) => (
              <tr key={skill.skill_name} className="border-b border-slate-200">
                <td className="py-1.5 font-medium">{skill.skill_name}</td>
                <td className="py-1.5 font-mono">{Math.round(Number(skill.score) || 0)}/100</td>
                <td className="py-1.5 font-mono">{skill.evidence_count ?? 0}</td>
              </tr>
            ))}
          </tbody>
        </table>

        {(analytics?.history ?? []).length > 0 && (
          <>
            <h2 className="mt-6 font-mono text-xs font-semibold uppercase tracking-wider text-slate-700">
              Completed Cases
            </h2>
            <table className="mt-2 w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-slate-300 text-slate-600">
                  <th className="py-1.5">Case Title</th>
                  <th className="py-1.5">Category</th>
                  <th className="py-1.5">Score</th>
                </tr>
              </thead>
              <tbody>
                {analytics.history.map((item) => (
                  <tr key={item.investigation_id} className="border-b border-slate-200">
                    <td className="py-1.5 font-medium">{item.case_title}</td>
                    <td className="py-1.5">{item.category}</td>
                    <td className="py-1.5 font-mono">{Math.round(Number(item.total_score) || 0)}/100</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </>
        )}

        <p className="mt-6 border-t border-slate-200 pt-3 text-[11px] text-slate-500">
          Note: Scores represent platform practice indicators based on CASE ZERO mystery rubrics,
          not validated psychological or clinical assessments.
        </p>
      </div>
    </>
  );
}
