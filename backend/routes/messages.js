// messages.js - Messages and Conversations routes for MatiMatch
const express = require('express');
const router = express.Router();
const { authenticateToken: verifyToken } = require('../middleware/auth');
const { pool } = require('../config/database');

// DEBUG: Simple test endpoint
router.get('/debug/:conversationId', verifyToken, async (req, res) => {
  try {
    console.log('🔍 DEBUG endpoint hit with:', {
      conversationId: req.params.conversationId,
      userId: req.user?.userId || req.user?.user_id,
      userObject: req.user
    });

    res.json({
      success: true,
      message: 'Debug endpoint working',
      conversationId: req.params.conversationId,
      userId: req.user?.userId || req.user?.user_id,
      userObject: req.user
    });
  } catch (error) {
    console.error('❌ Debug endpoint error:', error);
    res.status(500).json({ message: 'Debug endpoint failed', error: error.message });
  }
});

// GET /api/messages/conversations - Get all conversations for the authenticated user
router.get('/conversations', verifyToken, async (req, res) => {
  try {
    const userId = req.user.userId;
    console.log('Fetching conversations for user:', userId, 'User object:', req.user);

    const query = `
      SELECT
        c.conversation_id,
        c.participant_1_id,
        c.participant_2_id,
        c.booking_id,
        c.last_message_at,
        c.created_at,
        CASE
          WHEN c.participant_1_id = ? THEN CONCAT(up2.first_name, ' ', up2.last_name)
          ELSE CONCAT(up1.first_name, ' ', up1.last_name)
        END as other_person_name,
        CASE
          WHEN c.participant_1_id = ? THEN up2.profile_picture
          ELSE up1.profile_picture
        END as other_person_profile_picture,
        CASE
          WHEN c.participant_1_id = ? THEN c.participant_2_id
          ELSE c.participant_1_id
        END as other_person_id,
        CASE
          WHEN c.participant_1_id = ? THEN u2.user_type
          ELSE u1.user_type
        END as other_person_type,
        m.message_text as last_message,
        m.message_type as last_message_type,
        m.sender_id as last_message_sender_id,
        COUNT(CASE WHEN m2.is_read = 0 AND m2.sender_id != ? THEN 1 END) as unread_count
      FROM conversations c
      LEFT JOIN users u1 ON c.participant_1_id = u1.user_id
      LEFT JOIN users u2 ON c.participant_2_id = u2.user_id
      LEFT JOIN user_profiles up1 ON c.participant_1_id = up1.user_id
      LEFT JOIN user_profiles up2 ON c.participant_2_id = up2.user_id
      LEFT JOIN messages m ON c.conversation_id = m.conversation_id
        AND m.created_at = (SELECT MAX(created_at) FROM messages WHERE conversation_id = c.conversation_id)
      LEFT JOIN messages m2 ON c.conversation_id = m2.conversation_id
      WHERE (c.participant_1_id = ? OR c.participant_2_id = ?)
      GROUP BY c.conversation_id, c.participant_1_id, c.participant_2_id, c.booking_id,
               c.last_message_at, c.created_at, m.message_text, m.message_type, m.sender_id
      ORDER BY c.last_message_at DESC
    `;

    const [results] = await pool.execute(query, [userId, userId, userId, userId, userId, userId, userId]);
    console.log('Found conversations:', results.length);

    res.json({
      success: true,
      conversations: results
    });
  } catch (error) {
    console.error('Get conversations error:', error);
    res.status(500).json({ message: 'Failed to fetch conversations' });
  }
});

