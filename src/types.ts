export type FindingStatus = 'open' | 'accepted' | 'dismissed';
export type Severity = 'high' | 'medium' | 'low';
export type FindingFilter = 'all' | FindingStatus;

export interface Finding {
  id: string;
  severity: Severity;
  category: string;
  title: string;
  section: string;
  doc: string;
  page: string;
  match: string;
  status: FindingStatus;
  issue: string;
  quote: string;
  playbook: string;
  rule: string;
  recommendation: string;
}
