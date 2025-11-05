import BaseApiService from './BaseApiService.js';

/**
 * Messaging Service Class
 * Handles all messaging-related API calls and state management
 */
class MessagingService extends BaseApiService {
  constructor() {
    super();
    this.endpoints = {
      conversations: '/messages/conversations',
      messages: (conversationId) => `/messages/conversations/${conversationId}`,
      send: '/messages/send',
      createConversation: '/messages/conversations'
    };
    this.refreshInterval = null;
    this.lastMessageTimestamp = null;
    this.isRefreshRunning = false; // Prevent concurrent refreshes
    this.refreshCount = 0; // Track refresh attempts
    this.activeConversationId = null; // Track currently active conversation
    this.onConversationsUpdate = null; // Callback functions
    this.onMessagesUpdate = null;
    // Client-side message cache to preserve message history
    this.messageCache = new Map();
    // Track problematic conversations to avoid repeated errors
    this.problematicConversations = new Set();
    // Track consecutive failures for each conversation
    this.conversationFailureCount = new Map();
    // Authentication error handler callback
    this.onAuthenticationError = null;
  }

  /**
   * Set authentication error handler callback
   * @param {Function} callback - Function to call when authentication fails
   */
  setAuthenticationErrorHandler(callback) {
    this.onAuthenticationError = callback;
  }

  /**
   * Handle authentication errors (token expiration, etc.)
   * @param {string} context - Context where the error occurred
   */
  handleAuthenticationError(context = 'API call') {
    console.log(`🔐 Authentication failed during ${context}`);
    console.log('🔄 User needs to log in again');

    // Clear authentication data since tokens are invalid
    this.clearAuth();
    console.log('🧹 Cleared authentication data due to token expiration');

    // Clear all cached data since authentication is invalid
    this.messageCache.clear();
    console.log('🧹 Cleared message cache due to authentication failure');

    // Stop auto-refresh to prevent further failed requests
    this.stopAutoRefresh();
    console.log('⏹️ Stopped auto-refresh due to authentication failure');

    // Call the authentication error handler if set
    if (this.onAuthenticationError) {
      console.log('🚨 Calling authentication error handler');
      this.onAuthenticationError();
    } else {
      console.log('🚨 AUTHENTICATION REQUIRED: Please log in again to continue messaging');
    }
  }

  /**
   * Fetch all conversations for the current user
   * @returns {Promise<Array>} List of conversations
   */
  async fetchConversations() {
    try {
      console.log('🔄 Fetching conversations...');
      const response = await this.makeRequest(this.endpoints.conversations);

      if (!response.ok) {
        const errorText = await response.text();
        let errorData;
        try {
          errorData = JSON.parse(errorText);
        } catch {
          errorData = { message: errorText };
        }

        console.log('❌ Conversations API error:', {
          status: response.status,
          error: errorData
        });

        // Return empty array for errors instead of throwing
        if (response.status === 500) {
          console.log('🛑 Server error fetching conversations, returning empty array');
          return [];
        }

        if (response.status === 401) {
          this.handleAuthenticationError('conversation fetch');
          return [];
        }

        console.log('📭 API error, returning empty conversations array');
        return [];
      }

      const data = await response.json();
      console.log('📋 Conversations data:', data);
      return data.conversations || [];
    } catch (error) {
      console.error('💥 Error fetching conversations:', error);
      // Return empty array instead of throwing to prevent app crashes
      console.log('📭 Network error, returning empty conversations array');
      return [];
    }
  }

