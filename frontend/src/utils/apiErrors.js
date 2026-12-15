export function extractApiErrorMessage(error, fallbackMessage = 'Something went wrong. Please try again.') {
  if (!error?.response) {
    return 'Unable to reach the Inkspire server. Please ensure the backend is running.'
  }

  const { status, data } = error.response

  if (typeof data?.detail === 'string' && data.detail.trim()) {
    return data.detail
  }

  if (Array.isArray(data?.detail) && data.detail.length > 0) {
    const firstIssue = data.detail[0]
    const fieldPath = Array.isArray(firstIssue?.loc)
      ? firstIssue.loc.filter((part) => part !== 'body').join('.')
      : ''
    const message = firstIssue?.msg || fallbackMessage
    return fieldPath ? `${fieldPath}: ${message}` : message
  }

  if (status === 401) {
    return 'Your session is invalid or has expired. Please sign in again.'
  }

  if (status >= 500) {
    return 'The server encountered an error. Please try again shortly.'
  }

  return fallbackMessage
}
