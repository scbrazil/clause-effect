import type { Finding, FindingStatus } from '../types';

interface FindingDetailProps {
  finding: Finding;
  onDecision: (status: FindingStatus) => void;
  onCopyCitation: () => void;
  onMore: () => void;
}

function HighlightedQuote({ quote }: { quote: string }) {
  const parts = quote.split(/<mark>(.*?)<\/mark>/g);

  return (
    <>
      {parts.map((part, index) => index % 2 === 1
        ? <mark key={`${index}-${part}`}>{part}</mark>
        : part)}
    </>
  );
}

export function FindingDetail({ finding, onDecision, onCopyCitation, onMore }: FindingDetailProps) {
  const statusLabel = finding.status === 'open'
    ? 'AWAITING ATTORNEY REVIEW'
    : finding.status === 'accepted' ? 'ATTORNEY ACCEPTED' : 'DISMISSED WITH NOTE';
  const playbookStatus = finding.match === 'Aligned'
    ? 'ALIGNED'
    : finding.match === 'Outside playbook' ? 'NEEDS REVIEW'
      : finding.match === 'Review exception' ? 'CHECK EXCEPTION' : 'RECORDED';

  return (
    <aside className="detail-panel" aria-live="polite">
      <div className="detail-header">
        <span className="detail-label">{statusLabel}</span>
        <div className="detail-actions">
          <button className="icon-button" onClick={onCopyCitation} title="Copy citation" aria-label="Copy citation" type="button">▣</button>
          <button className="icon-button" onClick={onMore} title="More options" aria-label="More options" type="button">···</button>
        </div>
      </div>
      <h3 className="detail-title">{finding.title}</h3>
      <div className="detail-tags">
        <span className={`severity-pill severity-${finding.severity}`}>{finding.severity}</span>
        <span className="category">{finding.category}</span>
      </div>
      <div className="divider" />
      <div className="detail-subhead">Why it was flagged</div>
      <p className="detail-copy">{finding.issue}</p>
      <div className="source-box">
        <div className="source-top">
          <span className="source-name">{finding.doc} <span className="meta-dot">·</span> {finding.section}</span>
          <span className="source-page">{finding.page}</span>
        </div>
        <div className="quote">“<HighlightedQuote quote={finding.quote} />”</div>
      </div>
      <div className="detail-subhead" style={{ marginTop: 11 }}>Playbook comparison</div>
      <div className="playbook-box">
        <div className="playbook-head">
          <span className="playbook-check">{finding.match === 'Aligned' ? '✓' : '!'}</span>
          {finding.playbook}<span className="playbook-name">{playbookStatus}</span>
        </div>
        <div className="playbook-copy"><strong>Approved position:</strong> {finding.rule}</div>
      </div>
      <div className="recommendation"><strong>Suggested next step:</strong> {finding.recommendation}</div>
      <div className="detail-footer">
        {finding.status === 'open' ? (
          <>
            <button className="decision-button" onClick={() => onDecision('accepted')} type="button">✓ Accept finding</button>
            <button className="decision-button dismiss" onClick={() => onDecision('dismissed')} type="button">Dismiss</button>
          </>
        ) : (
          <>
            <span className="reviewed-state">✓ {finding.status === 'accepted' ? 'Reviewed by Sean Brazil' : 'Exception recorded by Sean Brazil'}</span>
            <button className="decision-button dismiss" onClick={() => onDecision('open')} style={{ marginLeft: 'auto' }} type="button">Reopen</button>
          </>
        )}
        <span className="decision-note">Prototype only · not saved</span>
      </div>
    </aside>
  );
}
