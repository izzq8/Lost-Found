export type FieldErrors = Record<string, string[]>;

export interface ApiError {
  code: string;
  message: string;
  fields?: FieldErrors;
}

export type ApiResponse<T> =
  | { success: true; data: T }
  | { success: false; error: ApiError };

export interface MutationResult {
  success: boolean;
  error?: string;
  fieldErrors?: FieldErrors;
  reportId?: string;
  foundMatchId?: string;
  claimId?: string;
  code?: string;
  url?: string;
}
