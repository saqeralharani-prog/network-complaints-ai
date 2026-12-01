export type ReportType = 'complaint' | 'suggestion';
export type ReportStatus = 'submitted' | 'under_review' | 'in_progress' | 'completed' | 'closed';
export type ImpactLevel = 'low' | 'medium' | 'high' | 'unknown';
export type ScopeStatus = 'in_scope' | 'out_of_scope' | 'unclear';

export interface Category { code: string; name: string }
export interface PublicConfig { aiEnabled: boolean; categories: Record<ReportType, Category[]> }

export interface Analysis {
  scopeStatus: ScopeStatus;
  categoryCode: string | null;
  summary: string;
  location: string | null;
  affectedService: string | null;
  durationText: string | null;
  impactLevel: ImpactLevel | null;
  reviewNote: string | null;
}

export interface DraftResponse { draftId: string; draftToken: string; expiresAt: string; analysis: Analysis }

export interface ReportListItem {
  id: string; referenceNumber: string; studentName: string; reportType: ReportType; categoryCode: string;
  categoryName: string; summary: string; location: string | null; impactLevel: ImpactLevel | null;
  status: ReportStatus; wasAiEdited: boolean; analysisSource: 'ai' | 'manual'; createdAt: string;
}

export interface ReportDetail extends Omit<ReportListItem, never> {
  phoneNumber: string | null; originalDescription: string; affectedService: string | null; durationText: string | null;
  scopeStatus: ScopeStatus | null; allowedNextStatuses: ReportStatus[]; editedFields: string[]; updatedAt: string;
  aiAnalysis: { modelId: string; promptVersion: string; result: Analysis; latencyMs: number | null; createdAt: string } | null;
  events: { eventType: string; oldStatus: ReportStatus | null; newStatus: ReportStatus | null; actor: string; note: string | null; createdAt: string }[];
  notes: { id: string; adminName: string; body: string; createdAt: string }[];
  similarCount: number;
}

export interface DashboardSummary {
  totalReports: number; complaints: number; suggestions: number; openReports: number; resolvedReports: number;
  aiEditRate: number; aiAssisted: number;
  statusCounts: Record<ReportStatus, number>;
  categoryCounts: { categoryCode: string; name: string; reportType: ReportType; count: number }[];
  repeatedGroups: { categoryCode: string; categoryName: string; location: string; count: number; lastAt: string }[];
  topLocations: { location: string; count: number }[];
  trend: { day: string; complaints: number; suggestions: number }[];
  impactCounts: Partial<Record<ImpactLevel, number>>;
  recent: { id: string; referenceNumber: string; summary: string; location: string | null; status: ReportStatus; reportType: ReportType; categoryName: string; createdAt: string }[];
}

export interface Admin { id: string; name: string; email: string }