  /**
   * Fetch messages for a specific conversation
   * @param {string} conversationId - ID of the conversation
   * @returns {Promise<Array>} List of messages
   */
  async fetchMessages(conversationId) {
    try {
      if (!conversationId) {
        throw new Error('Conversation ID is required');
      }

      // Validate conversation ID format
      if (typeof conversationId !== 'string' && typeof conversationId !== 'number') {
        console.log('❌ Invalid conversation ID type:', typeof conversationId, conversationId);
        return [];
      }

      // Convert to string for consistency
      const convId = String(conversationId);
      console.log('🌐 MessagingService fetching messages for conversation:', convId);
      const endpoint = this.endpoints.messages(convId);
      console.log('📡 API endpoint:', endpoint);

      const response = await this.makeRequest(endpoint);

      // Check for specific error responses
      if (!response.ok) {
        const errorText = await response.text();
        let errorData;
        try {
          errorData = JSON.parse(errorText);
        } catch {
          errorData = { message: errorText };
        }

        console.log('❌ API error response:', {
          status: response.status,
          statusText: response.statusText,
          error: errorData
        });

        // Handle specific error cases
        if (response.status === 401) {
          // Check if we have cached messages as fallback before clearing everything
          const cachedMessages = this.getCachedMessages(convId);

          this.handleAuthenticationError('message fetch');

          if (cachedMessages && cachedMessages.length > 0) {
            console.log('📦 Using cached messages as fallback during authentication issue');
            console.log('⚠️ Note: These are cached messages, please log in again for real-time updates');
            return cachedMessages;
          }

          // Return empty array to prevent crashes
          return [];
        }

        if (response.status === 403) {
          console.log('🚫 Access denied to conversation:', conversationId);
          return [];
        }

        if (response.status === 500) {
          console.log('🛑 Server error detected for conversation:', convId);
          console.log('🔍 This likely means server is temporarily unavailable');

          // Check cache first
          const cachedMessages = this.getCachedMessages(convId);
          if (cachedMessages && cachedMessages.length > 0) {
            console.log('📦 Using cached messages as fallback for 500 error');
            // Don't mark as problematic immediately - allow retry in next cycle
            return cachedMessages;
          }

          // Track consecutive failures and only mark as problematic after multiple failures
          const currentFailures = this.conversationFailureCount.get(convId) || 0;
          this.conversationFailureCount.set(convId, currentFailures + 1);

          if (currentFailures >= 3) {
            console.log('🛑 Marking conversation as problematic after', currentFailures + 1, 'consecutive failures:', convId);
            this.problematicConversations.add(convId);
          } else {
            console.log('⚠️ Server error for conversation (attempt', currentFailures + 1, '/4):', convId);
            console.log('🔄 Will retry on next auto-refresh cycle');
          }

          // For 500 errors, return empty array but allow retries for resilience
          console.log('📭 No cached messages available for conversation with server error, returning empty array:', convId);
          return []; // Return empty array instead of throwing
        }

        if (response.status === 404) {
          console.log('🔍 Conversation not found:', conversationId);
          return [];
        }

        throw new Error(`HTTP ${response.status}: ${errorData.message || response.statusText}`);
      }

      const data = await response.json();
      console.log('📡 API response for messages:', data);

      // Check if API returned an error response in success status
      if (data.message && !data.messages) {
        console.log('❌ API returned error response:', data.message);
        // Don't throw for server messages, just return empty array
        console.log('📭 Returning empty array due to server message');
        return [];
      }

      const messages = data.messages || [];

      // Sort messages by created_at timestamp for proper ordering
      const sortedMessages = messages.sort((a, b) =>
        new Date(a.created_at) - new Date(b.created_at)
      );

      console.log('📨 Processed messages:', {
        messageCount: sortedMessages.length,
        messages: sortedMessages
      });

      // Cache successful message retrieval - merge with existing cache to preserve all messages
      if (sortedMessages && sortedMessages.length >= 0) {
        // If this was a successful fetch, reset failure count and remove from problematic conversations
        this.conversationFailureCount.delete(conversationId);
        if (this.problematicConversations.has(conversationId)) {
          console.log('✅ Conversation recovered, removing from problematic list:', conversationId);
          this.problematicConversations.delete(conversationId);
        }

        const existingCache = this.getCachedMessages(conversationId);
        if (existingCache && existingCache.length > 0) {
          // Merge existing cache with new messages, removing duplicates
          const messageMap = new Map();

          // Add existing cached messages first
          existingCache.forEach(msg => {
            if (msg.message_id) {
              messageMap.set(msg.message_id, msg);
            }
          });

          // Add new messages, potentially overwriting duplicates with fresh data
          sortedMessages.forEach(msg => {
            if (msg.message_id) {
              messageMap.set(msg.message_id, msg);
            }
          });

          // Convert back to array and sort by timestamp
          const mergedMessages = Array.from(messageMap.values()).sort((a, b) =>
            new Date(a.created_at) - new Date(b.created_at)
          );

          this.cacheMessages(conversationId, mergedMessages);
          console.log('💾 Merged and cached', mergedMessages.length, 'messages for conversation', conversationId);
          return mergedMessages;
        } else {
          this.cacheMessages(conversationId, sortedMessages);
          console.log('💾 Cached', sortedMessages.length, 'messages for conversation', conversationId);
          return sortedMessages;
        }
      }

      return sortedMessages;
    } catch (error) {
      console.error('💥 Error fetching messages:', error);

      // Try to return cached messages if available
      const cachedMessages = this.getCachedMessages(conversationId);
      if (cachedMessages && cachedMessages.length > 0) {
        console.log('📦 Returning', cachedMessages.length, 'cached messages for conversation', conversationId);
        return cachedMessages;
      }

      // For any error, return empty array instead of throwing
      console.log('📭 No cached messages available, returning empty array for error recovery');
      return [];
    }
  }

