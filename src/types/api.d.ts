export interface ApiError {
  readonly error: {
    readonly code: string;
    readonly message: string;
    readonly fields?: Readonly<Record<string, string[]>> | null;
    readonly details?: unknown;
  };
  readonly requestId?: string | null;
}

export interface ApiResponse<T, M = Record<string, never>> {
  readonly data: T;
  readonly meta?: M;
  readonly requestId?: string | null;
}

export type Endpoint = string | ((...args: readonly unknown[]) => string);
export type EndpointGroup = Readonly<Record<string, Endpoint | EndpointGroup>>;