// GET /api/messages/conversations/:conversationId - Get messages in a specific conversation
router.get('/conversations/:conversationId', verifyToken, async (req, res) => {
  try {
    const { conversationId } = req.params;
    const { limit = 50, offset = 0 } = req.query;
    const userId = req.user.userId;

    console.log('🔍 Authenticated messages request for conversation:', conversationId, 'by user:', userId);

    // First, verify the user is a participant in this conversation
    const verifyQuery = `
      SELECT conversation_id, participant_1_id, participant_2_id
      FROM conversations
      WHERE conversation_id = ? AND (participant_1_id = ? OR participant_2_id = ?)
    `;

    console.log('🔍 About to execute verification query with params:', [conversationId, userId, userId]);
    const [verifyResults] = await pool.execute(verifyQuery, [conversationId, userId, userId]);
    console.log('✅ Verification query executed successfully:', verifyResults);

    console.log('Conversation verification:', {
      conversationId,
      userId,
      verifyResults
    });

    if (verifyResults.length === 0) {
      console.log('Access denied - user not participant in conversation');
      return res.status(403).json({ message: 'Access denied to this conversation' });
    }

    // Get messages with sender info
    const limitInt = parseInt(limit) || 50;
    const offsetInt = parseInt(offset) || 0;

    // Validate limit and offset to prevent SQL injection
    if (limitInt <= 0 || limitInt > 1000) {
      return res.status(400).json({ message: 'Invalid limit parameter' });
    }
    if (offsetInt < 0) {
      return res.status(400).json({ message: 'Invalid offset parameter' });
    }

    const messagesQuery = `
      SELECT
        m.message_id,
        m.conversation_id,
        m.sender_id,
        m.message_type,
        m.message_text,
        m.file_path,
        m.file_name,
        m.is_read,
        m.read_at,
        m.created_at,
        CONCAT(up.first_name, ' ', up.last_name) as sender_name,
        up.profile_picture as sender_profile_picture,
        u.user_type as sender_type
      FROM messages m
      LEFT JOIN users u ON m.sender_id = u.user_id
      LEFT JOIN user_profiles up ON m.sender_id = up.user_id
      WHERE m.conversation_id = ?
      ORDER BY m.created_at DESC
      LIMIT ${limitInt} OFFSET ${offsetInt}
    `;

    console.log('Fetching messages with params:', { conversationId, limitInt, offsetInt });
    console.log('🔍 About to execute messages query...');

    const [messages] = await pool.execute(messagesQuery, [conversationId]);
    console.log('✅ Messages query executed successfully, found:', messages.length, 'messages');

    // Mark messages as read for the current user
    const markReadQuery = `
      UPDATE messages
      SET is_read = 1, read_at = NOW()
      WHERE conversation_id = ? AND sender_id != ? AND is_read = 0
    `;

    await pool.execute(markReadQuery, [conversationId, userId]);

    res.json({
      success: true,
      messages: messages.reverse() // Reverse to show oldest first
    });
  } catch (error) {
    console.error('❌ Get messages error:', error);
    console.error('🔍 Error details:', {
      message: error.message,
      code: error.code,
      errno: error.errno,
      sql: error.sql,
      stack: error.stack.split('\n').slice(0, 5),
      conversationId: req.params.conversationId,
      userId: req.user?.userId,
      requestUrl: req.url,
      method: req.method
    });
    res.status(500).json({ message: 'Failed to fetch messages', error: error.message });
  }
});

