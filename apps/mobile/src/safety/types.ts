export type SafetyTargetType = 'profile' | 'post' | 'group';
export type SafetyReportCategory =
  | 'harassment'
  | 'bullying'
  | 'inappropriate_content'
  | 'spam'
  | 'impersonation'
  | 'dangerous_content'
  | 'other';
export type SafetyReportStatus = 'open' | 'actioned' | 'dismissed';

/** The label is presentation-only; the server resolves the actual subject from type + id. */
export type SafetyTarget = {
  type: SafetyTargetType;
  id: string;
  label: string;
};

export type SafetyReportStatusItem = {
  reportId: string;
  status: SafetyReportStatus;
  createdAt: string;
  updatedAt: string;
};

export type SafetyBlockedUser = {
  userId: string;
  displayName: string;
};

export type SafetyCentreSnapshot = {
  reports: SafetyReportStatusItem[];
  blockedUsers: SafetyBlockedUser[];
};

export type SafetyReportResult = {
  reportId: string;
  status: 'open';
  createdAt: string;
  blocked: boolean;
};

export type SafetyRepository = {
  getTargetCapabilities(target: SafetyTarget): Promise<{ canBlock: boolean }>;
  createReport(input: {
    target: SafetyTarget;
    category: SafetyReportCategory;
    details?: string;
    blockSubject: boolean;
  }): Promise<SafetyReportResult>;
  blockTarget(target: SafetyTarget): Promise<{ blocked: true }>;
  unblockUser(userId: string): Promise<{ unblocked: boolean }>;
  getMySafetyCentre(): Promise<SafetyCentreSnapshot>;
};
