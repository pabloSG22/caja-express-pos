/**
 * HTTP error carrying status code and optional structured details for JSON responses.
 */
export class HttpError extends Error {
  constructor(status, message, details = null) {
    super(message);
    this.status = status;
    this.details = details;
  }
}
