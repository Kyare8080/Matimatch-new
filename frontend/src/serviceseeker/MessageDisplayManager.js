/**
 * Message Display Manager Class
 * Manages message display state and UI logic using OOP principles
 */
class MessageDisplayManager {
  constructor() {
    this.displayStates = {
      LOADING: 'loading',
      EMPTY: 'empty',
      ERROR: 'error',
      SUCCESS: 'success'
    };
  }

  /**
   * Determine current display state
   * @param {boolean} isLoading - Loading state
   * @param {Array} messages - Messages array
   * @param {string} error - Error message
   * @returns {string} Display state
   */
  getDisplayState(isLoading, messages, error) {
    if (isLoading) {
      return this.displayStates.LOADING;
    }
    if (error) {
      return this.displayStates.ERROR;
    }
    if (!messages || messages.length === 0) {
      return this.displayStates.EMPTY;
    }
    return this.displayStates.SUCCESS;
  }

  /**
   * Get empty state configuration
   * @param {Object} conversation - Selected conversation
   * @returns {Object} Empty state config
   */
  getEmptyStateConfig(conversation) {
    return {
      icon: '👋',
      title: `Start your conversation with ${conversation?.other_person_name || 'this user'}`,
      message: 'Send a message to begin chatting',
      showActions: true
    };
  }

  /**
   * Get error state configuration
   * @param {string} errorMessage - Error message
   * @param {Object} conversation - Selected conversation
   * @returns {Object} Error state config
   */
  getErrorStateConfig(errorMessage, conversation) {
    return {
      icon: '⚠️',
      title: 'Unable to load messages',
      message: errorMessage,
      showActions: false,
      conversationId: conversation?.conversation_id,
      otherPersonName: conversation?.other_person_name,
      showFallback: true,
      fallbackMessage: conversation?.last_message
    };
  }

  /**
   * Create fallback message from conversation data
   * @param {Object} conversation - Selected conversation
   * @param {string} currentUserId - Current user ID
   * @returns {Object} Fallback message object
   */
  createFallbackMessage(conversation, currentUserId) {
    if (!conversation?.last_message) return null;

    return {
      id: `fallback_${conversation.conversation_id}`,
      text: conversation.last_message,
      timestamp: conversation.last_message_at || new Date().toISOString(),
      isFromCurrentUser: false, // Assume it's from the other person since it's showing
      senderId: conversation.other_person_id || 'unknown'
    };
  }

  /**
   * Get loading state configuration
   * @returns {Object} Loading state config
   */
  getLoadingStateConfig() {
    return {
      message: 'Loading messages...',
      showSpinner: true
    };
  }

  /**
   * Format message for display
   * @param {Object} message - Message object
   * @param {string} currentUserId - Current user ID
   * @returns {Object} Formatted message
   */
  formatMessage(message, currentUserId) {
    return {
      id: message.message_id,
      text: message.message_text,
      timestamp: message.created_at,
      isFromCurrentUser: String(message.sender_id) === String(currentUserId),
      senderId: message.sender_id
    };
  }

  /**
   * Get message CSS class
   * @param {boolean} isFromCurrentUser - Is message from current user
   * @returns {string} CSS class
   */
  getMessageClass(isFromCurrentUser) {
    return isFromCurrentUser ? 'sent' : 'received';
  }
}

export default MessageDisplayManager;