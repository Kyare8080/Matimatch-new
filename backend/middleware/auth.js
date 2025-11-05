const User = require('../models/User');

const JWT_SECRET = process.env.JWT_SECRET || 'matimatch-super-secret-key-2025';

const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1]; // Bearer TOKEN

  if (!token) {
    return res.status(401).json({ message: 'Access token required' });
  }

  const decoded = User.verifyJWT(token);
  if (!decoded) {
    return res.status(403).json({ message: 'Invalid or expired token' });
  }
  
  req.user = {
    user_id: decoded.user_id || decoded.userId,
    userId: decoded.user_id || decoded.userId, // For compatibility with existing code
    email: decoded.email,
    user_type: decoded.user_type || decoded.userType
  };
  next();
};

module.exports = {
  authenticateToken
};