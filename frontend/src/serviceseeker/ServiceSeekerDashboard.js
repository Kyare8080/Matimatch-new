import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import "./ServiceSeekerDashboard.css";
import matimatchLogo from "../assets/images/matimatch_logo_v2-removebg-preview.png";

// Components
import ProfileEdit from "../components/ProfileEdit";
import SkillsPreferences from "../components/SkillsPreferences";
import LogoutConfirmation from "../components/LogoutConfirmation";
import DocumentUpload from "../components/DocumentUpload";

// Services (OOP Architecture)
import DashboardDataService from "../components/DashboardDataService";
import MessagingService from "../components/MessagingService";
import ServicesBrowsingService from "./ServicesBrowsingService";
import ServiceRequestsService from "./ServiceRequestsService";
import MessageErrorHandler from "./MessageErrorHandler";
import MessageDisplayManager from "./MessageDisplayManager";
import DebugManager from "./DebugManager";
import BanMonitorService from "../services/BanMonitorService";

// Page Components
import SeekerDashboardOverview from "./SeekerDashboardOverview";
import BrowseServices from "./BrowseServices";
import SeekerMessagingInterface from "./SeekerMessagingInterface";
import SeekerBookingsPage from "./SeekerBookingsPage";
import SeekerRequestsPage from "./SeekerRequestsPage";
import FavoritesSection from "./FavoritesSection";
import SeekerReviewsPage from "./SeekerReviewsPage";
import SeekerNotificationsPage from "./SeekerNotificationsPage";
import SeekerAnalyticsPage from "./SeekerAnalyticsPage";
import SeekerProfilePage from "./SeekerProfilePage";
import SeekerApplicants from "./SeekerApplicants";
import SeekerMyApplications from "./SeekerMyApplications";
import SeekerMyServices from "./SeekerMyServices";
import SeekerMyRequests from "./SeekerMyRequests";

// Favorites Manager and Notification
import favoritesManager from "../services/FavoritesManager";
import FavoriteNotification from "../components/FavoriteNotification";

/**
 * Service Seeker Dashboard - Main Component
 * Refactored using OOP principles with service classes
 */
