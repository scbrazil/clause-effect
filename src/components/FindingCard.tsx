import type { Finding } from '../types';

interface FindingCardProps {
  finding: Finding;
  selected: boolean;
  onSelect: (id: string) => void;
}

export function FindingCard({ finding, selected, onSelect }: FindingCardProps) {
  const statusLabel = finding.status === 'open'
    ? 'Needs review'
    : finding.status === 'accepted' ? 'Accepted' : 'Dismissed';
  const matchLabel = finding.match === 'Aligned'
    ? '✓ Playbook aligned'
    : finding.match === 'Dismissed' ? 'Exception recorded' : `⚑ ${finding.match}`;

  return (
    <button
      className={`finding-card${selected ? ' selected' : ''}`}
      onClick={() => onSelect(finding.id)}
      type="button"
    >
      <div className="finding-top">
        <span className={`severity-pill severity-${finding.severity}`}>{finding.severity}</span>
        <span className="category">{finding.category}</span>
        <span className={`finding-state ${finding.status}`}>{statusLabel}</span>
      </div>
      <div className="finding-title">{finding.title}</div>
      <div className="finding-meta">
        <span>{finding.section}</span><span className="meta-dot">·</span><span>{finding.doc}</span>
        <span className="match-badge">{matchLabel}</span>
      </div>
    </button>
  );
}
