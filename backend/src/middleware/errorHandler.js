export function notFoundHandler(req, res) {
  res.status(404).json({
    error: {
      code: 'NOT_FOUND',
      message: `Route not found: ${req.method} ${req.originalUrl}`,
      requestId: req.requestId,
    },
    code: 'NOT_FOUND',
    requestId: req.requestId,
    fallbackAvailable: false,
  });
}

// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, _next) {
  const isProduction = process.env.NODE_ENV === 'production';

  const statusCode =
    Number.isInteger(err?.statusCode) && err.statusCode >= 400 && err.statusCode < 600
      ? err.statusCode
      : Number.isInteger(err?.status) && err.status >= 400 && err.status < 600
        ? err.status
        : 500;

  const isClientError = statusCode < 500;
  const code = err?.code ?? (isClientError ? 'BAD_REQUEST' : 'INTERNAL_SERVER_ERROR');
  const message =
    isClientError || !isProduction
      ? err?.message ?? 'Request error'
      : 'An unexpected server error occurred';

  const fallbackAvailable = Boolean(
    req.originalUrl?.includes('/api/mentor') || req.originalUrl?.includes('/api/demo'),
  );

  const errorPayload = {
    code,
    message,
    requestId: req.requestId ?? null,
    fallbackAvailable,
  };

  if (!isProduction && err?.stack) {
    errorPayload.stack = err.stack;
  }

  console.error(
    JSON.stringify({
      level: 'error',
      requestId: req.requestId ?? null,
      method: req.method,
      path: req.originalUrl,
      status: statusCode,
      code,
      message: err?.message,
      timestamp: new Date().toISOString(),
    }),
  );

  res.status(statusCode).json({
    error: errorPayload,
    code,
    requestId: req.requestId ?? null,
    fallbackAvailable,
  });
}
