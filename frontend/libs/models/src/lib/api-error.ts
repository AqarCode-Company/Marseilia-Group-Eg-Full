/** The one error shape the UI branches on. Nothing throws HttpErrorResponse at a component. */
export interface ProblemDetails {
  type?: string;
  title?: string;
  status?: number;
  detail?: string;
  traceId?: string;
  errors?: Record<string, string[]>;
}

export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
    readonly traceId: string | null = null,
    readonly fieldErrors: Record<string, string[]> = {},
    readonly problem: ProblemDetails | null = null,
  ) {
    super(message);
    this.name = 'ApiError';
  }

  get isNetwork(): boolean {
    return this.status === 0;
  }

  get isUnauthorized(): boolean {
    return this.status === 401;
  }

  get isForbidden(): boolean {
    return this.status === 403;
  }

  get isValidation(): boolean {
    return this.status === 422 || this.status === 400;
  }

  /** The first Arabic field error, for a form banner. */
  get firstFieldError(): string | null {
    const entries = Object.entries(this.fieldErrors);
    return entries.length ? entries[0][1][0] ?? null : null;
  }
}

export function toApiError(error: unknown): ApiError {
  if (error instanceof ApiError) return error;
  return new ApiError(0, 'تعذر الاتصال بالسيرفر. جرّب تاني بعد لحظة.');
}
