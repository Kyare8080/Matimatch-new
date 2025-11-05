import React from 'react';
import { groupMessagesByDate } from '../utils/dateUtils';

const ProviderMessagingInterface = ({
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
    console.log('🔍 ProviderMessagingInterface state change:', {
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
      console.log('🟠 PROVIDER: Job post context received:', jobPostContext);
      console.log('🟠 PROVIDER: Title:', jobPostContext.title);
      console.log('🟠 PROVIDER: Description:', jobPostContext.description);
      console.log('🟠 PROVIDER: Category:', jobPostContext.category);
      console.log('🟠 PROVIDER: Subcategory:', jobPostContext.subcategory);
      console.log('🟠 PROVIDER: Price:', jobPostContext.price);
      console.log('🟠 PROVIDER: Location:', jobPostContext.location);
    }
  }, [jobPostContext]);

  return (
    <div className="sp-custom-messaging-interface">
      {/* Left Panel */}
      <div className="sp-left-panel">
        {/* Header */}
        <div className="sp-left-header">
          <h2>Chats</h2>
        </div>

        {/* Search */}
        <div className="sp-search-section">
          <div className="sp-search-input-container">
            <input
              type="text"
              placeholder="Search conversations..."
              value={searchTerm}
              onChange={(e) => onFilterConversations(e.target.value)}
              className="sp-search-input"
            />
          </div>
        </div>

        {/* Conversation Cards */}
        <div className="sp-conversations-section">
          {isLoadingConversations ? (
            <div className="sp-loading-state">
              <div className="sp-loading-spinner"></div>
              <span>Loading conversations...</span>
            </div>
          ) : filteredConversations.length === 0 ? (
            <div className="sp-empty-state">
              {conversations.length === 0 ? (
                <>
                  <div className="sp-empty-icon">💬</div>
                  <p>No conversations yet</p>
                  <span>Start providing services to receive messages!</span>
                </>
              ) : (
                <>
                  <div className="sp-empty-icon">🔍</div>
                  <p>No conversations found</p>
                  <span>Try adjusting your search</span>
                </>
              )}
            </div>
          ) : (
            <div className="sp-conversation-list">
              {filteredConversations.map((conversation) => (
                <div
                  key={conversation.conversation_id}
                  className={`sp-conversation-item ${selectedConversation?.conversation_id === conversation.conversation_id ? 'active' : ''}`}
                  onClick={() => onSelectConversation(conversation)}
                >
                  <div className="sp-avatar-section">
                    {conversation.other_person_profile_picture ? (
                      <img
                        src={`${API_BASE_URL.replace('/api', '')}${conversation.other_person_profile_picture}`}
                        alt="Profile"
                        className="sp-profile-image"
                        onError={(e) => {
                          e.target.style.display = 'none';
                          e.target.nextSibling.style.display = 'flex';
                        }}
                      />
                    ) : null}
                    <div className="sp-avatar-placeholder">
                      {conversation.other_person_name?.charAt(0)?.toUpperCase() || '?'}
                    </div>
                    {conversation.unread_count > 0 && (
                      <div className="sp-unread-badge"></div>
                    )}
                  </div>

                  <div className="sp-conversation-info">
                    <div className="sp-name-time">
                      <h4 className="sp-person-name">{conversation.other_person_name || 'Unknown User'}</h4>
                      <span className="sp-time-stamp">
                        {conversation.last_message_at ?
                          messagingService.formatMessageTime(conversation.last_message_at) :
                          ''
                        }
                      </span>
                    </div>
                    <div className="sp-message-preview">
                      <p className="sp-last-msg">{conversation.last_message || 'No messages yet'}</p>
                      {conversation.unread_count > 0 && (
                        <div className="sp-unread-counter">{conversation.unread_count}</div>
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
      <div className="sp-right-panel">
        {selectedConversation ? (
          <>
            {/* Header */}
            <div className="sp-right-header">
              <div className="sp-contact-info">
                <div className="sp-contact-avatar">
                  {selectedConversation.other_person_profile_picture ? (
                    <img
                      src={`${API_BASE_URL.replace('/api', '')}${selectedConversation.other_person_profile_picture}`}
                      alt="Profile"
                      className="sp-contact-image"
                      onError={(e) => {
                        e.target.style.display = 'none';
                        e.target.nextSibling.style.display = 'flex';
                      }}
                    />
                  ) : null}
                  <div className="sp-contact-placeholder">
                    {selectedConversation.other_person_name?.charAt(0)?.toUpperCase() || '?'}
                  </div>
                </div>
                <div className="sp-contact-details">
                  <h3 className="sp-contact-name">{selectedConversation.other_person_name || 'Unknown User'}</h3>
                  <span className="sp-contact-role">
                    {selectedConversation.other_person_type === 'service_provider' ? 'Service Provider' : 'Service Seeker'}
                  </span>
                </div>
              </div>
            </div>

            {/* Conversation Messages */}
            <div className={`sp-conversation-area ${newMessageIndicator ? 'sp-new-message-flash' : ''}`}>
              {newMessageIndicator && (
                <div className="sp-new-message-notification">
                  📨 New message received!
                </div>
              )}

              {/* Job Post Context Banner */}
              {jobPostContext && (
                <div className="job-post-context-banner provider-theme">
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
              {isLoadingMessages ? (
                <div className="sp-loading-messages">
                  <div className="sp-loading-spinner"></div>
                  <span>Loading messages...</span>
                </div>
              ) : messages && messages.length > 0 ? (
                <div className="sp-messages-flow">
                  {groupMessagesByDate(messages).map((item, index) => {
                    if (item.type === 'date_separator') {
                      return (
                        <div key={`sp-date-separator-${index}`} className="sp-date-separator">
                          <div className="sp-date-separator-line"></div>
                          <div className="sp-date-separator-text">{item.date}</div>
                          <div className="sp-date-separator-line"></div>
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
                        className={`sp-message-item ${messageClass}`}
                      >
                        <div className="sp-message-content">
                          <p>{message.message_text}</p>
                          <div className="sp-msg-time">
                            {messagingService?.formatMessageTime(message.created_at)}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                  <div ref={messagesEndRef} />
                </div>
              ) : (
                <div className="sp-empty-conversation">
                  <div className="sp-welcome-msg">
                    <div className="sp-wave-icon">👋</div>
                    <h4>Start your conversation with {selectedConversation?.other_person_name || 'this user'}</h4>
                    <p>Send a message to begin chatting</p>
                    {error && (
                      <div className={`sp-error-message ${error.includes('temporarily unavailable') ? 'sp-info-message' : ''}`}>
                        <div className="sp-error-icon">{error.includes('temporarily unavailable') ? '⚠️' : '❌'}</div>
                        <div className="sp-error-text">{error}</div>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Input Area */}
            <div className="sp-input-area">
              <div className="sp-input-container">
                <input
                  type="text"
                  value={newMessage}
                  onChange={(e) => onNewMessageChange(e.target.value)}
                  placeholder="Type a message..."
                  className="sp-message-field"
                  onKeyPress={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      onSendMessage();
                    }
                  }}
                  disabled={isSendingMessage}
                />
                <button
                  className="sp-send-btn"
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
          <div className="sp-no-selection">
            <div className="sp-welcome-display">
              <div className="sp-chat-logo">💬</div>
              <h2>MatiMatch Messaging</h2>
              <p>Select a conversation to start chatting with service seekers.</p>
              <div className="sp-features-list">
                <div className="sp-feature-item">
                  <span className="sp-feature-icon">🔒</span>
                  <span>Secure messaging</span>
                </div>
                <div className="sp-feature-item">
                  <span className="sp-feature-icon">⚡</span>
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

export default ProviderMessagingInterface;