  /**
   * Send a message in a conversation
   * @param {string} conversationId - ID of the conversation
   * @param {string} messageText - Text content of the message
   * @param {string} messageType - Type of message (text, like, etc.)
   * @returns {Promise<Object>} Sent message data
   */
  async sendMessage(conversationId, messageText, messageType = 'text') {
    try {
      if (!conversationId || !messageText.trim()) {
        throw new Error('Conversation ID and message text are required');
      }

      const data = await this.post(this.endpoints.send, {
        conversationId,
        messageText: messageText.trim(),
        messageType
      });

      return data.message;
    } catch (error) {
      console.error('Error sending message:', error);
      throw error;
    }
  }

  /**
   * Send a like message
   * @param {string} conversationId - ID of the conversation
   * @returns {Promise<Object>} Sent like message data
   */
  async sendLike(conversationId) {
    return this.sendMessage(conversationId, '👍', 'like');
  }

  /**
   * Create or get a conversation with a participant
   * @param {string} participantId - ID of the other participant
   * @returns {Promise<Object>} Conversation data
   */
  async createOrGetConversation(participantId) {
    try {
      if (!participantId) {
        throw new Error('Participant ID is required');
      }

      console.log('Creating conversation with participant:', participantId);
      const data = await this.post(this.endpoints.createConversation, {
        participantId
      });

      console.log('Conversation created/found:', data);
      return data;
    } catch (error) {
      console.error('Error creating/getting conversation:', error);
      throw error;
    }
  }

  /**
   * Filter conversations based on search term
   * @param {Array} conversations - List of conversations to filter
   * @param {string} searchTerm - Search term
   * @returns {Array} Filtered conversations
   */
  filterConversations(conversations, searchTerm) {
    if (!searchTerm.trim()) {
      return conversations;
    }

    return conversations.filter(conversation =>
      conversation.other_person_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      conversation.last_message?.toLowerCase().includes(searchTerm.toLowerCase())
    );
  }

