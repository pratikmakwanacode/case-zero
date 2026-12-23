import { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { TrendingUp } from 'lucide-react';

const CATEGORY_FILTERS = ['All', 'Logical Mystery', 'Scientific Mystery', 'Digital Literacy'];

function TimelineTooltip({ active, payload }) {
  if (!active || !payload?.length) return null;
  const point = payload[0]?.payload;
  if (!point) return null;

  return (
    <div className="rounded-lg border border-dossier-borderHover bg-obsidian-surface px-3.5 py-2.5 text-xs shadow-dossier">
      <p className="font-semibold text-dossier-text">{point.title}</p>
      <p className="font-mono text-[10px] text-dossier-dim">{point.dateLabel}</p>
      <div className="mt-2 space-y-1 font-mono text-[11px]">
        <p className="text-amber-glow">Total Score: {point.total_score}%</p>
        <p className="text-emerald-400">Evidence Usage: {point.evidence_score}%</p>
        <p className="text-sky-400">Logical Reasoning: {point.reasoning_score}%</p>
      </div>
    </div>
  );
}

export default function SkillTimelineChart({ history = [] }) {
  const [selectedCategory, setSelectedCategory] = useState('All');

  const chartData = useMemo(() => {
    const filtered = history
      .filter((item) => item.total_score !== null)
      .filter((item) => selectedCategory === 'All' || item.category === selectedCategory)
      .slice()
      .sort((a, b) => new Date(a.completed_at) - new Date(b.completed_at));

    return filtered.map((item, idx) => ({
      indexLabel: `#${idx + 1}`,
      title: item.title,
      dateLabel: new Date(item.completed_at).toLocaleDateString(undefined, {
        month: 'short',
        day: 'numeric',
      }),
      total_score: item.total_score ?? 0,
      evidence_score: item.evidence_score ?? item.total_score ?? 0,
      reasoning_score: item.reasoning_score ?? item.total_score ?? 0,
    }));
  }, [history, selectedCategory]);

  return (
    <section className="dossier-card p-6">
      <div className="mb-5 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div className="flex items-center gap-2">
          <TrendingUp className="h-4 w-4 text-amber-glow" />
          <h2 className="font-mono text-xs font-semibold uppercase tracking-[0.18em] text-dossier-muted">
            Cross-Case Progress Timeline
          </h2>
        </div>

        {/* Category Filter Pills */}
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter timeline by category">
          {CATEGORY_FILTERS.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`rounded-full border px-2.5 py-1 font-mono text-[10px] font-medium transition-colors ${
                selectedCategory === cat
                  ? 'border-amber-dossier/60 bg-amber-dossier/20 text-amber-glow'
                  : 'border-dossier-border bg-obsidian text-dossier-muted hover:text-dossier-text'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {chartData.length < 2 ? (
        <div className="rounded-xl border border-dashed border-dossier-border bg-obsidian/70 p-6 text-center">
          <p className="text-sm font-medium text-dossier-text">
            {chartData.length === 0
              ? 'No completed cases in this category yet'
              : `1 completed case recorded (${chartData[0].title}: ${chartData[0].total_score}%)`}
          </p>
          <p className="mt-1.5 text-xs text-dossier-muted">
            {chartData.length === 0
              ? 'Complete a mystery dossier to start plotting your cross-case trajectory.'
              : 'Complete one more case in this view to unlock your multi-case progression curve.'}
          </p>
        </div>
      ) : (
        <div className="h-[260px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={chartData} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
              <defs>
                <linearGradient id="czTotalGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#F59E0B" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#F59E0B" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid stroke="#1F2937" strokeDasharray="3 3" vertical={false} />
              <XAxis
                dataKey="dateLabel"
                tick={{ fill: '#9CA3AF', fontSize: 10, fontFamily: 'JetBrains Mono' }}
              />
              <YAxis
                domain={[0, 100]}
                tick={{ fill: '#6B7280', fontSize: 10, fontFamily: 'JetBrains Mono' }}
              />
              <Tooltip content={<TimelineTooltip />} />
              <Area
                type="monotone"
                dataKey="total_score"
                name="Total Score"
                stroke="#F59E0B"
                strokeWidth={2}
                fill="url(#czTotalGrad)"
              />
              <Area
                type="monotone"
                dataKey="evidence_score"
                name="Evidence Usage"
                stroke="#10B981"
                strokeWidth={2}
                fillOpacity={0}
              />
              <Area
                type="monotone"
                dataKey="reasoning_score"
                name="Logical Reasoning"
                stroke="#38BDF8"
                strokeWidth={1.75}
                fillOpacity={0}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      )}
    </section>
  );
}
