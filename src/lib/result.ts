/**
 * A tiny tagged-union result type used by the repository layer for operations
 * where a thrown exception would be the wrong control flow (form submission,
 * best-effort notification scheduling).
 *
 * Data *reads* deliberately throw instead, because TanStack Query models
 * loading/error/retry natively from thrown errors.
 */
export type Result<T, E = AppError> =
  { readonly ok: true; readonly value: T } | { readonly ok: false; readonly error: E };

export const ok = <T>(value: T): Result<T, never> => ({ ok: true, value });
export const err = <E>(error: E): Result<never, E> => ({ ok: false, error });

export type AppErrorKind =
  | 'network'
  | 'offline'
  | 'notFound'
  | 'timeout'
  | 'server'
  | 'permission'
  | 'validation'
  | 'unknown';

/** The single error shape the UI layer knows how to render. */
export class AppError extends Error {
  readonly kind: AppErrorKind;
  readonly retryable: boolean;
  override readonly cause?: unknown;

  constructor(
    kind: AppErrorKind,
    message: string,
    options?: { retryable?: boolean; cause?: unknown },
  ) {
    super(message);
    this.name = 'AppError';
    this.kind = kind;
    this.retryable = options?.retryable ?? (kind !== 'notFound' && kind !== 'validation');
    this.cause = options?.cause;
  }

  static from(error: unknown, fallbackMessage = 'Something went wrong.'): AppError {
    if (error instanceof AppError) return error;
    if (error instanceof Error) {
      return new AppError('unknown', error.message || fallbackMessage, { cause: error });
    }
    return new AppError('unknown', fallbackMessage, { cause: error });
  }
}

export const isAppError = (value: unknown): value is AppError => value instanceof AppError;
