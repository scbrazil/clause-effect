import type { Finding } from '../types';

export function SummaryCards({ findings, documentCount }: { findings: Finding[]; documentCount: number }) {
  const openFindings = findings.filter((finding) => finding.status === 'open');
  const highCount = openFindings.filter((finding) => finding.severity === 'high').length;
  const mediumCount = openFindings.filter((finding) => finding.severity === 'medium').length;

  return (
    <section className="summary-grid" aria-label="Deal summary">
      <article className="summary-card">
        <div className="summary-top"><span>Documents</span><span className="summary-icon icon-blue">▤</span></div>
        <div className="summary-value">{documentCount}<span className="summary-unit"> files</span></div>
        <div className="summary-foot"><span className="green-text">↑ 2</span> added this week</div>
      </article>
      <article className="summary-card">
        <div className="summary-top"><span>Review coverage</span><span className="summary-icon icon-purple">◉</span></div>
        <div className="summary-value">76<span className="summary-unit">%</span></div>
        <div className="progress"><span style={{ width: '76%' }} /></div>
        <div className="summary-foot">6 of 8 documents reviewed</div>
      </article>
      <article className="summary-card">
        <div className="summary-top"><span>Open findings</span><span className="summary-icon icon-amber">⚑</span></div>
        <div className="summary-value">{openFindings.length}</div>
        <div className="summary-foot"><span className="severity-dot red" /> {highCount} high <span className="foot-divider">·</span><span className="severity-dot amber" /> {mediumCount} medium</div>
      </article>
      <article className="summary-card">
        <div className="summary-top"><span>Playbook matches</span><span className="summary-icon icon-green">✓</span></div>
        <div className="summary-value">9<span className="summary-unit"> / 12</span></div>
        <div className="summary-foot">3 provisions need a decision</div>
      </article>
    </section>
  );
}
