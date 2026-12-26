import type { FileImportErrorCode } from '../../shared/types/activity-import';

export class ActivityFileError extends Error {
  readonly code: FileImportErrorCode;

  constructor(code: FileImportErrorCode) {
    super(code);
    this.code = code;
  }
}