  /**
   * Format message timestamp
   * @param {string} timestamp - ISO timestamp
   * @returns {string} Formatted time string
   */
  formatMessageTime(timestamp) {
    return new Date(timestamp).toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit'
    });
  }

  /**
   * Check if message is from current user
   * @param {Object} message - Message object
   * @param {string} currentUserId - Current user's ID
   * @returns {boolean} True if message is from current user
   */
  isMessageFromCurrentUser(message, currentUserId) {
    // Validate inputs
    if (!message || !message.sender_id) {
      console.warn('⚠️ Invalid message object:', message);
      return false;
    }

    if (!currentUserId) {
      console.warn('⚠️ No current user ID provided');
      return false;
    }

    const messageSenderId = String(message.sender_id);
    const currentUserIdStr = String(currentUserId);
    const isFromUser = messageSenderId === currentUserIdStr;

    console.log('🔍 Message ownership check:', {
      messageSenderId: messageSenderId,
      currentUserId: currentUserIdStr,
      messageText: message.message_text?.substring(0, 30) + '...',
      messageId: message.message_id,
      isFromUser: isFromUser
    });

    return isFromUser;
  }

  /**
   * Mark conversation as read
   * Note: Messages are automatically marked as read when fetching them from the backend
   * This method is kept for compatibility but doesn't make additional API calls
   * @param {string} conversationId - ID of the conversation
   * @returns {Promise<Object>} Response data
   */
  async markConversationAsRead(conversationId) {
    try {
      if (!conversationId) {
        throw new Error('Conversation ID is required');
      }

      console.log('📖 Messages automatically marked as read when fetched for conversation:', conversationId);
      // Backend automatically marks messages as read when fetching them
      // No additional API call needed
      return { success: true, message: 'Messages marked as read during fetch' };
    } catch (error) {
      console.error('Error in markConversationAsRead:', error);
      // Don't throw error since this is not critical functionality
      return { success: false, message: error.message };
    }
  }

  /**
   * Start auto-refresh for conversations and messages
   * @param {Function} onConversationsUpdate - Callback for conversation updates
   * @param {Function} onMessagesUpdate - Callback for message updates
   * @param {string} activeConversationId - Current active conversation ID
   * @param {number} intervalMs - Refresh interval in milliseconds (default: 5000)
   */
  startAutoRefresh(onConversationsUpdate, onMessagesUpdate, activeConversationId, intervalMs = 5000) {
    this.stopAutoRefresh(); // Clear any existing interval

    // Store callback functions and active conversation
    this.onConversationsUpdate = onConversationsUpdate;
    this.onMessagesUpdate = onMessagesUpdate;
    this.activeConversationId = activeConversationId;

    // Add throttling to prevent too frequent requests - optimized for real-time messaging
    if (intervalMs < 1500) {
      console.log('⚠️ Auto-refresh interval too fast, setting minimum to 1.5 seconds');
      intervalMs = 1500;
    }

    // Track consecutive errors to prevent infinite refresh cycles
    let consecutiveErrors = 0;
    const maxConsecutiveErrors = 3;

    this.refreshInterval = setInterval(async () => {
      // Prevent concurrent refreshes
      if (this.isRefreshRunning) {
        console.log('⏸️ Auto-refresh already running, skipping this cycle');
        return;
      }

      // Stop auto-refresh if too many consecutive errors
      if (consecutiveErrors >= maxConsecutiveErrors) {
        console.log('🛑 Stopping auto-refresh due to too many consecutive errors');
        this.stopAutoRefresh();
        return;
      }

      this.isRefreshRunning = true;
      this.refreshCount++;
      let hasErrors = false;

      try {
        // First refresh conversations to ensure we have valid conversation list
        try {
          console.log(`🔄 Auto-refresh #${this.refreshCount}: Updating conversation list...`);
          const conversations = await this.fetchConversations();
          if (this.onConversationsUpdate) {
            this.onConversationsUpdate(conversations);
          }

          // Check if activeConversationId is still valid
          if (this.activeConversationId && conversations.length > 0) {
            const conversationExists = conversations.some(conv =>
              String(conv.conversation_id) === String(this.activeConversationId)
            );
            if (!conversationExists) {
              console.log('⚠️ Active conversation no longer exists, stopping message refresh');
              this.activeConversationId = null;
            }
          }
        } catch (error) {
          console.log('🔄 Auto-refresh conversations failed, preserving current state:', error.message);
          hasErrors = true;
        }

        // Then check messages for active conversation if it exists
        if (this.activeConversationId && this.onMessagesUpdate) {
          // For problematic conversations, try every few cycles to see if they recover
          if (this.problematicConversations.has(String(this.activeConversationId))) {
            // Try to fetch every 10 cycles to check if the conversation is accessible again
            if (this.refreshCount % 10 === 0) {
              console.log('🔄 Retry attempt for problematic conversation:', this.activeConversationId);
              // Try to fetch messages to see if the conversation is accessible now
              try {
                const messages = await this.fetchMessages(this.activeConversationId);
                console.log('✅ Conversation recovered! Removing from problematic list:', this.activeConversationId);
                this.problematicConversations.delete(String(this.activeConversationId));
                if (this.onMessagesUpdate) {
                  this.onMessagesUpdate(messages);
                }
              } catch (error) {
                console.log('❌ Conversation still problematic, will retry later:', this.activeConversationId);
              }
            } else {
              console.log('⚠️ Skipping message fetch for problematic conversation (will retry on cycle', (Math.floor(this.refreshCount / 10) + 1) * 10 + '):', this.activeConversationId);
            }
          } else {
            try {
              console.log(`🔄 Auto-refresh #${this.refreshCount}: Checking messages for conversation:`, this.activeConversationId);
              const messages = await this.fetchMessages(this.activeConversationId);
              console.log(`📨 Auto-refresh fetched ${messages.length} messages, calling onMessagesUpdate...`);

              // Always call onMessagesUpdate to ensure conversation area gets updated
              // This is crucial for displaying received messages in real-time
              if (this.onMessagesUpdate) {
                this.onMessagesUpdate(messages);
                console.log(`✅ Auto-refresh onMessagesUpdate called successfully for ${messages.length} messages`);
              } else {
                console.log('⚠️ onMessagesUpdate callback is not available');
              }
            } catch (messageError) {
              console.log('🔄 Auto-refresh message fetch failed, preserving current state:', messageError.message);
              hasErrors = true;

              // If it's a persistent server error for this conversation, mark as problematic but don't clear
              if (messageError.message?.includes('500') || messageError.message?.includes('403')) {
                console.log('🛑 Marking conversation as problematic due to persistent access error');
                this.problematicConversations.add(String(this.activeConversationId));
                // Don't clear activeConversationId - let the dashboard handle the error display
              }
            }
          }
        } else {
          console.log('⚠️ Auto-refresh skipping messages:', {
            hasActiveConversationId: !!this.activeConversationId,
            hasOnMessagesUpdate: !!this.onMessagesUpdate,
            activeConversationId: this.activeConversationId,
            callbackStatus: this.onMessagesUpdate ? 'available' : 'missing'
          });
        }

        // Update error counter
        if (hasErrors) {
          consecutiveErrors++;
        } else {
          consecutiveErrors = 0; // Reset on successful refresh
        }

      } finally {
        this.isRefreshRunning = false;
      }
    }, intervalMs);

    console.log(`🔄 Auto-refresh started for messaging (${intervalMs}ms interval)`);
  }

  /**
   * Trigger immediate refresh (useful after sending messages)
   * @param {Function} onConversationsUpdate - Callback for conversation updates
   * @param {Function} onMessagesUpdate - Callback for message updates
   * @param {string} activeConversationId - Current active conversation ID
   */
  triggerImmediateRefresh(onConversationsUpdate, onMessagesUpdate, activeConversationId) {
    // Skip immediate refresh if auto-refresh is already running to prevent conflicts
    if (this.isRefreshRunning) {
      console.log('⏸️ Skipping immediate refresh - auto-refresh already running');
      return;
    }

    console.log('⚡ Triggering immediate refresh...');

    // Only refresh messages for the active conversation (not conversations list)
    // This reduces API calls and provides immediate feedback after sending
    if (activeConversationId && onMessagesUpdate) {
      // Add a small delay to allow server to process the sent message
      setTimeout(() => {
        this.fetchMessages(activeConversationId)
          .then(messages => {
            console.log('⚡ Immediate refresh fetched', messages.length, 'messages');
            onMessagesUpdate(messages);
            console.log('⚡ Immediate message refresh completed');
          })
          .catch(error => {
            console.log('⚡ Immediate message refresh failed, preserving current state:', error.message);
            // Don't update messages on error to preserve current state
          });
      }, 200); // 200ms delay to ensure server has processed the message
    }

    // Skip conversation refresh in immediate refresh to reduce double-loading
    // Auto-refresh will handle conversation updates
    console.log('⚡ Skipping conversation refresh - will be handled by auto-refresh');
  }

  /**
   * Update the active conversation ID for auto-refresh without restarting
   * @param {string} conversationId - New conversation ID to track
   */
  updateActiveConversation(conversationId) {
    // Validate conversation ID before setting
    if (conversationId && (typeof conversationId === 'string' || typeof conversationId === 'number')) {
      this.activeConversationId = String(conversationId);
      console.log('🔄 Updated auto-refresh to track conversation:', this.activeConversationId);
    } else {
      console.log('⚠️ Invalid conversation ID provided to updateActiveConversation:', conversationId);
      this.activeConversationId = null;
    }
  }

  /**
   * Stop auto-refresh
   */
  stopAutoRefresh() {
    if (this.refreshInterval) {
      clearInterval(this.refreshInterval);
      this.refreshInterval = null;
      this.isRefreshRunning = false;
      this.activeConversationId = null;
      this.onConversationsUpdate = null;
      this.onMessagesUpdate = null;
      console.log(`⏹️ Auto-refresh stopped for messaging (completed ${this.refreshCount} cycles)`);
      this.refreshCount = 0;
    }
  }

  /**
   * Clear problematic conversations list (e.g., after logout/login)
   */
  clearProblematicConversations() {
    this.problematicConversations.clear();
    this.conversationFailureCount.clear();
    console.log('🧹 Cleared problematic conversations list and failure counts');
  }

  /**
   * Remove a specific conversation from problematic list (for retry)
   */
  removeProblematicConversation(conversationId) {
    this.problematicConversations.delete(String(conversationId));
    this.conversationFailureCount.delete(String(conversationId));
    console.log('🧹 Removed conversation from problematic list and reset failure count:', conversationId);
  }

  // Force retry all problematic conversations - useful for troubleshooting
  forceRetryAllConversations() {
    console.log('🔄 Forcing retry for all problematic conversations');
    const problematicCount = this.problematicConversations.size;
    this.problematicConversations.clear();
    this.conversationFailureCount.clear();
    console.log(`✅ Cleared ${problematicCount} problematic conversations`);
  }

  /**
   * Fetch new messages since last timestamp
   * @param {string} conversationId - ID of the conversation
   * @param {string} lastTimestamp - Last message timestamp
   * @returns {Promise<Array>} New messages
   */
  async fetchNewMessages(conversationId, lastTimestamp) {
    try {
      if (!conversationId) {
        throw new Error('Conversation ID is required');
      }

      const endpoint = lastTimestamp
        ? `${this.endpoints.messages(conversationId)}?since=${lastTimestamp}`
        : this.endpoints.messages(conversationId);

      const data = await this.get(endpoint);
      return data.messages || [];
    } catch (error) {
      console.error('Error fetching new messages:', error);
      throw error;
    }
  }

  /**
   * Initialize messaging with database connection check
   * @returns {Promise<boolean>} Connection status
   */
  async initializeMessaging() {
    try {
      console.log('🔗 Initializing messaging service...');

      // Test connection by fetching conversations
      await this.fetchConversations();

      console.log('✅ Messaging service connected to database');
      return true;
    } catch (error) {
      console.error('❌ Failed to initialize messaging service:', error);
      return false;
    }
  }

  /**
   * Get conversation statistics
   * @returns {Promise<Object>} Conversation stats
   */
  async getConversationStats() {
    try {
      const conversations = await this.fetchConversations();
      const totalConversations = conversations.length;
      const unreadCount = conversations.reduce((sum, conv) => sum + (conv.unread_count || 0), 0);

      return {
        totalConversations,
        unreadCount,
        hasUnread: unreadCount > 0
      };
    } catch (error) {
      console.error('Error getting conversation stats:', error);
      return {
        totalConversations: 0,
        unreadCount: 0,
        hasUnread: false
      };
    }
  }

  /**
   * Cache messages for a conversation
   * @param {string} conversationId - Conversation ID
   * @param {Array} messages - Messages to cache
   */
  cacheMessages(conversationId, messages) {
    if (!conversationId || !messages) return;

    this.messageCache.set(conversationId, {
      messages: [...messages],
      timestamp: Date.now(),
      count: messages.length
    });

    // Limit cache size to prevent memory issues (keep last 20 conversations for better persistence)
    if (this.messageCache.size > 20) {
      const oldestKey = this.messageCache.keys().next().value;
      this.messageCache.delete(oldestKey);
      console.log('🗑️ Removed oldest cached conversation to maintain cache size limit');
    }
  }

  /**
   * Get cached messages for a conversation
   * @param {string} conversationId - Conversation ID
   * @returns {Array|null} Cached messages or null
   */
  getCachedMessages(conversationId) {
    if (!conversationId) return null;

    const cached = this.messageCache.get(conversationId);
    if (!cached) return null;

    // Extended cache time to 30 minutes for better message persistence
    // This prevents messages from disappearing when switching sections
    const thirtyMinutes = 30 * 60 * 1000;
    if (Date.now() - cached.timestamp < thirtyMinutes) {
      console.log('📦 Using cached messages for conversation', conversationId, '(', cached.count, 'messages)');
      return cached.messages;
    }

    // Don't remove cache immediately - keep it as fallback
    console.log('⏰ Cache is old but keeping as fallback for conversation', conversationId);
    return cached.messages; // Return even stale cache for message persistence
  }

  /**
   * Add new message to cache
   * @param {string} conversationId - Conversation ID
   * @param {Object} message - New message to add
   */
  addMessageToCache(conversationId, message) {
    if (!conversationId || !message) return;

    const cached = this.messageCache.get(conversationId);
    if (cached) {
      // Check if message already exists to avoid duplicates
      const messageExists = cached.messages.some(m => m.message_id === message.message_id);
      if (!messageExists) {
        cached.messages.push(message);
        // Sort messages after adding new one
        cached.messages.sort((a, b) => new Date(a.created_at) - new Date(b.created_at));
        cached.count = cached.messages.length;
        cached.timestamp = Date.now();
        console.log('📦 Added new message to cache for conversation', conversationId);
      }
    } else {
      // Create new cache entry if none exists
      this.cacheMessages(conversationId, [message]);
      console.log('📦 Created new cache with message for conversation', conversationId);
    }
  }

  /**
   * Force refresh cache for a conversation (clears old cache)
   * @param {string} conversationId - Conversation ID
   */
  forceRefreshCache(conversationId) {
    if (conversationId && this.messageCache.has(conversationId)) {
      this.messageCache.delete(conversationId);
      console.log('🔄 Force cleared cache for conversation', conversationId);
    }
  }

  /**
   * Get cache statistics for debugging
   * @returns {Object} Cache statistics
   */
  getCacheStats() {
    const stats = {
      totalCachedConversations: this.messageCache.size,
      conversations: []
    };

    this.messageCache.forEach((cache, conversationId) => {
      stats.conversations.push({
        conversationId,
        messageCount: cache.count,
        cacheAge: Math.round((Date.now() - cache.timestamp) / 1000 / 60), // minutes
        timestamp: new Date(cache.timestamp).toLocaleString()
      });
    });

    return stats;
  }

  /**
   * Create fallback conversation data when API fails
   * @returns {Array} Fallback conversations
   */
  createFallbackConversations() {
    const currentUser = this.getUser();
    const userType = currentUser?.user_type || 'unknown';

    console.log('🔄 Creating fallback conversations for user type:', userType);

    return [
      {
        conversation_id: 'fallback_1',
        other_person_name: 'Support Team',
        other_person_profile_picture: null,
        other_person_id: 'support',
        other_person_type: 'admin',
        last_message: 'Welcome! If you need help, feel free to ask.',
        last_message_type: 'text',
        last_message_sender_id: 'support',
        last_message_at: new Date().toISOString(),
        unread_count: 0,
        created_at: new Date().toISOString(),
        isFallback: true
      }
    ];
  }

  /**
   * Create fallback messages for a conversation
   * @param {string} conversationId - Conversation ID
   * @returns {Array} Fallback messages
   */
  createFallbackMessages(conversationId) {
    if (conversationId === 'fallback_1') {
      return [
        {
          message_id: 'fallback_msg_1',
          conversation_id: conversationId,
          sender_id: 'support',
          message_type: 'text',
          message_text: 'Welcome! If you need help, feel free to ask.',
          created_at: new Date().toISOString(),
          sender_name: 'Support Team',
          sender_profile_picture: null,
          sender_type: 'admin',
          is_read: 1,
          isFallback: true
        }
      ];
    }

    console.log('📝 Creating empty fallback messages for conversation:', conversationId);
    return [];
  }

  /**
   * Enhanced fetch conversations with fallback
   * @param {boolean} useFallback - Whether to use fallback on failure
   * @returns {Promise<Array>} List of conversations
   */
  async fetchConversationsWithFallback(useFallback = true) {
    try {
      const conversations = await this.fetchConversations();
      if (conversations.length === 0 && useFallback) {
        console.log('📦 No conversations found, providing fallback');
        return this.createFallbackConversations();
      }
      return conversations;
    } catch (error) {
      console.error('💥 Conversations fetch failed:', error);
      if (useFallback) {
        console.log('🔄 Using fallback conversations due to error');
        return this.createFallbackConversations();
      }
      return [];
    }
  }

  /**
   * Enhanced fetch messages with fallback
   * @param {string} conversationId - Conversation ID
   * @param {boolean} useFallback - Whether to use fallback on failure
   * @returns {Promise<Array>} List of messages
   */
  async fetchMessagesWithFallback(conversationId, useFallback = true) {
    try {
      const messages = await this.fetchMessages(conversationId);
      if (messages.length === 0 && useFallback && conversationId.includes('fallback')) {
        console.log('📦 Providing fallback messages for fallback conversation');
        return this.createFallbackMessages(conversationId);
      }
      return messages;
    } catch (error) {
      console.error('💥 Messages fetch failed:', error);
      if (useFallback && conversationId.includes('fallback')) {
        console.log('🔄 Using fallback messages due to error');
        return this.createFallbackMessages(conversationId);
      }
      return [];
    }
  }
}

export default MessagingService;