export default function ServiceSeekerDashboard() {
  // API configuration
  const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

  // Initialize services
  const [dashboardService] = useState(() => new DashboardDataService());
  const [messagingService] = useState(() => new MessagingService());
  const [browsingService] = useState(() => new ServicesBrowsingService());
  const [requestsService] = useState(() => new ServiceRequestsService());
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
  const [userLocallyUpdated, setUserLocallyUpdated] = useState(false);
  const [dashboardData, setDashboardData] = useState({
    services: [],
    bookings: [],
    reviews: [],
    messages: [],
    favorites: [],
    requests: [],
    notifications: [],
    searchHistory: [],
    analytics: {
      monthlySpending: [],
      topCategories: []
    },
    earnings: [],
    totalSpending: 0,
    monthlySpending: 0,
    budgetRemaining: 0
  });

  // Browse services state
  const [browseServices, setBrowseServices] = useState([]);
  const [categories, setCategories] = useState([]);
  const [searchFilters, setSearchFilters] = useState(() =>
    browsingService.createDefaultFilters()
  );
  const [availableSubcategories, setAvailableSubcategories] = useState([]);
  const [isLoadingServices, setIsLoadingServices] = useState(false);

  // Service modal state
  const [selectedService, setSelectedService] = useState(null);
  const [showServiceModal, setShowServiceModal] = useState(false);
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);
  const [showImageViewer, setShowImageViewer] = useState(false);

  // Favorites state for re-rendering
  const [favoritesVersion, setFavoritesVersion] = useState(0);

  // Function to refresh favorites data
  const refreshFavoritesData = async () => {
    try {
      console.log('🔄 Refreshing favorites data...');
      const freshFavorites = await dashboardService.fetchFavorites();
      setDashboardData(prev => ({
        ...prev,
        favorites: freshFavorites
      }));
      console.log(`✅ Favorites data refreshed: ${freshFavorites.length} items`);
    } catch (error) {
      console.error('❌ Error refreshing favorites data:', error);
    }
  };

  // Notification state
  const [showNotification, setShowNotification] = useState(false);
  const [notificationMessage, setNotificationMessage] = useState('');
  const [notificationType, setNotificationType] = useState('success');

  // Component modal state
  const [showProfileEdit, setShowProfileEdit] = useState(false);
  const [showSkillsPreferences, setShowSkillsPreferences] = useState(false);
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const [showDocumentUpload, setShowDocumentUpload] = useState(false);
  const [showProfilePopup, setShowProfilePopup] = useState(false);

  // Messaging state
  const [conversations, setConversations] = useState([]);
  const [selectedConversation, setSelectedConversation] = useState(null);
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [isLoadingConversations, setIsLoadingConversations] = useState(false);
  const [isLoadingMessages, setIsLoadingMessages] = useState(false);
  const [isSendingMessage, setIsSendingMessage] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [newMessageIndicator, setNewMessageIndicator] = useState(false);
  const [filteredConversations, setFilteredConversations] = useState([]);
  const [jobPostContext, setJobPostContext] = useState(null);

  const navigate = useNavigate();

  // Close profile popup when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (showProfilePopup && !event.target.closest('.profile-popup') && !event.target.closest('.profile-btn')) {
        setShowProfilePopup(false);
      }
    };

    if (showProfilePopup) {
      document.addEventListener('mousedown', handleClickOutside);
      return () => document.removeEventListener('mousedown', handleClickOutside);
    }
  }, [showProfilePopup]);

  const navigationItems = [
    { id: "dashboard", label: "Dashboard", icon: "📊" },
    { id: "browse", label: "Browse Jobs", icon: "🔎" },
    { id: "bookings", label: "My Bookings", icon: "🧾" },
    { id: "offered-services", label: "My Services", icon: "💼" },
    { id: "requests", label: "My Requests", icon: "➕" },
    { id: "applicants", label: "Applicants", icon: "👥" },
    { id: "favorites", label: "Favorites", icon: "❤️" },
    { id: "messages", label: "Messages", icon: "💬" },
    { id: "reviews", label: "Reviews", icon: "⭐" },
    { id: "analytics", label: "Trending Services", icon: "📈" }
  ];

  // Initialize dashboard data
  useEffect(() => {
    const initializeDashboard = async () => {
      setIsLoading(true);
      try {
        console.log('🔍 DEBUG: Starting dashboard initialization...');
        console.log('🔍 DEBUG: Token in localStorage:', localStorage.getItem('token'));
        console.log('🔍 DEBUG: Token in sessionStorage:', sessionStorage.getItem('token'));

        // Fetch user data (always needed for ban monitoring and other services)
        const userData = await dashboardService.initializeDashboard();
        console.log('🔍 DEBUG: Received userData from service:', userData);

        // Debug user data before setting
        console.log('🔍 DEBUG: Raw user data from server:', userData);
        console.log('🔍 DEBUG: User profile from server:', userData?.profile);
        console.log('🔍 DEBUG: First name from server:', userData?.profile?.first_name);
        console.log('🔍 DEBUG: Last name from server:', userData?.profile?.last_name);
        console.log('🔍 DEBUG: Username from server:', userData?.username);

        // Only update user state if not locally updated
        if (!userLocallyUpdated) {
          setUser(userData);
          console.log('🔍 DEBUG: Setting user data from server');
        } else {
          console.log('🔍 DEBUG: User has been locally updated - preserving local changes');
        }

        // Start ban monitoring for this user
        console.log('🔍 ServiceSeekerDashboard: Starting ban monitoring for user:', userData.user_id);
        banMonitorService.startMonitoring(forceLogoutDueToBan, userData);

        // Set up favorites manager to refresh dashboard when favorites change
        favoritesManager.setDashboardRefreshCallback(refreshFavoritesData);

        // Fetch categories for browse filters
        const categoriesData = await browsingService.fetchCategories();
        setCategories(categoriesData);

        // Fetch real data instead of using mock data
        const notifications = await dashboardService.fetchNotifications();
        const favorites = await dashboardService.fetchFavorites();
        console.log('🔍 Dashboard Initial Favorites Fetch:', {
          favoritesCount: favorites?.length || 0,
          favoritesArray: favorites
        });

        const mockData = dashboardService.createMockDashboardData();
        // Replace with real data
        const dashboardDataWithRealData = {
          ...mockData,
          notifications: notifications,
          favorites: favorites
        };

        console.log('🔍 Dashboard Data Being Set:', {
          hasNotifications: !!dashboardDataWithRealData.notifications,
          notificationsCount: dashboardDataWithRealData.notifications?.length || 0,
          hasFavorites: !!dashboardDataWithRealData.favorites,
          favoritesCount: dashboardDataWithRealData.favorites?.length || 0
        });

        setDashboardData(dashboardDataWithRealData);

        // Set up periodic notification refresh (every 30 seconds)
        const notificationRefreshInterval = setInterval(async () => {
          try {
            const freshNotifications = await dashboardService.fetchNotifications();
            const freshFavorites = await dashboardService.fetchFavorites();
            setDashboardData(prev => ({
              ...prev,
              notifications: freshNotifications,
              favorites: freshFavorites
            }));
          } catch (error) {
            console.error('Periodic data refresh failed:', error);
          }
        }, 30000);

        // Make interval accessible for cleanup
        window.seekerNotificationRefreshInterval = notificationRefreshInterval;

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

    // Cleanup ban monitoring and notification refresh when component unmounts
    return () => {
      console.log('🧹 ServiceSeekerDashboard: Cleaning up ban monitoring and notification refresh');
      banMonitorService.stopMonitoring();
      if (window.seekerNotificationRefreshInterval) {
        clearInterval(window.seekerNotificationRefreshInterval);
        window.seekerNotificationRefreshInterval = null;
      }
    };
  }, [navigate, dashboardService, browsingService, userLocallyUpdated]);

  // Fetch services when browse page is active or filters change
  useEffect(() => {
    if (activePage === 'browse') {
      // Load favorites to check favorite status of services
      favoritesManager.loadFavorites().then(() => {
        setFavoritesVersion(prev => prev + 1);
      });
      fetchBrowseServices();
    }
  }, [activePage, searchFilters]);

  // Fetch subcategories when category changes
  useEffect(() => {
    const fetchSubcategories = async () => {
      if (searchFilters.category_id) {
        const subcategories = await browsingService.fetchSubcategories(searchFilters.category_id);
        setAvailableSubcategories(subcategories);
      } else {
        setAvailableSubcategories([]);
        setSearchFilters(prev => ({ ...prev, subcategory_id: '' }));
      }
    };

    fetchSubcategories();
  }, [searchFilters.category_id, browsingService]);

  // Setup auto-refresh for favorites when favorites page is active
  useEffect(() => {
    if (activePage === 'favorites') {
      console.log('🔄 Favorites page activated, starting auto-refresh');

      // Start auto-refresh for favorites
      favoritesManager.startAutoRefresh((updatedFavorites) => {
        console.log('🔄 Favorites auto-refresh update:', updatedFavorites.length, 'favorites');
        // Update favorites version to trigger re-renders
        setFavoritesVersion(prev => prev + 1);
      });
    } else {
      // Stop auto-refresh when leaving favorites page
      favoritesManager.stopAutoRefresh();
    }

    // Cleanup on unmount
    return () => {
      favoritesManager.stopAutoRefresh();
    };
  }, [activePage]);

  // Fetch conversations when messages page is active and setup auto-refresh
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
            // Note: Auto-refresh will be started in selectConversation when a conversation is selected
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
      console.log('🔄 SEEKER: Messages page activated, ensuring messages are loaded for conversation:', selectedConversation.conversation_id);

      // Ensure auto-refresh is tracking the correct conversation
      messagingService.updateActiveConversation(selectedConversation.conversation_id);
      console.log('🔧 SEEKER: Updated auto-refresh to track conversation on page switch:', selectedConversation.conversation_id);

      // Always fetch messages to ensure they're displayed
      const refreshTimer = setTimeout(() => {
        console.log('📨 SEEKER: Fetching messages after section switch to ensure persistence');
        fetchMessages(selectedConversation.conversation_id, false);
      }, 100);
      return () => clearTimeout(refreshTimer);
    }
  }, [activePage, selectedConversation?.conversation_id]);

  // Service browsing functions
  const fetchBrowseServices = async () => {
    setIsLoadingServices(true);
    try {
      const services = await browsingService.fetchServices(searchFilters);
      setBrowseServices(services);
    } catch (error) {
      browsingService.handleError(error, setError);
      setBrowseServices([]);
    } finally {
      setIsLoadingServices(false);
    }
  };

  const fetchServiceDetails = async (serviceId) => {
    try {
      const serviceDetails = await browsingService.fetchServiceDetails(serviceId);
      setSelectedService(serviceDetails);
      setSelectedImageIndex(0);
      setShowServiceModal(true);
    } catch (error) {
      browsingService.handleError(error, setError);
    }
  };

  // Messaging functions
  const fetchConversations = async () => {
    setIsLoadingConversations(true);
    try {
      const conversationsData = await messagingService.fetchConversations();
      setConversations(conversationsData);
      setFilteredConversations(conversationsData);

      // Handle conversation selection logic
      if (conversationsData.length > 0) {
        // Check if current selected conversation is still valid
        const isCurrentConversationValid = selectedConversation &&
          conversationsData.some(conv => conv.conversation_id === selectedConversation.conversation_id);

        if (!isCurrentConversationValid) {
          // Check if we actually have conversations to select from
          if (conversationsData.length > 0 && conversationsData[0] && conversationsData[0].conversation_id) {
            const latestConversation = conversationsData[0];
            console.log('📋 Seeker auto-selecting most recent valid conversation:', latestConversation.conversation_id);

            setSelectedConversation(latestConversation);
            await fetchMessages(latestConversation.conversation_id);
          } else {
            console.log('⚠️ No valid conversations to auto-select from:', conversationsData);
            setSelectedConversation(null);
            setMessages([]);
          }
        } else {
          console.log('✅ Seeker current conversation still valid:', selectedConversation.conversation_id);
        }
      } else {
        console.log('📭 No conversations found for seeker, clearing selected conversation');
        setSelectedConversation(null);
        setMessages([]);
        setError('');
        // Stop auto-refresh since there are no conversations
        messagingService.stopAutoRefresh();
      }
    } catch (error) {
      console.log('❌ Seeker error fetching conversations:', error);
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
      console.error('❌ Seeker fetchMessages called without conversationId');
      return;
    }

    console.log('🔄 SEEKER: Fetching messages for conversation:', conversationId, 'preserveExisting:', preserveExisting);
    setIsLoadingMessages(true);
    if (!preserveExisting) {
      setError(''); // Clear previous errors only when doing fresh fetch
    }

    try {
      const messagesData = await messagingService.fetchMessages(conversationId);
      console.log('📨 SEEKER: Successfully received messages:', {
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
            console.log('✅ SEEKER: Messages loaded and sorted successfully:', sortedMessages.length);
          }
        } else {
          // Empty array returned - handle based on preserveExisting flag
          if (preserveExisting) {
            console.log('📭 SEEKER: No new messages found, preserving existing messages');
            // Don't clear existing messages when preserveExisting is true
          } else {
            console.log('📭 SEEKER: No messages in conversation, setting empty array');
            setMessages([]);
          }
        }
      } else {
        // Invalid response format
        if (preserveExisting) {
          console.log('⚠️ SEEKER: Invalid messages response format, preserving existing messages');
          // Don't clear existing messages when preserveExisting is true
        } else {
          console.log('⚠️ SEEKER: Invalid messages response format, setting empty array');
          setMessages([]);
        }
      }
    } catch (error) {
      console.error('❌ Seeker error fetching messages:', error);

      // Handle specific error types from MessagingService
      if (error.message?.includes('Server error accessing conversation')) {
        console.log('🚫 SEEKER: Conversation access error detected');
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
        console.log('⚠️ SEEKER: Messaging error:', errorMessage);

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
        newMessage
      );
      console.log('📤 SEEKER: Message sent, adding to conversation area:', sentMessage);
      setMessages(prev => {
        const updated = [...prev, sentMessage];
        console.log('📤 SEEKER: Messages after sending:', updated.length);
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

      // Handle message loading based on conversation selection
      if (isSameConversation) {
        // For same conversation, keep messages to prevent disappearing
        console.log('🔄 SEEKER: Same conversation selected, preserving messages');
      } else {
        // Different conversation - clear error but try to preserve cached messages
        setError('');

        // Check if we have cached messages for immediate display
        const cachedMessages = messagingService.getCachedMessages(conversation.conversation_id);
        if (cachedMessages && cachedMessages.length > 0) {
          console.log('📦 SEEKER: Loading cached messages immediately for new conversation:', cachedMessages.length);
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

      // Start auto-refresh if not already running (only when conversation is selected)
      if (!messagingService.refreshInterval) {
        console.log('🚀 SEEKER: Starting auto-refresh for selected conversation:', conversation.conversation_id);
        messagingService.startAutoRefresh(
          (updatedConversations) => {
            setConversations(updatedConversations);
            setFilteredConversations(searchTerm ?
              messagingService.filterConversations(updatedConversations, searchTerm) :
              updatedConversations
            );
          },
          (updatedMessages) => {
            console.log('🔄 SEEKER onMessagesUpdate called with:', {
              updatedMessagesCount: updatedMessages?.length || 0,
              updatedMessages: updatedMessages
            });

            // Smart merge: preserve existing messages and add new ones
            setMessages(prevMessages => {
              console.log('📨 SEEKER setMessages called with:', {
                prevMessagesCount: prevMessages?.length || 0,
                updatedMessagesCount: updatedMessages?.length || 0,
                activeConversation: selectedConversation?.conversation_id
              });

              if (!updatedMessages || updatedMessages.length === 0) {
                console.log('📭 SEEKER: No updated messages received');
                // If we have no previous messages, set empty array to ensure conversation area shows correctly
                if (!prevMessages || prevMessages.length === 0) {
                  console.log('📭 SEEKER: Setting empty messages array for display');
                  return [];
                }
                return prevMessages;
              }

              // If we have no previous messages, just set the new ones
              if (!prevMessages || prevMessages.length === 0) {
                console.log('📨 SEEKER: Setting initial messages from auto-refresh:', updatedMessages.length);
                // Sort messages to ensure proper display order
                const sortedMessages = updatedMessages.sort((a, b) =>
                  new Date(a.created_at) - new Date(b.created_at)
                );
                return sortedMessages;
              }

              // Merge logic: find new messages not in current list
              const existingIds = new Set(prevMessages.map(msg => msg.message_id));
              const newMessages = updatedMessages.filter(msg => !existingIds.has(msg.message_id));

              console.log('🔍 SEEKER Merge analysis:', {
                existingMessageIds: Array.from(existingIds),
                newMessageIds: updatedMessages.map(m => m.message_id),
                actualNewMessages: newMessages.length
              });

              if (newMessages.length > 0) {
                console.log('📨 🔔 SEEKER Real-time: Received', newMessages.length, 'new messages from other user');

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

                console.log('📨 SEEKER Total messages after merge:', allMessages.length);
                return allMessages;
              } else {
                console.log('🔄 SEEKER: All messages already exist, keeping previous messages');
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
      console.log('🔧 SEEKER: Fetching messages for selected conversation:', conversation.conversation_id);
      await fetchMessages(conversation.conversation_id, true); // Use preserveExisting to prevent clearing during fetch

      console.log('📝 Conversation selected successfully:', conversation.conversation_id);
    } catch (error) {
      console.error('Error in selectConversation:', error);
      // MessagingService handles errors gracefully, so just log and continue
      console.log('⚠️ selectConversation error handled gracefully by MessagingService');
    }

    console.log('✅ SEEKER Conversation selected successfully. Auto-refresh tracking:', conversation.conversation_id);
    console.log('🔧 SEEKER Auto-refresh state after selection:', {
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

  const createOrGetConversation = async (participantId) => {
    try {
      const conversationData = await messagingService.createOrGetConversation(participantId);

      // Switch to messages page
      setActivePage('messages');

      // Refresh conversations and select the new one
      setTimeout(async () => {
        await fetchConversations();
        const conversationToSelect = {
          conversation_id: conversationData.conversation_id,
          other_person_id: participantId
        };
        selectConversation(conversationToSelect);

        // Job post context will automatically display as banner
        if (jobPostContext) {
          console.log('🔧 Job post context set, will display as banner:', jobPostContext);
        }
      }, 100);

    } catch (error) {
      messagingService.handleError(error, setError);
    }
  };

  // Event handlers
  const handleFilterChange = (key, value) => {
    browsingService.updateFilter(searchFilters, key, value, setSearchFilters);
  };

  const clearFilters = () => {
    browsingService.clearFilters(setSearchFilters);
  };

  const handleServiceAction = async (serviceId, action) => {
    if (action === 'message') {
      const service = browseServices.find(s => s.listing_id === serviceId);
      if (service && service.provider_id) {
        // Store job post context for the conversation
        const context = {
          title: service.title,
          description: service.description,
          date_needed: service.date_needed,
          time_needed: service.time_needed,
          category: service.category || service.service_category || service.category_name,
          subcategory: service.subcategory || service.service_subcategory || service.subcategory_name,
          location: service.location,
          price: service.price || service.hourly_rate || service.fixed_rate,
          listing_id: service.listing_id
        };
        console.log('🔧 Setting job post context:', context);
        console.log('🔍 Service data for debugging:', {
          title: service.title,
          category: service.category,
          subcategory: service.subcategory,
          service_category: service.service_category,
          service_subcategory: service.service_subcategory,
          category_name: service.category_name,
          subcategory_name: service.subcategory_name,
          description: service.description,
          location: service.location,
          price: service.price,
          hourly_rate: service.hourly_rate,
          fixed_rate: service.fixed_rate,
          allServiceKeys: Object.keys(service)
        });
        setJobPostContext(context);

        // Store job post context in localStorage for provider to access
        localStorage.setItem(`jobContext_${service.provider_id}`, JSON.stringify(context));
        setSelectedService(null);
        createOrGetConversation(service.provider_id);
      }
    } else if (action === 'apply') {
      const service = browseServices.find(s => s.listing_id === serviceId);
      if (service) {
        try {
          console.log('🎯 Applying to job post:', serviceId);

          // Check if already applied
          const checkResult = await requestsService.checkAlreadyApplied(serviceId);
          if (checkResult.already_applied) {
            setNotificationMessage(`You have already applied to "${service.title}"`);
            setNotificationType('warning');
            setShowNotification(true);
            return;
          }

          // Apply to the job post
          const result = await requestsService.applyToJobPost(serviceId, {
            message: `I am interested in applying for "${service.title}". I believe I would be a good fit for this opportunity.`
          });

          if (result.success) {
            console.log('✅ Successfully applied to job post');

            // Show success notification
            setNotificationMessage(result.message || `You have successfully applied to "${service.title}"`);
            setNotificationType('success');
            setShowNotification(true);

            // Close modal
            setSelectedService(null);
          }
        } catch (error) {
          console.error('❌ Error applying to job post:', error);
          setNotificationMessage(error.message || 'Failed to submit application');
          setNotificationType('error');
          setShowNotification(true);
        }
      }
    } else if (action === 'favorite') {
      const service = browseServices.find(s => s.listing_id === serviceId);
      if (service) {
        // Use async/await for database operation
        favoritesManager.toggleFavorite(service)
          .then(result => {
            if (result.success) {
              console.log(`✅ ${result.action === 'added' ? 'Added to' : 'Removed from'} favorites:`, service.title);

              // Show notification popup
              const message = result.action === 'added'
                ? `"${service.title}" has been added to favorites`
                : `"${service.title}" has been removed from favorites`;

              setNotificationMessage(message);
              setNotificationType(result.action === 'added' ? 'success' : 'info');
              setShowNotification(true);

              // Force re-render by updating favorites version
              setFavoritesVersion(prev => prev + 1);

              // Trigger immediate refresh if on favorites page
              if (activePage === 'favorites') {
                favoritesManager.triggerImmediateRefresh((updatedFavorites) => {
                  console.log('⚡ Immediate favorites refresh after action:', updatedFavorites.length, 'favorites');
                  setFavoritesVersion(prev => prev + 1);
                });
              }
            } else {
              console.error('❌ Failed to toggle favorite status');
            }
          })
          .catch(error => {
            console.error('❌ Error toggling favorite:', error);
          });
      }
    } else {
      console.log(`Service ${action} for ${serviceId}`);
    }
  };

  const handleNavigation = (pageId) => {
    setActivePage(pageId);
  };

  // Handle viewing service from favorites
  const handleViewServiceFromFavorites = (favorite) => {
    setSelectedService(favorite);
    setSelectedImageIndex(0);
    setShowServiceModal(true);
  };

  // Check if a service is in favorites (includes favoritesVersion to trigger re-renders)
  const isServiceFavorited = (serviceId) => {
    // eslint-disable-next-line no-unused-vars
    const _ = favoritesVersion; // Ensure re-render when favorites change
    return favoritesManager.isFavoriteSync(serviceId); // Use sync version for UI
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
    console.log('🚫 ServiceSeekerDashboard: User has been banned, forcing logout');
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
    console.log('🔍 Profile Save Debug - updatedUser received:', updatedUser);
    console.log('🔍 Profile Save Debug - updatedUser.user:', updatedUser.user);
    console.log('🔍 Profile Save Debug - updatedUser structure:', Object.keys(updatedUser));

    // Handle both possible response structures
    const userToSet = updatedUser.user || updatedUser;
    console.log('🔍 Profile Save Debug - userToSet:', userToSet);

    setUser(userToSet);
    setUserLocallyUpdated(true); // Mark user as locally updated
    setShowProfileEdit(false);
    console.log('🔍 Profile Save Debug - User marked as locally updated');
  };

  const handleSkillsPreferencesSave = (data) => {
    console.log('🔧 Skills Preferences Save - Received data:', data);
    console.log('🔧 Skills Preferences Save - Current user before update:', user);

    setUser(prev => {
      const updatedUser = {
        ...prev,
        skills: data.skills,
        preferences: data.preferences,
        profile: {
          ...prev.profile,
          skills: data.skills,
          preferences: data.preferences,
          subcategories: data.subcategories,
          service_preferences: data.service_preferences
        }
      };

      // If we have the complete updated user data from server, use it
      if (data.updatedUser) {
        console.log('🔧 Using complete updated user data from server');
        return {
          ...updatedUser,
          ...data.updatedUser,
          profile: {
            ...updatedUser.profile,
            ...data.updatedUser.profile
          }
        };
      }

      console.log('🔧 Updated user with service preferences:', updatedUser);
      console.log('🔧 Updated user service_preferences specifically:', updatedUser.profile?.service_preferences);
      return updatedUser;
    });

    // Add a small delay to ensure the state update is processed before closing modal
    setTimeout(() => {
      setShowSkillsPreferences(false);
    }, 100);
  };

  // Image gallery functions
  const handleThumbnailClick = (index) => {
    setSelectedImageIndex(index);
  };

  const handleImageClick = () => {
    setShowImageViewer(true);
  };

  const closeImageViewer = () => {
    setShowImageViewer(false);
  };

  // Keyboard navigation for image viewer
  useEffect(() => {
    const handleKeyPress = (e) => {
      if (showImageViewer) {
        switch (e.key) {
          case 'Escape':
            closeImageViewer();
            break;
          case 'ArrowLeft':
            prevImage();
            break;
          case 'ArrowRight':
            nextImage();
            break;
          default:
            break;
        }
      }
    };

    document.addEventListener('keydown', handleKeyPress);
    return () => document.removeEventListener('keydown', handleKeyPress);
  }, [showImageViewer, selectedService, selectedImageIndex]);

  const nextImage = () => {
    if (selectedService && selectedService.images.length > 0) {
      setSelectedImageIndex((prev) =>
        prev === selectedService.images.length - 1 ? 0 : prev + 1
      );
    }
  };

  const prevImage = () => {
    if (selectedService && selectedService.images.length > 0) {
      setSelectedImageIndex((prev) =>
        prev === 0 ? selectedService.images.length - 1 : prev - 1
      );
    }
  };

  // Content rendering
  const renderContent = () => {
    const commonProps = {
      user,
      dashboardData,
      browsingService,
      messagingService,
      dashboardService,
      setActivePage: handleNavigation,
      onError: setError,
      updateDashboardData: setDashboardData,
      refreshFavoritesData
    };

    switch (activePage) {
      case "dashboard":
        return <SeekerDashboardOverview {...commonProps} />;

      case "browse":
        return (
          <BrowseServices
            {...commonProps}
            browseServices={browseServices}
            categories={categories}
            searchFilters={searchFilters}
            availableSubcategories={availableSubcategories}
            isLoadingServices={isLoadingServices}
            onFilterChange={handleFilterChange}
            onClearFilters={clearFilters}
            onServiceAction={handleServiceAction}
            onServiceDetails={fetchServiceDetails}
            onFetchServices={fetchBrowseServices}
            isServiceFavorited={isServiceFavorited}
          />
        );

      case "applicants":
        return <SeekerApplicants {...commonProps} />;

      case "bookings":
        return <SeekerBookingsPage {...commonProps} />;

      case "messages":
        return (
          <SeekerMessagingInterface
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
            messagingService={messagingService}
            messageDisplayManager={messageDisplayManager}
            debugManager={debugManager}
            error={error}
            newMessageIndicator={newMessageIndicator}
            jobPostContext={jobPostContext}
            onCloseJobPostModal={() => {
              setJobPostContext(null);
              // Also clean up localStorage
              if (jobPostContext?.listing_id) {
                // Find the provider_id for this job post to clean up the correct key
                const service = browseServices.find(s => s.listing_id === jobPostContext.listing_id);
                if (service?.provider_id) {
                  localStorage.removeItem(`jobContext_${service.provider_id}`);
                }
              }
            }}
          />
        );

      case "requests":
        return <SeekerMyRequests />;

      case "offered-services":
        return <SeekerMyServices {...commonProps} />;

      case "favorites":
        return <FavoritesSection onViewService={handleViewServiceFromFavorites} />;

      case "reviews":
        return <SeekerReviewsPage {...commonProps} />;

      case "notifications":
        return <SeekerNotificationsPage {...commonProps} />;

      case "analytics":
        return <SeekerAnalyticsPage {...commonProps} />;


      case "profile":
        return (
          <SeekerProfilePage
            {...commonProps}
            onEditProfile={() => setShowProfileEdit(true)}
            onManageSkills={() => setShowSkillsPreferences(true)}
            onUploadDocuments={() => setShowDocumentUpload(true)}
          />
        );

      default:
        return <div className="ss-content">Page not found</div>;
    }
  };

  if (isLoading) {
    return (
      <div className="ss-dashboard">
        <div className="loading-container">
          <div className="loading-spinner">Loading...</div>
        </div>
      </div>
    );
  }

  return (
    <div className="ss-dashboard">
      <aside className={`ss-sidebar ${isSidebarCollapsed ? 'collapsed' : ''}`}>
        <div className="ss-brand">
          <img src={matimatchLogo} alt="MatiMatch" className="ss-logo" />
        </div>
        
        <button 
          className="ss-collapse-btn" 
          onClick={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
          title={isSidebarCollapsed ? "Expand Sidebar" : "Collapse Sidebar"}
        >
          {isSidebarCollapsed ? '»' : '«'}
        </button>

        <nav className="ss-nav">
          {navigationItems.map((item) => (
            <button
              key={item.id}
              className={`ss-nav-item ${activePage === item.id ? 'active' : ''}`}
              onClick={() => handleNavigation(item.id)}
            >
              <span className="ss-nav-icon">
                {item.icon}
                {item.id === 'notifications' && (() => {
                  const unreadCount = dashboardData.notifications.filter(n => !n.is_read).length;
                  console.log('🔔 Seeker Sidebar Badge Debug:', {
                    totalNotifications: dashboardData.notifications.length,
                    unreadCount,
                    notifications: dashboardData.notifications
                  });
                  return unreadCount > 0 && (
                    <span className="seeker-notification-badge">{unreadCount}</span>
                  );
                })()}
              </span>
              <span className="ss-nav-label">{item.label}</span>
            </button>
          ))}
        </nav>

        <div className="ss-logout">
          <button className="ss-logout-btn" onClick={handleLogout}>
            <span className="ss-nav-icon">🚪</span>
            <span className="ss-nav-label">Logout</span>
          </button>
        </div>
      </aside>

      <main className="ss-main">
        <header className="ss-header">
          <div className="ss-username">
            Hello {user?.profile?.first_name || user?.username || 'User'}!
          </div>
          <div className="ss-header-actions">
            <button
              className="ss-icon-btn"
              onClick={() => {
                // Navigate to notifications section
                handleNavigation("notifications");
              }}
            >
              🔔
              {(() => {
                const unreadCount = dashboardData.notifications.filter(n => !n.is_read).length;
                console.log('🔔 Seeker Badge Debug:', {
                  totalNotifications: dashboardData.notifications.length,
                  unreadCount,
                  notifications: dashboardData.notifications
                });
                return unreadCount > 0 && (
                  <span className="seeker-notification-badge">{unreadCount}</span>
                );
              })()}
            </button>
            <button
              className="ss-icon-btn profile-btn"
              onClick={() => setShowProfilePopup(!showProfilePopup)}
              title="Profile Menu"
            >
              👤
            </button>
          </div>
        </header>

        {/* Profile Popup */}
        {showProfilePopup && (
          <div className="profile-popup">
            <div className="profile-popup-content">
              {console.log('🔍 DEBUG User object:', user)}
              {console.log('🔍 DEBUG User keys:', user ? Object.keys(user) : 'No user')}
              {!user ? (
                <div className="profile-loading">
                  <div className="loading-spinner">Loading profile...</div>
                </div>
              ) : (
                <>
              {/* Content continues below */}
              <div
                className="profile-banner"
                style={{
                  background: user?.banner_color || '#3b82f6',
                  background: `linear-gradient(135deg, ${user?.banner_color || '#3b82f6'}, ${user?.secondary_color || '#2563eb'})`
                }}
              >
                <div className="profile-avatar">
                  {user?.profile?.profile_picture ? (
                    <img
                      src={user.profile.profile_picture}
                      alt={`${user.profile.first_name || ''} ${user.profile.last_name || ''}`}
                      className="avatar-image"
                    />
                  ) : (
                    <div className="avatar-placeholder">
                      {user?.profile?.first_name?.[0] || user?.username?.[0] || user?.email?.[0] || 'U'}
                      {user?.profile?.last_name?.[0] || ''}
                    </div>
                  )}
                </div>
              </div>

              <div className="profile-info">
                <h3 className="profile-name">
                  {(() => {
                    const firstName = user?.profile?.first_name || user?.first_name || '';
                    const middleName = user?.profile?.middle_name || user?.middle_name || '';
                    const lastName = user?.profile?.last_name || user?.last_name || '';

                    const fullName = `${firstName} ${middleName} ${lastName}`.trim().replace(/\s+/g, ' ');

                    if (fullName) {
                      return fullName;
                    } else if (user?.username) {
                      return user.username;
                    } else {
                      return 'User';
                    }
                  })()}
                </h3>
                <p className="profile-email">{user?.email || 'No email available'}</p>
                {(user?.profile?.address || user?.profile?.barangay) && (
                  <p className="profile-location">
                    📍 {user.profile.address ? `${user.profile.address}, ` : ''}
                    {user.profile.barangay ? `Brgy. ${user.profile.barangay}, ` : ''}
                    {user.profile.city || 'Mati City'}
                  </p>
                )}
              </div>

              <div className="profile-actions">
                <button
                  className="popup-btn view-profile-btn"
                  onClick={() => {
                    setShowProfilePopup(false);
                    handleNavigation("profile");
                  }}
                >
                  👁️ View Profile
                </button>
                <button
                  className="popup-btn edit-profile-btn"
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

        <section className="ss-content">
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
        requiredDocuments={['national_id']}
      />

      {/* Service Details Modal */}
      {showServiceModal && selectedService && (
        <div className="service-modal-overlay" onClick={() => setShowServiceModal(false)}>
          <div className="service-modal" onClick={(e) => e.stopPropagation()}>
            <div className="service-modal-header">
              <h2>{selectedService.title}</h2>
              <button className="modal-close-btn" onClick={() => setShowServiceModal(false)}>✕</button>
            </div>

            <div className="service-modal-body">
              {/* Service Images Section - Independent */}
              {selectedService.images && selectedService.images.length > 0 && (
                <div className="modal-section wide-image-section">
                  <div className="section-label">Job Images</div>
                  <div className="section-content">
                    <div className="service-modal-images">
                      <div className="main-image-container">
                        <img
                          src={browsingService.getImageUrl(selectedService.images[selectedImageIndex]?.path)}
                          alt={selectedService.title}
                          className="modal-main-image"
                          onClick={() => setShowImageViewer(true)}
                        />
                        {selectedService.images.length > 1 && (
                          <>
                            <button
                              className="image-nav-btn modal-prev-btn"
                              onClick={(e) => {
                                e.stopPropagation();
                                setSelectedImageIndex(prev =>
                                  prev === 0 ? selectedService.images.length - 1 : prev - 1
                                );
                              }}
                            >
                              ‹
                            </button>
                            <button
                              className="image-nav-btn modal-next-btn"
                              onClick={(e) => {
                                e.stopPropagation();
                                setSelectedImageIndex(prev =>
                                  prev === selectedService.images.length - 1 ? 0 : prev + 1
                                );
                              }}
                            >
                              ›
                            </button>
                            <div className="image-counter">
                              {selectedImageIndex + 1} / {selectedService.images.length}
                            </div>
                          </>
                        )}
                      </div>
                      {selectedService.images.length > 1 && (
                        <div className="modal-image-thumbnails">
                          {selectedService.images.map((image, index) => (
                            <img
                              key={index}
                              src={browsingService.getImageUrl(image.path)}
                              alt={`${selectedService.title} ${index + 1}`}
                              className={`modal-thumbnail ${index === selectedImageIndex ? 'active' : ''}`}
                              onClick={() => setSelectedImageIndex(index)}
                            />
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}

              <div className="modal-content-grid">
                {/* Left Column - Service Description & Details */}
                <div className="modal-left-column">
                  {/* Service Description Section */}
                  <div className="modal-section">
                    <div className="section-label">Job Description</div>
                    <div className="section-content">
                      <p className="service-description-text">{selectedService.description}</p>
                    </div>
                  </div>

                  {/* Service Details Section */}
                  <div className="modal-section">
                    <div className="section-content">
                      <div className="details-row">
                        <div className="detail-column">
                          <div className="detail-item">
                            <span className="detail-label">CATEGORY:</span>
                            <span className="detail-value">{selectedService.category_name}</span>
                          </div>
                          <div className="detail-item">
                            <span className="detail-label">PRICE:</span>
                            <span className="detail-value">{browsingService.formatPrice(selectedService)}</span>
                          </div>
                          <div className="detail-item">
                            <span className="detail-label">DURATION:</span>
                            <span className="detail-value">
                              {selectedService.estimated_duration ?
                                `${selectedService.estimated_duration} ${selectedService.duration_unit || 'hours'}` :
                                '2.00 hours'
                              }
                            </span>
                          </div>
                          <div className="detail-item">
                            <span className="detail-label">AVAILABLE DATE:</span>
                            <span className="detail-value">
                              {selectedService.service_date ?
                                new Date(selectedService.service_date).toLocaleDateString() :
                                '9/6/2025'
                              }
                            </span>
                          </div>
                        </div>
                        <div className="detail-column">
                          <div className="detail-item">
                            <span className="detail-label">SUBCATEGORY:</span>
                            <span className="detail-value">{selectedService.subcategory_name || 'Appliance Repair'}</span>
                          </div>
                          <div className="detail-item">
                            <span className="detail-label">SERVICE TYPE:</span>
                            <span className="detail-value">{selectedService.pricing_type || 'fixed'}</span>
                          </div>
                          <div className="detail-item">
                            <span className="detail-label">LOCATION:</span>
                            <span className="detail-value">
                              {selectedService.service_barangay ? (
                                `${selectedService.service_barangay}, ${selectedService.service_city || 'City'}`
                              ) : selectedService.barangay ? (
                                `${selectedService.barangay}, ${selectedService.city || 'City'}`
                              ) : selectedService.service_location_address ? (
                                selectedService.service_location_address
                              ) : (
                                `${browsingService.formatServiceLocation(selectedService)} Location`
                              )}
                            </span>
                          </div>
                          <div className="detail-item">
                            <span className="detail-label">AVAILABLE TIME:</span>
                            <span className="detail-value">
                              {selectedService.service_time_needed || '02:00'}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Right Column - Service Provider */}
                <div className="modal-right-column">
                  {/* Provider Info Section */}
                  <div className="modal-section">
                    <div className="section-content">
                      <div className="provider-card">
                        <div className="provider-basic-info">
                          <h4 className="provider-name">{selectedService.provider_name}</h4>
                          <div className="provider-rating">
                            <span className="rating-star">⭐</span>
                            <span className="rating-text">New Provider</span>
                            <span className="review-count">(0 reviews)</span>
                          </div>
                          <p className="member-since">Member since: 9/12/2025</p>
                          <div className="provider-location">
                            <span className="location-icon">📍</span>
                            <span className="location-text">
                              {selectedService.provider_barangay && selectedService.provider_city && selectedService.provider_province ?
                                `${selectedService.provider_barangay}, ${selectedService.provider_city}, ${selectedService.provider_province}` :
                                selectedService.provider_barangay && selectedService.provider_city ?
                                `${selectedService.provider_barangay}, ${selectedService.provider_city}` :
                                selectedService.provider_location || 'Location not specified'
                              }
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Provider Contact Section */}
                  <div className="modal-section">
                    <div className="section-content">
                      <div className="provider-actions">
                        <button
                          className="action-btn message-provider-btn"
                          onClick={() => handleServiceAction(selectedService.listing_id, 'message')}
                        >
                          <span className="btn-icon">💬</span>
                          <span>Message Provider</span>
                        </button>
                        <button className="action-btn contact-btn">
                          <span className="btn-icon">📞</span>
                          <span>{selectedService.provider_phone || '09603454797'}</span>
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Actions Section */}
                  <div className="modal-section">
                    <div className="section-content">
                      <div className="action-buttons">
                        <button
                          className="action-btn apply-btn primary"
                          onClick={() => handleServiceAction(selectedService.listing_id, 'apply')}
                        >
                          <span className="btn-icon">✅</span>
                          <span>Apply for Service</span>
                        </button>
                        <button
                          className={`action-btn favorite-btn ${isServiceFavorited(selectedService.listing_id) ? 'favorited' : ''}`}
                          onClick={() => handleServiceAction(selectedService.listing_id, 'favorite')}
                        >
                          <span className="btn-icon">
                            {isServiceFavorited(selectedService.listing_id) ? '❤️' : '♡'}
                          </span>
                          <span>
                            {isServiceFavorited(selectedService.listing_id) ? 'Favorited' : 'Add to Favorites'}
                          </span>
                        </button>
                        <button className="action-btn report-btn">
                          <span className="btn-icon">🚩</span>
                          <span>Report</span>
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Image Viewer Modal */}
      {showImageViewer && selectedService && selectedService.images?.length > 0 && (
        <div className="image-viewer-overlay" onClick={closeImageViewer}>
          <div className="image-viewer" onClick={(e) => e.stopPropagation()}>
            <button className="image-viewer-close" onClick={closeImageViewer}>✕</button>
            <button className="image-nav-btn prev-btn" onClick={prevImage}>‹</button>
            <img
              src={browsingService.getImageUrl(selectedService.images[selectedImageIndex].path)}
              alt={selectedService.title}
              className="full-size-image"
            />
            <button className="image-nav-btn next-btn" onClick={nextImage}>›</button>
            <div className="image-counter">
              {selectedImageIndex + 1} / {selectedService.images.length}
            </div>
          </div>
        </div>
      )}

      {/* Logout Confirmation Modal */}
      <LogoutConfirmation
        isOpen={showLogoutConfirm}
        onConfirm={confirmLogout}
        onCancel={() => setShowLogoutConfirm(false)}
        userType="seeker"
      />

      {/* Favorite Notification */}
      <FavoriteNotification
        isVisible={showNotification}
        message={notificationMessage}
        type={notificationType}
        onClose={() => setShowNotification(false)}
      />
    </div>
  );
}