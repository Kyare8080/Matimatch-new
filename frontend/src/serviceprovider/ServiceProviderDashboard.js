import React, { useState, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import "./ServiceProviderDashboard.css";
import matimatchLogo from "../assets/images/matimatch_logo_v1-removebg-preview.png";

// Components
import ProfileEdit from "../components/ProfileEdit";
import SkillsPreferences from "../components/SkillsPreferences";
import LogoutConfirmation from "../components/LogoutConfirmation";
import DocumentUpload from "../components/DocumentUpload";
import JobPostings from "./JobPostings";
import Applicants from "./Applicants";
import MyApplications from "./MyApplications";
import ProviderBrowseServices from "./ProviderBrowseServices";
import ProviderFavoriteServices from "./ProviderFavoriteServices";

// Services (OOP Architecture)
import DashboardDataService from "../components/DashboardDataService";
import MessagingService from "../components/MessagingService";
import ServiceProviderService from "./ServiceProviderService";
import MessageErrorHandler from "./MessageErrorHandler";
import MessageDisplayManager from "./MessageDisplayManager";
import DebugManager from "./DebugManager";
import BanMonitorService from "../services/BanMonitorService";

// Page Components (to be extracted)
import ProviderDashboardOverview from "./ProviderDashboardOverview";
import ProviderMessagingInterface from "./ProviderMessagingInterface";
import ProviderAppointmentsPage from "./ProviderAppointmentsPage";
import ProviderReviewsPage from "./ProviderReviewsPage";
import ProviderNotificationPage from "./ProviderNotificationPage";
import ProviderProfilePage from "./ProviderProfilePage";

/**
 * Service Provider Dashboard - Main Component
 * Refactored using OOP principles with service classes
 */
export default function ServiceProviderDashboard() {
  // Initialize services
  const [dashboardService] = useState(() => new DashboardDataService());
  const [messagingService] = useState(() => new MessagingService());
  const [providerService] = useState(() => new ServiceProviderService());
  const [messageErrorHandler] = useState(() => new MessageErrorHandler());
  const [messageDisplayManager] = useState(() => new MessageDisplayManager());
  const [debugManager] = useState(() => new DebugManager());
  const [banMonitorService] = useState(() => new BanMonitorService());

  // Navigation and UI state
  const [activePage, setActivePage] = useState("dashboard");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);

  // User and data state
  const [user, setUser] = useState(null);
  const [dashboardData, setDashboardData] = useState({
    totalBookings: 0,
    rating: 0,
    revenue: 0,
    activeListings: 0,
    listings: [],
    appointments: [],
    reviews: [],
    messages: [],
    notifications: []
  });

  // Component modal state
  const [showProfileEdit, setShowProfileEdit] = useState(false);
  const [showSkillsPreferences, setShowSkillsPreferences] = useState(false);
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const [showDocumentUpload, setShowDocumentUpload] = useState(false);
  const [showProfilePopup, setShowProfilePopup] = useState(false);

  // Messaging state
  const [conversations, setConversations] = useState([]);
  const [filteredConversations, setFilteredConversations] = useState([]);
  const [selectedConversation, setSelectedConversation] = useState(null);
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [isLoadingConversations, setIsLoadingConversations] = useState(false);
  const [isLoadingMessages, setIsLoadingMessages] = useState(false);
  const [isSendingMessage, setIsSendingMessage] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [newMessageIndicator, setNewMessageIndicator] = useState(false);
  const [jobPostContext, setJobPostContext] = useState(null);

  const navigate = useNavigate();
  const location = useLocation();

  const navigationItems = [
    { id: "dashboard", label: "Dashboard", icon: "📊" },
    { id: "browse-jobs", label: "Browse Services", icon: "🔍" },
    { id: "appointments", label: "Appointments", icon: "📅" },
    { id: "listings", label: "My Listings", icon: "📋" },
    { id: "myapplications", label: "My Applications", icon: "📤" },
    { id: "applicants", label: "Applicants", icon: "📥" },
    { id: "favorite-services", label: "Favorites", icon: "💙" },
    { id: "messages", label: "Messages", icon: "💬" },
    { id: "reviews", label: "Reviews", icon: "⭐" }
  ];

  // Close profile popup when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (showProfilePopup && !event.target.closest('.sp-profile-popup') && !event.target.closest('.profile-btn')) {
        setShowProfilePopup(false);
      }
    };

    if (showProfilePopup) {
      document.addEventListener('mousedown', handleClickOutside);
      return () => document.removeEventListener('mousedown', handleClickOutside);
    }
  }, [showProfilePopup]);

  // Initialize dashboard data
  useEffect(() => {
    const initializeDashboard = async () => {
      setIsLoading(true);
      try {
        const userData = await dashboardService.initializeDashboard();
        setUser(userData);

        // Start ban monitoring for this user
        console.log('🔍 ServiceProviderDashboard: Starting ban monitoring for user:', userData.user_id);
        banMonitorService.startMonitoring(forceLogoutDueToBan, userData);

        // Use mock data for now (replace with real API calls later)
        const mockData = providerService.createMockProviderData();

        // Fetch real notifications and merge with mock data
        try {
          if (dashboardService && typeof dashboardService.fetchNotifications === 'function') {
            const realNotifications = await dashboardService.fetchNotifications();
            mockData.notifications = realNotifications || [];
          }
        } catch (notificationError) {
          console.error('Error fetching real notifications:', notificationError);
          // Keep empty notifications array from mock data
        }

        setDashboardData(mockData);

      } catch (error) {
        dashboardService.handleError(error, setError);
        if (error.message === 'No authentication token found') {
          navigate('/login');
        }
      } finally {
        setIsLoading(false);
      }
    };

    initializeDashboard();

    // Cleanup ban monitoring when component unmounts
    return () => {
      console.log('🧹 ServiceProviderDashboard: Cleaning up ban monitoring');
      banMonitorService.stopMonitoring();
    };
  }, [navigate, dashboardService, providerService]);

  // Handle navigation from Browse Services (messages button)
  useEffect(() => {
    if (location.state?.activeSection) {
      console.log('📨 Navigation state detected:', location.state);

      // Set active page to messages
      setActivePage(location.state.activeSection);

      // If there's a conversation ID, we'll need to wait for conversations to load
      // and then select that conversation
      if (location.state.conversationId) {
        console.log('🔄 Will select conversation:', location.state.conversationId);
        // Store the conversation ID temporarily
        sessionStorage.setItem('pendingConversationId', location.state.conversationId);
      }

      // Clear the location state to prevent re-triggering
      navigate(location.pathname, { replace: true, state: {} });
    }
  }, [location.state, navigate, location.pathname]);

  // Auto-refresh notifications every 30 seconds
  useEffect(() => {
    const refreshNotifications = async () => {
      try {
        if (dashboardService && typeof dashboardService.fetchNotifications === 'function') {
          const realNotifications = await dashboardService.fetchNotifications();
          setDashboardData(prev => ({
            ...prev,
            notifications: realNotifications || []
          }));
        }
      } catch (error) {
        console.error('Error refreshing notifications:', error);
      }
    };

    // Initial fetch
    refreshNotifications();

    // Set up interval for periodic refresh (every 5 seconds for real-time feel)
    const notificationInterval = setInterval(refreshNotifications, 5000); // 5 seconds

    return () => {
      clearInterval(notificationInterval);
    };
  }, [dashboardService]);

  // Refresh notifications when user returns to the tab/window
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (!document.hidden) {
        // User returned to tab, refresh notifications immediately
        console.log('🔄 User returned to tab, refreshing notifications...');
        if (dashboardService && typeof dashboardService.fetchNotifications === 'function') {
          dashboardService.fetchNotifications()
            .then(realNotifications => {
              setDashboardData(prev => ({
                ...prev,
                notifications: realNotifications || []
              }));
            })
            .catch(error => console.error('Error refreshing notifications on focus:', error));
        }
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('focus', handleVisibilityChange);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('focus', handleVisibilityChange);
    };
  }, [dashboardService]);

  // Add keyboard shortcut for manual notification refresh (F5 key)
  useEffect(() => {
    const handleKeyPress = (event) => {
      if (event.key === 'F5' || (event.ctrlKey && event.key === 'r')) {
        event.preventDefault();
        console.log('🔄 Keyboard shortcut triggered, refreshing notifications...');
        if (dashboardService && typeof dashboardService.fetchNotifications === 'function') {
          dashboardService.fetchNotifications()
            .then(realNotifications => {
              setDashboardData(prev => ({
                ...prev,
                notifications: realNotifications || []
              }));
              console.log('✅ Notifications refreshed via keyboard shortcut');
            })
            .catch(error => console.error('Error in keyboard notification refresh:', error));
        }
      }
    };

    window.addEventListener('keydown', handleKeyPress);
    return () => window.removeEventListener('keydown', handleKeyPress);
  }, [dashboardService]);

  // Load conversations when messages page is accessed - auto-refresh starts only after conversation selection
  useEffect(() => {
    if (activePage === 'messages') {
      // Initialize messaging and fetch conversations
      const initializeMessaging = async () => {
        try {
          // Clear any previous conversation state
          setSelectedConversation(null);
          setMessages([]);
          setError('');

          const isConnected = await messagingService.initializeMessaging();
          if (isConnected) {
            await fetchConversations();
            // Note: Auto-refresh will be started in fetchConversations when a conversation is selected
          }
        } catch (error) {
          console.error('Failed to initialize messaging:', error);
          setError('Failed to connect to messaging service. Please refresh the page.');
        }
      };

      initializeMessaging();
    } else {
      // Stop auto-refresh when leaving messages page
      messagingService.stopAutoRefresh();
    }

    // Cleanup on unmount
    return () => {
      messagingService.stopAutoRefresh();
    };
  }, [activePage]);

  // Refresh messages when switching to messages page with selected conversation
  useEffect(() => {
    if (activePage === 'messages' && selectedConversation) {
      console.log('🔄 PROVIDER: Messages page activated, ensuring messages are loaded for conversation:', selectedConversation.conversation_id);

      // Ensure auto-refresh is tracking the correct conversation
      messagingService.updateActiveConversation(selectedConversation.conversation_id);
      console.log('🔧 PROVIDER: Updated auto-refresh to track conversation on page switch:', selectedConversation.conversation_id);

      // Always fetch messages to ensure they're displayed
      const refreshTimer = setTimeout(() => {
        console.log('📨 PROVIDER: Fetching messages after section switch to ensure persistence');
        fetchMessages(selectedConversation.conversation_id, false);
      }, 100);
      return () => clearTimeout(refreshTimer);
    }
  }, [activePage, selectedConversation?.conversation_id]);

  // Messaging functions
  const fetchConversations = async () => {
    setIsLoadingConversations(true);
    try {
      const conversationsData = await messagingService.fetchConversations();
      setConversations(conversationsData);
      setFilteredConversations(conversationsData);

      // Check if there's a pending conversation to select (from Browse Services navigation)
      const pendingConversationId = sessionStorage.getItem('pendingConversationId');
      if (pendingConversationId) {
        console.log('🎯 Found pending conversation to select:', pendingConversationId);
        const targetConversation = conversationsData.find(
          conv => String(conv.conversation_id) === String(pendingConversationId)
        );

        if (targetConversation) {
          console.log('✅ Selecting target conversation:', targetConversation);
          selectConversation(targetConversation);
        } else {
          console.log('⚠️ Target conversation not found, selecting first available');
          if (conversationsData.length > 0 && conversationsData[0].conversation_id) {
            selectConversation(conversationsData[0]);
          }
        }

        // Clear the pending conversation
        sessionStorage.removeItem('pendingConversationId');
        return;
      }

      // Handle conversation selection logic
      if (conversationsData.length > 0) {
        // Check if current selected conversation is still valid
        const isCurrentConversationValid = selectedConversation &&
          conversationsData.some(conv => conv.conversation_id === selectedConversation.conversation_id);

        if (!isCurrentConversationValid) {
          // Check if we actually have a valid conversation to select
          if (conversationsData[0] && conversationsData[0].conversation_id) {
            console.log('📋 Provider auto-selecting most recent valid conversation:', conversationsData[0].conversation_id);
            selectConversation(conversationsData[0]);
          } else {
            console.log('⚠️ No valid conversation to auto-select from:', conversationsData);
            setSelectedConversation(null);
            setMessages([]);
          }
        } else {
          console.log('✅ Current conversation still valid:', selectedConversation.conversation_id);
        }
      } else {
        console.log('📭 No conversations found for user, clearing selected conversation');
        setSelectedConversation(null);
        setMessages([]);
        setError('');
        // Stop auto-refresh since there are no conversations
        messagingService.stopAutoRefresh();
      }
    } catch (error) {
      console.log('❌ Error fetching conversations:', error);
      // MessagingService now handles errors gracefully, so just ensure clean state
      setConversations([]);
      setFilteredConversations([]);
      setSelectedConversation(null);
      setMessages([]);
    } finally {
      setIsLoadingConversations(false);
    }
  };

  const fetchMessages = async (conversationId, preserveExisting = false) => {
    if (!conversationId) {
      console.log('❌ No conversation ID provided to fetchMessages');
      return;
    }

    console.log('🔄 PROVIDER: Fetching messages for conversation:', conversationId, 'preserveExisting:', preserveExisting);
    setIsLoadingMessages(true);
    if (!preserveExisting) {
      setError(''); // Clear previous errors only when doing fresh fetch
    }

    try {
      const messagesData = await messagingService.fetchMessages(conversationId);
      console.log('📨 PROVIDER: Successfully received messages:', {
        conversationId,
        messageCount: messagesData?.length || 0,
        messages: messagesData
      });

      // MessagingService now handles errors gracefully and returns empty arrays when needed
      if (messagesData && Array.isArray(messagesData)) {
        if (messagesData.length > 0) {
          if (preserveExisting) {
            // Merge new messages with existing ones, avoiding duplicates
            setMessages(prevMessages => {
              const existingIds = new Set(prevMessages.map(msg => msg.message_id));
              const newMessages = messagesData.filter(msg => !existingIds.has(msg.message_id));

              if (newMessages.length > 0) {
                console.log('✅ Merging new messages:', newMessages.length);
                return [...prevMessages, ...newMessages].sort((a, b) =>
                  new Date(a.created_at) - new Date(b.created_at)
                );
              } else {
                console.log('✅ No new messages to merge');
                return prevMessages;
              }
            });
          } else {
            // Sort messages by timestamp to ensure proper order
            const sortedMessages = messagesData.sort((a, b) =>
              new Date(a.created_at) - new Date(b.created_at)
            );
            setMessages(sortedMessages);
            console.log('✅ PROVIDER: Messages loaded and sorted successfully:', sortedMessages.length);
          }
        } else {
          // Empty array returned - handle based on preserveExisting flag
          if (preserveExisting) {
            console.log('📭 PROVIDER: No new messages found, preserving existing messages');
            // Don't clear existing messages when preserveExisting is true
          } else {
            console.log('📭 PROVIDER: No messages in conversation, setting empty array');
            setMessages([]);
          }
        }
      } else {
        // Invalid response format
        if (preserveExisting) {
          console.log('⚠️ PROVIDER: Invalid messages response format, preserving existing messages');
          // Don't clear existing messages when preserveExisting is true
        } else {
          console.log('⚠️ PROVIDER: Invalid messages response format, setting empty array');
          setMessages([]);
        }
      }
    } catch (error) {
      console.error('❌ Provider error fetching messages:', error);

      // Handle specific error types from MessagingService
      if (error.message?.includes('Server error accessing conversation')) {
        console.log('🚫 PROVIDER: Conversation access error detected');
        // Don't clear messages when preserveExisting is true
        if (!preserveExisting) {
          setMessages([]);
        }
        setError('Unable to load messages for this conversation. This may be a temporary server issue. Try refreshing the page or selecting another conversation.');

        // Mark this conversation as problematic but don't stop auto-refresh completely
        if (selectedConversation?.conversation_id) {
          messagingService.problematicConversations.add(String(selectedConversation.conversation_id));
        }
      } else {
        // Other errors - handle gracefully
        const errorMessage = messageErrorHandler.getErrorMessage(error);
        console.log('⚠️ PROVIDER: Messaging error:', errorMessage);

        // Set a user-friendly error message
        setError('Failed to load messages. Please try again.');
        if (!preserveExisting) {
          setMessages([]);
        }
      }
    } finally {
      setIsLoadingMessages(false);
    }
  };

  const sendMessage = async () => {
    if (!newMessage.trim() || !selectedConversation || isSendingMessage) return;

    setIsSendingMessage(true);
    try {
      const sentMessage = await messagingService.sendMessage(
        selectedConversation.conversation_id,
        newMessage.trim(),
        'text'
      );
      console.log('📤 PROVIDER: Message sent, adding to conversation area:', sentMessage);
      setMessages(prev => {
        const updated = [...prev, sentMessage];
        console.log('📤 PROVIDER: Messages after sending:', updated.length);
        return updated;
      });
      setNewMessage('');

      // Add sent message to cache
      messagingService.addMessageToCache(selectedConversation.conversation_id, sentMessage);

      // Trigger immediate refresh to get any new responses quickly
      messagingService.triggerImmediateRefresh(
        null, // No conversation refresh - handled by auto-refresh
        (updatedMessages) => {
          // Smart merge for immediate refresh too
          setMessages(prevMessages => {
            if (!updatedMessages || updatedMessages.length === 0) {
              return prevMessages;
            }

            // For immediate refresh after sending, we typically want all messages
            // to ensure sent message appears and any new replies are included
            console.log('⚡ Immediate refresh: Setting', updatedMessages.length, 'total messages');
            return updatedMessages;
          });
        },
        selectedConversation.conversation_id
      );
    } catch (error) {
      messagingService.handleError(error, setError);
    } finally {
      setIsSendingMessage(false);
    }
  };

  const sendLike = async () => {
    if (!selectedConversation || isSendingMessage) return;

    setIsSendingMessage(true);
    try {
      const likeMessage = await messagingService.sendLike(selectedConversation.conversation_id);
      setMessages(prev => [...prev, likeMessage]);

      // Trigger immediate refresh to get any new responses quickly
      messagingService.triggerImmediateRefresh(
        null, // No conversation refresh - handled by auto-refresh
        (updatedMessages) => {
          // Smart merge for immediate refresh too
          setMessages(prevMessages => {
            if (!updatedMessages || updatedMessages.length === 0) {
              return prevMessages;
            }

            // For immediate refresh after sending, we typically want all messages
            // to ensure sent message appears and any new replies are included
            console.log('⚡ Immediate refresh: Setting', updatedMessages.length, 'total messages');
            return updatedMessages;
          });
        },
        selectedConversation.conversation_id
      );
    } catch (error) {
      messagingService.handleError(error, setError);
    } finally {
      setIsSendingMessage(false);
    }
  };

  const selectConversation = async (conversation) => {
    try {
      // Use debug manager for logging
      debugManager?.logConversationSelection(conversation);

      // Update active conversation but don't stop auto-refresh completely
      // This prevents losing the activeConversationId when errors occur
      messagingService.updateActiveConversation(conversation.conversation_id);

      // Check if this is the same conversation to avoid clearing messages unnecessarily
      const isSameConversation = selectedConversation?.conversation_id === conversation.conversation_id;

      setSelectedConversation(conversation);

      // Check for job post context for this conversation
      if (conversation.other_person_id && user?.user_id) {
        const jobContextKey = `jobContext_${user.user_id}`;
        const storedContext = localStorage.getItem(jobContextKey);
        if (storedContext) {
          try {
            const context = JSON.parse(storedContext);
            console.log('🔧 PROVIDER: Found job post context for conversation:', context);
            setJobPostContext(context);
          } catch (error) {
            console.error('Error parsing job post context:', error);
          }
        } else {
          setJobPostContext(null);
        }
      }

      // Handle message loading based on conversation selection
      if (isSameConversation) {
        // For same conversation, keep messages to prevent disappearing
        console.log('🔄 PROVIDER: Same conversation selected, preserving messages');
      } else {
        // Different conversation - clear error but try to preserve cached messages
        setError('');

        // Check if we have cached messages for immediate display
        const cachedMessages = messagingService.getCachedMessages(conversation.conversation_id);
        if (cachedMessages && cachedMessages.length > 0) {
          console.log('📦 PROVIDER: Loading cached messages immediately for new conversation:', cachedMessages.length);
          const sortedCached = cachedMessages.sort((a, b) =>
            new Date(a.created_at) - new Date(b.created_at)
          );
          setMessages(sortedCached);
        } else {
          setMessages([]);
        }
      }

      // Clear conversation from problematic list since user is explicitly selecting it
      messagingService.removeProblematicConversation(conversation.conversation_id);

      // Also clear the conversation failure count to reset error tracking
      messagingService.conversationFailureCount?.delete(String(conversation.conversation_id));

      // Start auto-refresh if not already running (only when conversation is selected)
      if (!messagingService.refreshInterval) {
        console.log('🚀 PROVIDER: Starting auto-refresh for selected conversation:', conversation.conversation_id);
        messagingService.startAutoRefresh(
          (updatedConversations) => {
            setConversations(updatedConversations);
            setFilteredConversations(searchTerm ?
              messagingService.filterConversations(updatedConversations, searchTerm) :
              updatedConversations
            );
          },
          (updatedMessages) => {
            console.log('🔄 PROVIDER onMessagesUpdate called with:', {
              updatedMessagesCount: updatedMessages?.length || 0,
              updatedMessages: updatedMessages
            });

            // Smart merge: preserve existing messages and add new ones
            setMessages(prevMessages => {
              console.log('📨 PROVIDER setMessages called with:', {
                prevMessagesCount: prevMessages?.length || 0,
                updatedMessagesCount: updatedMessages?.length || 0,
                activeConversation: selectedConversation?.conversation_id
              });

              if (!updatedMessages || updatedMessages.length === 0) {
                console.log('📭 PROVIDER: No updated messages received');
                // If we have no previous messages, set empty array to ensure conversation area shows correctly
                if (!prevMessages || prevMessages.length === 0) {
                  console.log('📭 PROVIDER: Setting empty messages array for display');
                  return [];
                }
                return prevMessages;
              }

              // If we have no previous messages, just set the new ones
              if (!prevMessages || prevMessages.length === 0) {
                console.log('📨 PROVIDER: Setting initial messages from auto-refresh:', updatedMessages.length);
                // Sort messages to ensure proper display order
                const sortedMessages = updatedMessages.sort((a, b) =>
                  new Date(a.created_at) - new Date(b.created_at)
                );
                return sortedMessages;
              }

              // Merge logic: find new messages not in current list
              const existingIds = new Set(prevMessages.map(msg => msg.message_id));
              const newMessages = updatedMessages.filter(msg => !existingIds.has(msg.message_id));

              console.log('🔍 PROVIDER Merge analysis:', {
                existingMessageIds: Array.from(existingIds),
                newMessageIds: updatedMessages.map(m => m.message_id),
                actualNewMessages: newMessages.length
              });

              if (newMessages.length > 0) {
                console.log('📨 🔔 PROVIDER Real-time: Received', newMessages.length, 'new messages from other user');

                // Show visual indicator for new messages
                setNewMessageIndicator(true);
                setTimeout(() => setNewMessageIndicator(false), 2000); // Hide after 2 seconds

                // Log details of new messages for debugging
                newMessages.forEach(msg => {
                  console.log('📨 New message:', {
                    id: msg.message_id,
                    text: msg.message_text,
                    sender: msg.sender_id,
                    time: msg.created_at
                  });
                });

                const allMessages = [...prevMessages, ...newMessages].sort((a, b) =>
                  new Date(a.created_at) - new Date(b.created_at)
                );

                console.log('📨 PROVIDER Total messages after merge:', allMessages.length);
                return allMessages;
              } else {
                console.log('🔄 PROVIDER: All messages already exist, keeping previous messages');
              }

              // No new messages, keep existing
              return prevMessages;
            });
          },
          conversation.conversation_id, // Set the active conversation ID immediately
          1800  // 1.8 seconds for real-time messaging
        );
      }

      // Always fetch fresh messages to ensure they display in conversation area
      console.log('🔧 PROVIDER: Fetching messages for selected conversation:', conversation.conversation_id);
      await fetchMessages(conversation.conversation_id, true); // Use preserveExisting to prevent clearing during fetch

      console.log('📝 Provider conversation selected successfully:', conversation.conversation_id);
    } catch (error) {
      console.error('Error in selectConversation:', error);
      // MessagingService handles errors gracefully, so just log and continue
      console.log('⚠️ selectConversation error handled gracefully by MessagingService');
    }

    console.log('✅ PROVIDER Conversation selected successfully. Auto-refresh tracking:', conversation.conversation_id);
    console.log('🔧 PROVIDER Auto-refresh state after selection:', {
      activeConversationId: messagingService.activeConversationId,
      refreshInterval: !!messagingService.refreshInterval,
      onMessagesUpdate: !!messagingService.onMessagesUpdate
    });


    // Mark conversation as read
    try {
      await messagingService.markConversationAsRead(conversation.conversation_id);
      // Update the conversation list to reflect read status
      const updatedConversations = conversations.map(conv =>
        conv.conversation_id === conversation.conversation_id
          ? { ...conv, unread_count: 0 }
          : conv
      );
      setConversations(updatedConversations);
      setFilteredConversations(searchTerm ?
        messagingService.filterConversations(updatedConversations, searchTerm) :
        updatedConversations
      );
    } catch (error) {
      console.error('Failed to mark conversation as read:', error);
    }
  };

  const filterConversations = (searchValue) => {
    setSearchTerm(searchValue);
    const filtered = messagingService.filterConversations(conversations, searchValue);
    setFilteredConversations(filtered);
  };

  // Event handlers
  const handleNavigation = (pageId) => {
    setActivePage(pageId);
  };

  const handleLogout = () => {
    setShowLogoutConfirm(true);
  };

  const confirmLogout = async () => {
    try {
      // Stop ban monitoring before logout
      banMonitorService.stopMonitoring();
      await dashboardService.logout();
      navigate('/login');
    } catch (error) {
      console.error('Logout error:', error);
      navigate('/login'); // Navigate anyway
    }
  };

  // Force logout function for banned users
  const forceLogoutDueToBan = async () => {
    console.log('🚫 ServiceProviderDashboard: User has been banned, forcing logout');
    try {
      banMonitorService.stopMonitoring();
      await dashboardService.logout();
    } catch (error) {
      console.error('Error during forced logout:', error);
    } finally {
      navigate('/login');
    }
  };

  // Modal handlers
  const handleProfileSave = (updatedUser) => {
    setUser(updatedUser.user);
    setShowProfileEdit(false);
  };

  const handleSkillsPreferencesSave = (data) => {
    setUser(prev => ({
      ...prev,
      skills: data.skills,
      preferences: data.preferences
    }));
    setShowSkillsPreferences(false);
  };

  // Content rendering
  const renderContent = () => {
    const commonProps = {
      user,
      dashboardData,
      dashboardService,
      messagingService,
      providerService,
      setActivePage: handleNavigation,
      onError: setError,
      updateDashboardData: setDashboardData
    };

    switch (activePage) {
      case "dashboard":
        return <ProviderDashboardOverview {...commonProps} />;

      case "listings":
        return <JobPostings />;

      case "browse-jobs":
        return <ProviderBrowseServices />;

      case "favorite-services":
        return <ProviderFavoriteServices onNavigate={setActivePage} />;

      case "applicants":
        return <Applicants />;

      case "myapplications":
        return <MyApplications />;

      case "appointments":
        return <ProviderAppointmentsPage {...commonProps} />;

      case "reviews":
        return <ProviderReviewsPage {...commonProps} />;

      case "messages":
        return (
          <ProviderMessagingInterface
            {...commonProps}
            conversations={conversations}
            filteredConversations={filteredConversations}
            selectedConversation={selectedConversation}
            messages={messages}
            newMessage={newMessage}
            searchTerm={searchTerm}
            isLoadingConversations={isLoadingConversations}
            isLoadingMessages={isLoadingMessages}
            isSendingMessage={isSendingMessage}
            onSelectConversation={selectConversation}
            onFilterConversations={filterConversations}
            onSendMessage={sendMessage}
            onSendLike={sendLike}
            onNewMessageChange={setNewMessage}
            messageDisplayManager={messageDisplayManager}
            debugManager={debugManager}
            error={error}
            newMessageIndicator={newMessageIndicator}
            messagingService={messagingService}
            jobPostContext={jobPostContext}
            onCloseJobPostModal={() => {
              setJobPostContext(null);
              // Also remove from localStorage
              if (user?.user_id) {
                localStorage.removeItem(`jobContext_${user.user_id}`);
              }
            }}
          />
        );

      case "notifications":
        return <ProviderNotificationPage {...commonProps} />;

      case "profile":
        return (
          <ProviderProfilePage
            {...commonProps}
            onEditProfile={() => setShowProfileEdit(true)}
            onManageSkills={() => setShowSkillsPreferences(true)}
            onUploadDocuments={() => setShowDocumentUpload(true)}
          />
        );

      default:
        return <div className="sp-content">Page not found</div>;
    }
  };

  if (isLoading) {
    return (
      <div className="sp-dashboard">
        <div className="loading-container">
          <div className="loading-spinner">Loading...</div>
        </div>
      </div>
    );
  }

  return (
    <div className="sp-dashboard">
      <aside className={`sp-sidebar ${isSidebarCollapsed ? 'collapsed' : ''}`}>
        <div className="sp-brand">
          <img src={matimatchLogo} alt="MatiMatch" className="sp-logo" />
        </div>
        
        <button 
          className="sp-collapse-btn" 
          onClick={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
          title={isSidebarCollapsed ? "Expand Sidebar" : "Collapse Sidebar"}
        >
          {isSidebarCollapsed ? '»' : '«'}
        </button>

        <nav className="sp-nav">
          {navigationItems.map((item) => (
            <button
              key={item.id}
              className={`sp-nav-item ${activePage === item.id ? 'active' : ''}`}
              onClick={() => handleNavigation(item.id)}
            >
              <span className="sp-nav-icon">
                {item.icon}
                {item.id === 'notifications' && (() => {
                  const unreadCount = dashboardData.notifications.filter(n => !n.is_read).length;
                  console.log('🔔 Sidebar Badge Debug:', {
                    totalNotifications: dashboardData.notifications.length,
                    unreadCount,
                    notifications: dashboardData.notifications
                  });
                  return unreadCount > 0 && (
                    <span className="provider-notification-badge">{unreadCount}</span>
                  );
                })()}
              </span>
              <span className="sp-nav-label">{item.label}</span>
            </button>
          ))}
        </nav>

        <div className="sp-logout">
          <button className="sp-logout-btn" onClick={handleLogout}>
            <span className="sp-nav-icon">🚪</span>
            <span className="sp-nav-label">Logout</span>
          </button>
        </div>
      </aside>

      <main className="sp-main">
        <header className="sp-header">
          <div className="sp-username">
            Hello {user?.full_name || 'User'}!
          </div>
          <div className="sp-header-actions">
            <button
              className="sp-icon-btn"
              onClick={() => {
                // Manual refresh notifications when clicking notification icon
                if (dashboardService && typeof dashboardService.fetchNotifications === 'function') {
                  console.log('🔄 Manual notification refresh triggered...');
                  dashboardService.fetchNotifications()
                    .then(realNotifications => {
                      setDashboardData(prev => ({
                        ...prev,
                        notifications: realNotifications || []
                      }));
                    })
                    .catch(error => console.error('Error in manual notification refresh:', error));
                }
                handleNavigation("notifications");
              }}
            >
              🔔
              {(() => {
                const unreadCount = dashboardData.notifications.filter(n => !n.is_read).length;
                console.log('🔔 Header Badge Debug:', {
                  totalNotifications: dashboardData.notifications.length,
                  unreadCount,
                  notifications: dashboardData.notifications
                });
                return unreadCount > 0 && (
                  <span className="provider-notification-badge">{unreadCount}</span>
                );
              })()}
            </button>
            <button
              className="sp-icon-btn profile-btn"
              onClick={() => setShowProfilePopup(!showProfilePopup)}
              title="Profile Menu"
            >
              👤
            </button>
          </div>
        </header>

        {/* Profile Popup */}
        {showProfilePopup && (
          <div className="sp-profile-popup">
            <div className="sp-profile-popup-content">
              {console.log('🔍 DEBUG Provider User object:', user)}
              {console.log('🔍 DEBUG Provider User keys:', user ? Object.keys(user) : 'No user')}
              {!user ? (
                <div className="sp-profile-loading">
                  <div className="sp-loading-spinner">Loading profile...</div>
                </div>
              ) : (
                <>
              <div
                className="sp-profile-banner"
                style={{
                  background: user?.banner_color || '#f97316',
                  background: `linear-gradient(135deg, ${user?.banner_color || '#f97316'}, ${user?.secondary_color || '#ea580c'})`
                }}
              >
                <div className="sp-profile-avatar">
                  {user?.profile?.profile_picture ? (
                    <img
                      src={user.profile.profile_picture}
                      alt={`${user.profile.first_name || ''} ${user.profile.last_name || ''}`}
                      className="sp-avatar-image"
                    />
                  ) : (
                    <div className="sp-avatar-placeholder">
                      {user?.profile?.first_name?.[0] || user?.username?.[0] || user?.email?.[0] || 'U'}
                      {user?.profile?.last_name?.[0] || ''}
                    </div>
                  )}
                </div>
              </div>

              <div className="sp-profile-info">
                <h3 className="sp-profile-name">
                  {(() => {
                    if (user?.profile?.first_name && user?.profile?.last_name) {
                      return `${user.profile.first_name} ${user.profile.last_name}`;
                    } else if (user?.profile?.first_name) {
                      return user.profile.first_name;
                    } else if (user?.username) {
                      return user.username;
                    } else {
                      return 'User';
                    }
                  })()}
                </h3>
                <p className="sp-profile-email">{user?.email || 'No email available'}</p>
                {(user?.profile?.address || user?.profile?.barangay) && (
                  <p className="sp-profile-location">
                    📍 {user.profile.address ? `${user.profile.address}, ` : ''}
                    {user.profile.barangay ? `Brgy. ${user.profile.barangay}, ` : ''}
                    {user.profile.city || 'Mati City'}
                  </p>
                )}
              </div>

              <div className="sp-profile-actions">
                <button
                  className="sp-popup-btn sp-view-profile-btn"
                  onClick={() => {
                    setShowProfilePopup(false);
                    handleNavigation("profile");
                  }}
                >
                  👁️ View Profile
                </button>
                <button
                  className="sp-popup-btn sp-edit-profile-btn"
                  onClick={() => {
                    setShowProfilePopup(false);
                    handleNavigation("profile");
                    // Small delay to ensure navigation happens first, then open edit form
                    setTimeout(() => {
                      setShowProfileEdit(true);
                    }, 100);
                  }}
                >
                  ✏️ Edit Profile
                </button>
              </div>
                </>
              )}
            </div>
          </div>
        )}

        <section className="sp-content">
          {error && <div className="error-message">{error}</div>}
          {renderContent()}
        </section>
      </main>

      {/* Modals */}
      {showProfileEdit && (
        <ProfileEdit
          user={user}
          onSave={handleProfileSave}
          onCancel={() => setShowProfileEdit(false)}
        />
      )}

      {showSkillsPreferences && (
        <SkillsPreferences
          user={user}
          onSave={handleSkillsPreferencesSave}
          onCancel={() => setShowSkillsPreferences(false)}
        />
      )}

      <DocumentUpload
        user={user}
        isOpen={showDocumentUpload}
        onUploadSuccess={() => setShowDocumentUpload(false)}
        onCancel={() => setShowDocumentUpload(false)}
        requiredDocuments={['national_id', 'resume', 'certification']}
      />

      {/* Logout Confirmation Modal */}
      <LogoutConfirmation
        isOpen={showLogoutConfirm}
        onConfirm={confirmLogout}
        onCancel={() => setShowLogoutConfirm(false)}
        userType="provider"
      />
    </div>
  );
}