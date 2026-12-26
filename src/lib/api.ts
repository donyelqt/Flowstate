import { toActionError, type DomainErrorShape } from './domain';

export const DEFAULT_API_ERROR_MESSAGE = 'Could not complete the request. Try again.';

export type ApiResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: DomainErrorShape };

export async function runApi<T>(
  operation: () => Promise<T>,
  fallbackMessage = DEFAULT_API_ERROR_MESSAGE,
): Promise<ApiResult<T>> {
  try {
    return { ok: true, data: await operation() };
  } catch (error) {
    return { ok: false, error: toActionError(error, fallbackMessage) };
  }
}

export function getApiErrorMessage(
  error: Pick<DomainErrorShape, 'message'> | null | undefined,
  fallbackMessage = DEFAULT_API_ERROR_MESSAGE,
): string {
  const message = error?.message?.trim();

  return message ? message : fallbackMessage;
}
