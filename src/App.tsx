import { useEffect, useRef, useState } from 'react';
import type { ChangeEvent } from 'react';
import { ReviewFindings } from './components/ReviewFindings';
import { Sidebar } from './components/Sidebar';
import { SummaryCards } from './components/SummaryCards';
import { initialFindings } from './data/findings';
import type { Finding, FindingFilter, FindingStatus, Severity } from './types';

function createUploadedFinding(fileName: string, text: string, isText: boolean): Finding {
  const excerpt = text.slice(0, 210).replace(/\s+/g, ' ');

  return {
    id: `upload-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    severity: 'low',
    category: 'NEW DOCUMENT',
    title: `${fileName} added to this deal`,
    section: 'Document uploaded',
    doc: fileName,
    page: isText ? 'Text import' : 'Pending extraction',
    match: 'Review needed',
    status: 'open',
    issue: isText
      ? `The file was added to the deal workspace. This prototype does not run document extraction or AI analysis yet. The uploaded text starts: “${excerpt}${text.length > 210 ? '…' : ''}”`
      : 'The file is listed in this local prototype. PDF and DOCX extraction is not connected yet, so its contents have not been reviewed.',
    quote: isText ? text.slice(0, 380) || 'No text content found.' : 'No extracted text is available in this prototype.',
    playbook: 'Document review',
    rule: 'Extract and verify document content before relying on any analysis.',
    recommendation: isText
      ? 'Connect document extraction and review workflow to analyze this file.'
      : 'Add PDF/DOCX text extraction before reviewing this document.',
  };
}

function App() {
  const [findings, setFindings] = useState(initialFindings);
  const [activeTab, setActiveTab] = useState<FindingFilter>('all');
  const [activeSeverity, setActiveSeverity] = useState<Severity | 'all'>('all');
  const [query, setQuery] = useState('');
  const [selectedId, setSelectedId] = useState('f1');
  const [uploadedCount, setUploadedCount] = useState(0);
  const [toastMessage, setToastMessage] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    function handleShortcut(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        document.querySelector<HTMLInputElement>('.search-box input')?.focus();
      }
    }

    document.addEventListener('keydown', handleShortcut);
    return () => document.removeEventListener('keydown', handleShortcut);
  }, []);

  useEffect(() => () => {
    if (toastTimer.current) clearTimeout(toastTimer.current);
  }, []);

  function showToast(message: string) {
    setToastMessage(message);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToastMessage(''), 2400);
  }

  function handleDecision(id: string, status: FindingStatus) {
    setFindings((current) => current.map((finding) => finding.id === id ? { ...finding, status } : finding));
    showToast(status === 'accepted'
      ? 'Finding accepted in this prototype; it was not saved.'
      : status === 'dismissed'
        ? 'Finding dismissed in this prototype; it was not saved.'
        : 'Finding reopened in this prototype; it was not saved.');
  }

  async function handleFilesSelected(event: ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget;
    const files = Array.from(input.files ?? []);
    if (!files.length) return;

    const newFindings = await Promise.all(files.map(async (file) => {
      const isTextFile = file.type === 'text/plain' || /\.(txt|md)$/i.test(file.name);
      const text = isTextFile ? await file.text() : '';
      return createUploadedFinding(file.name, text, isTextFile);
    }));

    setFindings((current) => [...newFindings.reverse(), ...current]);
    setUploadedCount((count) => count + files.length);
    showToast(`${files.length} document${files.length === 1 ? '' : 's'} added to this local prototype.`);
    input.value = '';
  }

  async function copyCitation(finding: Finding) {
    const citation = `${finding.doc}, ${finding.section}, ${finding.page}`;
    try {
      await navigator.clipboard.writeText(citation);
      showToast('Source citation copied.');
    } catch {
      showToast(citation);
    }
  }

  function exportFindings() {
    const headers = ['Severity', 'Status', 'Finding', 'Category', 'Section', 'Document', 'Page', 'Issue', 'Playbook', 'Approved position', 'Suggested next step'];
    const rows = findings.map((finding) => [
      finding.severity, finding.status, finding.title, finding.category, finding.section,
      finding.doc, finding.page, finding.issue, finding.playbook, finding.rule, finding.recommendation,
    ]);
    const csv = [headers, ...rows]
      .map((row) => row.map((value) => `"${String(value).replace(/"/g, '""')}"`).join(','))
      .join('\r\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = 'northstar-review-findings.csv';
    link.click();
    URL.revokeObjectURL(url);
    showToast('Findings exported as CSV.');
  }

  function sortBySeverity() {
    const order: Record<Severity, number> = { high: 0, medium: 1, low: 2 };
    setFindings((current) => [...current].sort((first, second) => order[first.severity] - order[second.severity]));
    showToast('Findings sorted by severity.');
  }

  return (
    <div className="app-shell">
      <Sidebar />
      <main className="main-area">
        <header className="topbar">
          <div className="breadcrumbs"><span>Deals</span><span className="crumb-slash">/</span><strong>Project Northstar</strong></div>
          <div className="top-actions"><div className="privacy"><span className="lock">◈</span> Local prototype</div><button className="help-button" aria-label="Help" type="button">?</button></div>
        </header>
        <div className="page-wrap">
          <div className="deal-heading">
            <div>
              <div className="eyebrow"><span className="deal-pip pip-blue" />SAMPLE DEAL <span className="eyebrow-sep">·</span> BUY-SIDE DILIGENCE</div>
              <h1>Project Northstar</h1>
              <p className="subtitle">Illustrative transaction workspace and agreement excerpts</p>
            </div>
            <div className="heading-actions">
              <button className="button button-light" onClick={() => showToast('Review sharing is not connected in this prototype.')} type="button"><span>↗</span> Share review</button>
              <button className="button button-dark" onClick={() => fileInputRef.current?.click()} type="button"><span>＋</span> Add documents</button>
              <input ref={fileInputRef} onChange={handleFilesSelected} type="file" accept=".txt,.md,.pdf,.docx" multiple hidden />
            </div>
          </div>
          <SummaryCards findings={findings} documentCount={8 + uploadedCount} />
          <ReviewFindings
            findings={findings}
            activeTab={activeTab}
            activeSeverity={activeSeverity}
            query={query}
            selectedId={selectedId}
            onTabChange={setActiveTab}
            onSeverityChange={setActiveSeverity}
            onQueryChange={setQuery}
            onSelect={setSelectedId}
            onDecision={handleDecision}
            onCopyCitation={copyCitation}
            onMore={() => showToast('Finding details are ready for review.')}
            onSort={sortBySeverity}
            onExport={exportFindings}
          />
          <footer className="page-footer"><span><span className="footer-shield">◈</span> Your documents stay within your workspace.</span><span>ClauseEffect <span className="footer-dot">·</span> First version</span></footer>
        </div>
      </main>
      <div className={`toast${toastMessage ? ' show' : ''}`} role="status">{toastMessage}</div>
    </div>
  );
}

export default App;
