/**
 * Message Error Handler Class
 * Handles message-related errors using OOP principles
 */
class MessageErrorHandler {
  constructor() {
    this.errorTypes = {
      SERVER_ERROR: 'server_error',
      NETWORK_ERROR: 'network_error',
      VALIDATION_ERROR: 'validation_error',
      UNAUTHORIZED: 'unauthorized',
      FALLBACK_TRIGGER: 'fallback_trigger'
    };
  }

  /**
   * Classify error type
   * @param {Error} error - Error object
   * @returns {string} Error type
   */
  classifyError(error) {
    if (error.message === 'EMPTY_MESSAGES_FALLBACK' || error.triggerFallback) {
      return this.errorTypes.FALLBACK_TRIGGER;
    }
    if (error.message?.includes('500') || error.status === 500) {
      return this.errorTypes.SERVER_ERROR;
    }
    if (error.message?.includes('401') || error.status === 401) {
      return this.errorTypes.UNAUTHORIZED;
    }
    if (error.message?.includes('network') || !navigator.onLine) {
      return this.errorTypes.NETWORK_ERROR;
    }
    return this.errorTypes.VALIDATION_ERROR;
  }

  /**
   * Get user-friendly error message
   * @param {Error} error - Error object
   * @returns {string} User-friendly message
   */
  getErrorMessage(error) {
    const errorType = this.classifyError(error);

    const messages = {
      [this.errorTypes.SERVER_ERROR]: 'Unable to load messages due to server issues',
      [this.errorTypes.NETWORK_ERROR]: 'Network connection problem',
      [this.errorTypes.UNAUTHORIZED]: 'Authentication required',
      [this.errorTypes.VALIDATION_ERROR]: 'Invalid request',
      [this.errorTypes.FALLBACK_TRIGGER]: 'Loading conversation from preview'
    };

    return messages[errorType] || 'An unexpected error occurred';
  }

  /**
   * Determine if auto-refresh should be stopped
   * @param {Error} error - Error object
   * @returns {boolean} Should stop auto-refresh
   */
  shouldStopAutoRefresh(error) {
    const errorType = this.classifyError(error);
    return errorType === this.errorTypes.SERVER_ERROR ||
           errorType === this.errorTypes.UNAUTHORIZED;
  }

  /**
   * Get retry strategy
   * @param {Error} error - Error object
   * @returns {Object} Retry configuration
   */
  getRetryStrategy(error) {
    const errorType = this.classifyError(error);

    const strategies = {
      [this.errorTypes.SERVER_ERROR]: { canRetry: true, delay: 30000 },
      [this.errorTypes.NETWORK_ERROR]: { canRetry: true, delay: 5000 },
      [this.errorTypes.UNAUTHORIZED]: { canRetry: false, delay: 0 },
      [this.errorTypes.VALIDATION_ERROR]: { canRetry: false, delay: 0 }
    };

    return strategies[errorType] || { canRetry: false, delay: 0 };
  }
}

export default MessageErrorHandler;