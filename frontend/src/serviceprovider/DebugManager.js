/**
 * Debug Manager Class
 * Handles debug information and logging using OOP principles
 */
class DebugManager {
  constructor() {
    this.isDebugMode = process.env.NODE_ENV === 'development';
    this.logLevel = 'info';
  }

  /**
   * Log conversation selection details
   * @param {Object} conversation - Selected conversation
   */
  logConversationSelection(conversation) {
    if (!this.isDebugMode) return;

    console.log('🎯 Provider selecting conversation:', {
      conversationId: conversation.conversation_id,
      otherPersonName: conversation.other_person_name,
      lastMessage: conversation.last_message,
      hasLastMessage: !!conversation.last_message
    });
  }

  /**
   * Log conversation data structure
   * @param {Object} conversation - Conversation object
   */
  logConversationStructure(conversation) {
    if (!this.isDebugMode) return;

    console.log('🔍 Conversation data analysis:', {
      conversationId: conversation.conversation_id,
      participant1Id: conversation.participant_1_id,
      participant2Id: conversation.participant_2_id,
      otherPersonId: conversation.other_person_id,
      otherPersonName: conversation.other_person_name,
      lastMessage: conversation.last_message,
      lastMessageSenderId: conversation.last_message_sender_id,
      lastMessageAt: conversation.last_message_at,
      unreadCount: conversation.unread_count,
      allKeys: Object.keys(conversation),
      allMessageFields: Object.entries(conversation)
        .filter(([key, value]) => value && key.includes('message'))
    });
  }

  /**
   * Log fallback message creation
   * @param {Object} fallbackMessage - Created fallback message
   */
  logFallbackMessage(fallbackMessage) {
    if (!this.isDebugMode) return;

    console.log('📨 Fallback message created:', {
      messageId: fallbackMessage.message_id,
      messageText: fallbackMessage.message_text,
      senderId: fallbackMessage.sender_id,
      timestamp: fallbackMessage.created_at
    });
  }

  /**
   * Log message rendering
   * @param {Object} message - Message being rendered
   * @param {string} messageClass - CSS class applied
   * @param {string} currentUserId - Current user ID
   */
  logMessageRendering(message, messageClass, currentUserId) {
    if (!this.isDebugMode) return;

    console.log('📝 Rendering message in conversation area:', {
      messageId: message.message_id,
      messageText: message.message_text?.substring(0, 30) + '...',
      senderId: message.sender_id,
      currentUserId: currentUserId,
      messageClass: messageClass
    });
  }

  /**
   * Log component state changes
   * @param {Object} stateInfo - State information
   */
  logStateChange(stateInfo) {
    if (!this.isDebugMode) return;

    console.log('🔍 Component state change:', stateInfo);
  }

  /**
   * Get debug info for UI display
   * @param {Array} messages - Messages array
   * @param {boolean} isLoading - Loading state
   * @param {string} error - Error message
   * @returns {Object} Debug display info
   */
  getDisplayInfo(messages, isLoading, error) {
    if (!this.isDebugMode) return null;

    return {
      hasMessages: messages && messages.length > 0,
      messageCount: messages?.length || 0,
      isLoading,
      hasError: !!error,
      status: this.getDisplayStatus(messages, isLoading, error)
    };
  }

  /**
   * Get current display status
   * @param {Array} messages - Messages array
   * @param {boolean} isLoading - Loading state
   * @param {string} error - Error message
   * @returns {string} Display status
   */
  getDisplayStatus(messages, isLoading, error) {
    if (isLoading) return 'loading';
    if (error) return 'error';
    if (messages && messages.length > 0) return 'success';
    return 'empty';
  }
}

export default DebugManager;