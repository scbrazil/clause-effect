import type { Finding, FindingFilter, FindingStatus, Severity } from '../types';
import { FindingCard } from './FindingCard';
import { FindingDetail } from './FindingDetail';

interface ReviewFindingsProps {
  findings: Finding[];
  activeTab: FindingFilter;
  activeSeverity: Severity | 'all';
  query: string;
  selectedId: string;
  onTabChange: (filter: FindingFilter) => void;
  onSeverityChange: (severity: Severity | 'all') => void;
  onQueryChange: (query: string) => void;
  onSelect: (id: string) => void;
  onDecision: (id: string, status: FindingStatus) => void;
  onCopyCitation: (finding: Finding) => void;
  onMore: () => void;
  onSort: () => void;
  onExport: () => void;
}

const tabs: { label: string; filter: FindingFilter }[] = [
  { label: 'All findings', filter: 'all' },
  { label: 'Needs review', filter: 'open' },
  { label: 'Accepted', filter: 'accepted' },
  { label: 'Dismissed', filter: 'dismissed' },
];

const severities: { label: string; value: Severity | 'all' }[] = [
  { label: 'All severity', value: 'all' },
  { label: 'High', value: 'high' },
  { label: 'Medium', value: 'medium' },
  { label: 'Low', value: 'low' },
];

export function ReviewFindings(props: ReviewFindingsProps) {
  const counts = {
    all: props.findings.length,
    open: props.findings.filter((finding) => finding.status === 'open').length,
    accepted: props.findings.filter((finding) => finding.status === 'accepted').length,
    dismissed: props.findings.filter((finding) => finding.status === 'dismissed').length,
  };
  const rows = props.findings.filter((finding) => {
    const matchesTab = props.activeTab === 'all' || finding.status === props.activeTab;
    const matchesSeverity = props.activeSeverity === 'all' || finding.severity === props.activeSeverity;
    const searchableText = `${finding.title} ${finding.category} ${finding.section} ${finding.doc} ${finding.issue}`.toLowerCase();
    return matchesTab && matchesSeverity && searchableText.includes(props.query.toLowerCase());
  });
  const selectedFinding = rows.find((finding) => finding.id === props.selectedId) ?? rows[0];

  return (
    <section className="review-section">
      <div className="section-heading">
        <div>
          <div className="section-title-line"><h2>Review findings</h2><span className="new-tag">SAMPLE REVIEW</span></div>
          <p>Illustrative findings with source references and example playbook positions.</p>
        </div>
        <button className="button button-light compact" onClick={props.onExport} type="button">↓ <span>Export findings</span></button>
      </div>

      <div className="review-toolbar">
        <div className="tabs" role="tablist" aria-label="Filter findings by status">
          {tabs.map((tab) => (
            <button
              className={`tab${props.activeTab === tab.filter ? ' active' : ''}`}
              key={tab.filter}
              onClick={() => props.onTabChange(tab.filter)}
              role="tab"
              aria-selected={props.activeTab === tab.filter}
              type="button"
            >
              {tab.label} <span className="tab-count">{counts[tab.filter]}</span>
            </button>
          ))}
        </div>
        <label className="search-box"><span>⌕</span><input value={props.query} onChange={(event) => props.onQueryChange(event.target.value)} type="search" placeholder="Search findings" aria-label="Search findings" /><kbd>⌘ K</kbd></label>
      </div>

      <div className="filter-row">
        <span className="filter-label">FILTER BY</span>
        {severities.map((severity) => (
          <button className={`filter-chip${props.activeSeverity === severity.value ? ' active' : ''}`} key={severity.value} onClick={() => props.onSeverityChange(severity.value)} type="button">
            {severity.label} <span>⌄</span>
          </button>
        ))}
        <span className="filter-spacer" />
        <span className="sort-label">Sort: <button onClick={props.onSort} type="button">Severity <span>⌄</span></button></span>
      </div>

      <div className="findings-layout">
        <div className="finding-list" aria-live="polite">
          {rows.length
            ? rows.map((finding) => <FindingCard key={finding.id} finding={finding} selected={finding.id === selectedFinding?.id} onSelect={props.onSelect} />)
            : <div className="empty-state">No findings match this view.</div>}
        </div>
        {selectedFinding
          ? <FindingDetail
              finding={selectedFinding}
              onDecision={(status) => props.onDecision(selectedFinding.id, status)}
              onCopyCitation={() => props.onCopyCitation(selectedFinding)}
              onMore={props.onMore}
            />
          : <aside className="detail-panel" aria-live="polite"><div className="empty-state">Choose another filter to view findings.</div></aside>}
      </div>
    </section>
  );
}
