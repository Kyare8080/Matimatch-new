import React from 'react';
import { groupMessagesByDate } from '../utils/dateUtils';

/**
 * Messaging Interface Component
 * Handles the complete messaging functionality
 */
const MessagingInterface = ({
  user,
  conversations,
  filteredConversations,
  selectedConversation,
  messages,
  newMessage,
  searchTerm,
  isLoadingConversations,
  isLoadingMessages,
  isSendingMessage,
  onSelectConversation,
  onFilterConversations,
  onSendMessage,
  onSendLike,
  onNewMessageChange,
  messagingService,
  messageDisplayManager,
  debugManager,
  error,
  newMessageIndicator,
  jobPostContext,
  onCloseJobPostModal
}) => {
  const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';
  const messagesEndRef = React.useRef(null);

  // Auto-scroll to bottom when new messages arrive
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  React.useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // Only log when conversation changes or messages change
  React.useEffect(() => {
    console.log('🔍 SeekerMessagingInterface state change:', {
      selectedConversation: selectedConversation?.conversation_id,
      selectedConversationName: selectedConversation?.other_person_name,
      messagesCount: messages?.length,
      isLoadingMessages,
      error: !!error,
      jobPostContext
    });
  }, [selectedConversation?.conversation_id, messages?.length, isLoadingMessages, error, jobPostContext]);

  // Debug job post context
  React.useEffect(() => {
    if (jobPostContext) {
      console.log('🎨 SEEKER: Job post context received:', jobPostContext);
      console.log('🎨 SEEKER: Title:', jobPostContext.title);
      console.log('🎨 SEEKER: Description:', jobPostContext.description);
      console.log('🎨 SEEKER: Category:', jobPostContext.category);
      console.log('🎨 SEEKER: Subcategory:', jobPostContext.subcategory);
      console.log('🎨 SEEKER: Price:', jobPostContext.price);
      console.log('🎨 SEEKER: Location:', jobPostContext.location);
    }
  }, [jobPostContext]);

  return (
    <div className="custom-messaging-interface">
      {/* Left Panel */}
      <div className="left-panel">
        {/* Header */}
        <div className="left-header">
          <h2>Chats</h2>
        </div>

        {/* Search */}
        <div className="search-section">
          <div className="search-input-container">
            <input
              type="text"
              placeholder="Search conversations..."
              value={searchTerm}
              onChange={(e) => onFilterConversations(e.target.value)}
              className="search-input"
            />
          </div>
        </div>

        {/* Conversation Cards */}
        <div className="conversations-section">
          {isLoadingConversations ? (
            <div className="loading-state">
              <div className="loading-spinner"></div>
              <span>Loading conversations...</span>
            </div>
          ) : filteredConversations.length === 0 ? (
            <div className="empty-state">
              {conversations.length === 0 ? (
                <>
                  <div className="empty-icon">💬</div>
                  <p>No conversations yet</p>
                  <span>Start messaging service providers!</span>
                </>
              ) : (
                <>
                  <div className="empty-icon">🔍</div>
                  <p>No conversations found</p>
                  <span>Try adjusting your search</span>
                </>
              )}
            </div>
          ) : (
            <div className="conversation-list">
              {filteredConversations.map((conversation) => (
                <div
                  key={conversation.conversation_id}
                  className={`conversation-item ${selectedConversation?.conversation_id === conversation.conversation_id ? 'active' : ''}`}
                  onClick={() => onSelectConversation(conversation)}
                >
                  <div className="avatar-section">
                    {conversation.other_person_profile_picture ? (
                      <img
                        src={`${API_BASE_URL.replace('/api', '')}${conversation.other_person_profile_picture}`}
                        alt="Profile"
                        className="profile-image"
                        onError={(e) => {
                          e.target.style.display = 'none';
                          e.target.nextSibling.style.display = 'flex';
                        }}
                      />
                    ) : null}
                    <div className="avatar-placeholder">
                      {conversation.other_person_name?.charAt(0)?.toUpperCase() || '?'}
                    </div>
                    {conversation.unread_count > 0 && (
                      <div className="unread-badge"></div>
                    )}
                  </div>

                  <div className="conversation-info">
                    <div className="name-time">
                      <h4 className="person-name">{conversation.other_person_name || 'Unknown User'}</h4>
                      <span className="time-stamp">
                        {conversation.last_message_at ?
                          messagingService.formatMessageTime(conversation.last_message_at) :
                          ''
                        }
                      </span>
                    </div>
                    <div className="message-preview">
                      <p className="last-msg">{conversation.last_message || 'No messages yet'}</p>
                      {conversation.unread_count > 0 && (
                        <div className="unread-counter">{conversation.unread_count}</div>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Right Panel */}
      <div className="right-panel">
        {selectedConversation ? (
          <>
            {/* Header */}
            <div className="right-header">
              <div className="contact-info">
                <div className="contact-avatar">
                  {selectedConversation.other_person_profile_picture ? (
                    <img
                      src={`${API_BASE_URL.replace('/api', '')}${selectedConversation.other_person_profile_picture}`}
                      alt="Profile"
                      className="contact-image"
                      onError={(e) => {
                        e.target.style.display = 'none';
                        e.target.nextSibling.style.display = 'flex';
                      }}
                    />
                  ) : null}
                  <div className="contact-placeholder">
                    {selectedConversation.other_person_name?.charAt(0)?.toUpperCase() || '?'}
                  </div>
                </div>
                <div className="contact-details">
                  <h3 className="contact-name">{selectedConversation.other_person_name || 'Unknown User'}</h3>
                  <span className="contact-role">
                    {selectedConversation.other_person_type === 'service_provider' ? 'Service Provider' : 'Service Seeker'}
                  </span>
                </div>
              </div>
            </div>

            {/* Job Post Context Banner - Fixed Position */}
            {jobPostContext && (
              <div className="job-post-context-banner seeker-theme">
                <div className="job-post-banner-header">
                  <div className="job-post-banner-icon">📋</div>
                  <div className="job-post-banner-title">Job Request Details</div>
                  <button
                    className="job-post-banner-close"
                    onClick={onCloseJobPostModal}
                    title="Remove job context"
                  >
                    ✕
                  </button>
                </div>
                <div className="job-post-banner-content">
                  <div className="job-post-banner-main">
                    <h4 className="job-title">{jobPostContext.title}</h4>
                    <p className="job-description">{jobPostContext.description}</p>
                  </div>
                  <div className="job-post-banner-details">
                    {jobPostContext.category && (
                      <div className="job-detail-row">
                        <span className="job-detail-label">Category:</span>
                        <span className="job-detail-text">{jobPostContext.category}</span>
                      </div>
                    )}
                    {jobPostContext.subcategory && (
                      <div className="job-detail-row">
                        <span className="job-detail-label">Subcategory:</span>
                        <span className="job-detail-text">{jobPostContext.subcategory}</span>
                      </div>
                    )}
                    {jobPostContext.price && (
                      <div className="job-detail-row">
                        <span className="job-detail-label">Price:</span>
                        <span className="job-detail-text">₱{jobPostContext.price}</span>
                      </div>
                    )}
                    {jobPostContext.location && (
                      <div className="job-detail-row">
                        <span className="job-detail-label">Location:</span>
                        <span className="job-detail-text">{jobPostContext.location}</span>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* Conversation Messages */}
            <div className={`conversation-area ${newMessageIndicator ? 'new-message-flash' : ''}`}>
              {newMessageIndicator && (
                <div className="new-message-notification">
                  📨 New message received!
                </div>
              )}
              {isLoadingMessages ? (
                <div className="loading-messages">
                  <div className="loading-spinner"></div>
                  <span>Loading messages...</span>
                </div>
              ) : messages.length === 0 ? (
                <div className="empty-conversation">
                  <div className="welcome-msg">
                    <div className="wave-icon">👋</div>
                    <h4>Start your conversation with {selectedConversation.other_person_name}</h4>
                    <p>Send a message to begin chatting</p>
                  </div>
                </div>
              ) : messages && messages.length > 0 ? (
                <div className="messages-flow">
                  {groupMessagesByDate(messages).map((item, index) => {
                    if (item.type === 'date_separator') {
                      return (
                        <div key={`date-separator-${index}`} className="date-separator">
                          <div className="date-separator-line"></div>
                          <div className="date-separator-text">{item.date}</div>
                          <div className="date-separator-line"></div>
                        </div>
                      );
                    }

                    const message = item;
                    const isFromCurrentUser = messagingService?.isMessageFromCurrentUser(message, user?.user_id);
                    const messageClass = isFromCurrentUser ? 'sent' : 'received';

                    // Use debug manager for logging
                    debugManager?.logMessageRendering(message, messageClass, user?.user_id);

                    return (
                      <div
                        key={message.message_id}
                        className={`message-item ${messageClass}`}
                      >
                        <div className="message-content">
                          <p>{message.message_text}</p>
                          <div className="msg-time">
                            {messagingService?.formatMessageTime(message.created_at)}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                  <div ref={messagesEndRef} />
                </div>
              ) : (
                <div className="empty-conversation">
                  <div className="welcome-msg">
                    <div className="wave-icon">👋</div>
                    <h4>Start your conversation with {selectedConversation?.other_person_name || 'this user'}</h4>
                    <p>Send a message to begin chatting</p>
                    {error && (
                      <div className={`error-message ${error.includes('temporarily unavailable') ? 'info-message' : ''}`}>
                        <div className="error-icon">{error.includes('temporarily unavailable') ? '⚠️' : '❌'}</div>
                        <div className="error-text">{error}</div>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Input Area */}
            <div className="input-area">
              <div className="input-container">
                <input
                  type="text"
                  value={newMessage}
                  onChange={(e) => onNewMessageChange(e.target.value)}
                  placeholder="Type a message..."
                  className="message-field"
                  onKeyPress={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      onSendMessage();
                    }
                  }}
                  disabled={isSendingMessage}
                />
                <button
                  className="send-btn"
                  onClick={onSendMessage}
                  disabled={!newMessage.trim() || isSendingMessage}
                  title="Send message"
                >
                  {isSendingMessage ? '⏳' : '➤'}
                </button>
              </div>
            </div>
          </>
        ) : (
          <div className="no-selection">
            <div className="welcome-display">
              <div className="chat-logo">💬</div>
              <h2>MatiMatch Messaging</h2>
              <p>Select a conversation to start chatting with service providers.</p>
              <div className="features-list">
                <div className="feature-item">
                  <span className="feature-icon">🔒</span>
                  <span>Secure messaging</span>
                </div>
                <div className="feature-item">
                  <span className="feature-icon">⚡</span>
                  <span>Real-time chat</span>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default MessagingInterface;