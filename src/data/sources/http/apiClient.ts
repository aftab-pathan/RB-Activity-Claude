import { AppError } from '@/lib/result';

/**
 * A minimal fetch wrapper: JSON in, JSON out, typed errors, timeouts and
 * cancellation. Deliberately dependency-free — this is the only place that knows
 * about HTTP, so replacing it with a generated client later is contained.
 */

export type ApiClientOptions = {
  baseUrl: string;
  timeoutMs?: number;
  /** Extra headers, e.g. an app version or an API key resolved at runtime. */
  defaultHeaders?: Record<string, string>;
};

export type RequestOptions = {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: unknown;
  signal?: AbortSignal;
  headers?: Record<string, string>;
};

export class ApiClient {
  private readonly baseUrl: string;
  private readonly timeoutMs: number;
  private readonly defaultHeaders: Record<string, string>;

  constructor(options: ApiClientOptions) {
    this.baseUrl = options.baseUrl.replace(/\/+$/, '');
    this.timeoutMs = options.timeoutMs ?? 15_000;
    this.defaultHeaders = options.defaultHeaders ?? {};
  }

  async request<T>(path: string, options: RequestOptions = {}): Promise<T> {
    if (!this.baseUrl) {
      throw new AppError('server', 'No API base URL is configured for this build.', {
        retryable: false,
      });
    }

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), this.timeoutMs);
    options.signal?.addEventListener('abort', () => controller.abort(), { once: true });

    try {
      const response = await fetch(`${this.baseUrl}${path}`, {
        method: options.method ?? 'GET',
        headers: {
          Accept: 'application/json',
          ...(options.body ? { 'Content-Type': 'application/json' } : {}),
          ...this.defaultHeaders,
          ...options.headers,
        },
        body: options.body ? JSON.stringify(options.body) : undefined,
        signal: controller.signal,
      });

      if (!response.ok) throw ApiClient.toError(response.status);
      if (response.status === 204) return undefined as T;
      return (await response.json()) as T;
    } catch (error) {
      if (error instanceof AppError) throw error;
      if (error instanceof Error && error.name === 'AbortError') {
        throw new AppError('timeout', 'The request took too long. Please try again.', {
          cause: error,
        });
      }
      throw new AppError('network', 'Could not reach the server. Please check your connection.', {
        cause: error,
      });
    } finally {
      clearTimeout(timeout);
    }
  }

  private static toError(status: number): AppError {
    if (status === 404) {
      return new AppError('notFound', 'That content is no longer available.', { retryable: false });
    }
    if (status === 401 || status === 403) {
      return new AppError('permission', 'You do not have access to this content.', {
        retryable: false,
      });
    }
    if (status >= 500) {
      return new AppError('server', 'The server is having trouble. Please try again shortly.');
    }
    return new AppError('server', `Request failed (${status}).`);
  }
}