// POST /api/messages/conversations - Create or get existing conversation
router.post('/conversations', verifyToken, async (req, res) => {
  try {
    const userId = req.user.userId;
    const { participantId, bookingId = null } = req.body;

    console.log('Creating conversation:', { userId, participantId, bookingId });

    if (!participantId) {
      return res.status(400).json({ message: 'Participant ID is required' });
    }

    if (participantId == userId) {
      return res.status(400).json({ message: 'Cannot create conversation with yourself' });
    }

    // Check if conversation already exists
    const checkQuery = `
      SELECT conversation_id
      FROM conversations
      WHERE ((participant_1_id = ? AND participant_2_id = ?) OR
             (participant_1_id = ? AND participant_2_id = ?))
      AND (booking_id = ? OR (booking_id IS NULL AND ? IS NULL))
    `;

    const [existing] = await pool.execute(checkQuery, [userId, participantId, participantId, userId, bookingId, bookingId]);

    if (existing.length > 0) {
      console.log('Found existing conversation:', existing[0].conversation_id);
      // Return existing conversation
      return res.json({
        success: true,
        conversation_id: existing[0].conversation_id,
        created: false
      });
    }

    // Create new conversation
    const createQuery = `
      INSERT INTO conversations (participant_1_id, participant_2_id, booking_id, last_message_at)
      VALUES (?, ?, ?, NOW())
    `;

    const [result] = await pool.execute(createQuery, [userId, participantId, bookingId]);
    console.log('Created new conversation:', result.insertId);

    res.json({
      success: true,
      conversation_id: result.insertId,
      created: true
    });
  } catch (error) {
    console.error('Create conversation error:', error);
    res.status(500).json({ message: 'Failed to create conversation' });
  }
});

// POST /api/messages/send - Send a message
router.post('/send', verifyToken, async (req, res) => {
  try {
    const userId = req.user.userId;
    const { conversationId, messageText, messageType = 'text' } = req.body;

    console.log('Sending message:', { userId, conversationId, messageText, messageType });

    if (!conversationId || !messageText) {
      return res.status(400).json({ message: 'Conversation ID and message text are required' });
    }

    // Verify user is participant in this conversation
    const verifyQuery = `
      SELECT conversation_id
      FROM conversations
      WHERE conversation_id = ? AND (participant_1_id = ? OR participant_2_id = ?)
    `;

    const [verifyResults] = await pool.execute(verifyQuery, [conversationId, userId, userId]);

    if (verifyResults.length === 0) {
      return res.status(403).json({ message: 'Access denied to this conversation' });
    }

    // Insert new message
    const messageQuery = `
      INSERT INTO messages (conversation_id, sender_id, message_type, message_text, created_at)
      VALUES (?, ?, ?, ?, NOW())
    `;

    const [result] = await pool.execute(messageQuery, [conversationId, userId, messageType, messageText]);

    // Update conversation last_message_at
    const updateConvQuery = `
      UPDATE conversations
      SET last_message_at = NOW()
      WHERE conversation_id = ?
    `;

    await pool.execute(updateConvQuery, [conversationId]);

    // Get the created message with sender info
    const getMessageQuery = `
      SELECT
        m.message_id,
        m.conversation_id,
        m.sender_id,
        m.message_type,
        m.message_text,
        m.file_path,
        m.file_name,
        m.is_read,
        m.read_at,
        m.created_at,
        CONCAT(up.first_name, ' ', up.last_name) as sender_name,
        up.profile_picture as sender_profile_picture,
        u.user_type as sender_type
      FROM messages m
      LEFT JOIN users u ON m.sender_id = u.user_id
      LEFT JOIN user_profiles up ON m.sender_id = up.user_id
      WHERE m.message_id = ?
    `;

    const [messageResults] = await pool.execute(getMessageQuery, [result.insertId]);

    res.json({
      success: true,
      message: messageResults[0]
    });
  } catch (error) {
    console.error('Send message error:', error);
    res.status(500).json({ message: 'Failed to send message' });
  }
});

// GET /api/messages/unread-count - Get unread message count for user
router.get('/unread-count', verifyToken, async (req, res) => {
  try {
    const userId = req.user.userId;

    const query = `
      SELECT COUNT(*) as unread_count
      FROM messages m
      JOIN conversations c ON m.conversation_id = c.conversation_id
      WHERE (c.participant_1_id = ? OR c.participant_2_id = ?)
        AND m.sender_id != ?
        AND m.is_read = 0
    `;

    const [results] = await pool.execute(query, [userId, userId, userId]);

    res.json({
      success: true,
      unread_count: results[0].unread_count
    });
  } catch (error) {
    console.error('Unread count error:', error);
    res.status(500).json({ message: 'Failed to get unread count' });
  }
});

module.exports = router;