import {
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
} from 'recharts';

function shortenSkillLabel(name) {
  switch (name) {
    case 'Critical Thinking':
      return 'Critical';
    case 'Logical Reasoning':
      return 'Logic';
    case 'Problem Solving':
      return 'Problem Solving';
    case 'Decision Making':
      return 'Decisions';
    case 'Scientific Thinking':
      return 'Scientific';
    case 'Digital Literacy':
      return 'Digital';
    default:
      return name;
  }
}

function CustomTooltip({ active, payload }) {
  if (!active || !payload?.length) return null;
  const entry = payload[0]?.payload;
  if (!entry) return null;

  return (
    <div className="rounded-lg border border-dossier-borderHover bg-obsidian-surface px-3 py-2 shadow-dossier">
      <p className="text-xs font-semibold text-dossier-text">{entry.skill_name}</p>
      <p className="mt-1 font-mono text-xs text-amber-glow">{entry.score} / 100</p>
      <p className="mt-0.5 font-mono text-[10px] text-dossier-dim">
        {entry.evidence_count} {entry.evidence_count === 1 ? 'case sample' : 'case samples'}
      </p>
    </div>
  );
}

export default function SkillChart({ skills = [] }) {
  const chartData = skills.map((item) => ({
    ...item,
    shortLabel: shortenSkillLabel(item.skill_name),
  }));

  return (
    <div className="h-[320px] w-full sm:h-[360px]">
      <ResponsiveContainer width="100%" height="100%">
        <RadarChart cx="50%" cy="50%" outerRadius="74%" data={chartData}>
          <PolarGrid stroke="#1F2937" strokeDasharray="3 3" />
          <PolarAngleAxis
            dataKey="shortLabel"
            tick={{ fill: '#9CA3AF', fontSize: 11, fontFamily: 'JetBrains Mono, monospace' }}
          />
          <PolarRadiusAxis
            angle={90}
            domain={[0, 100]}
            tick={{ fill: '#6B7280', fontSize: 10, fontFamily: 'JetBrains Mono, monospace' }}
            axisLine={false}
          />
          <Tooltip content={<CustomTooltip />} />
          <Radar
            name="Practice Score"
            dataKey="score"
            stroke="#F59E0B"
            strokeWidth={2}
            fill="#D97706"
            fillOpacity={0.28}
            dot={{ r: 3, fill: '#F59E0B', stroke: '#0B0F17', strokeWidth: 1.5 }}
          />
        </RadarChart>
      </ResponsiveContainer>
    </div>
  );
}
