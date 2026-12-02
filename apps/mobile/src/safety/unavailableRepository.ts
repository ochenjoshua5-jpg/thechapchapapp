import { SafetyFailure } from '@/src/safety/errors';
import type { SafetyRepository, SafetyTarget, SafetyCentreSnapshot, SafetyReportResult } from '@/src/safety/types';

/** Safety operations fail closed when there is no configured local or demo backend. */
export class UnavailableSafetyRepository implements SafetyRepository {
  async getTargetCapabilities(_target: SafetyTarget): Promise<{ canBlock: boolean }> {
    throw new SafetyFailure('BACKEND_UNAVAILABLE', 'Safety tools are not available right now.');
  }

  async createReport(_input: {
    target: SafetyTarget;
    category: import('@/src/safety/types').SafetyReportCategory;
    details?: string;
    blockSubject: boolean;
  }): Promise<SafetyReportResult> {
    throw new SafetyFailure('BACKEND_UNAVAILABLE', 'Reports cannot be submitted right now. Try again later.');
  }

  async blockTarget(_target: SafetyTarget): Promise<{ blocked: true }> {
    throw new SafetyFailure('BACKEND_UNAVAILABLE', 'Blocking is not available right now.');
  }

  async unblockUser(_userId: string): Promise<{ unblocked: boolean }> {
    throw new SafetyFailure('BACKEND_UNAVAILABLE', 'Blocking is not available right now.');
  }

  async getMySafetyCentre(): Promise<SafetyCentreSnapshot> {
    throw new SafetyFailure('BACKEND_UNAVAILABLE', 'The Safety Centre is not available right now.');
  }
}
