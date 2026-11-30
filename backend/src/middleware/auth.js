const jwt = require('jsonwebtoken');

/**
 * verifyToken middleware
 * Extracts Bearer token from Authorization header, verifies it,
 * and attaches decoded user payload to req.user.
 */
const verifyToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ success: false, message: 'Access denied. No token provided.' });
  }

  const token = authHeader.split(' ')[1];
  if (!token) {
    return res.status(401).json({ success: false, message: 'Access denied. Token missing.' });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'ecoquest_secret_key');
    // Attach user info: { id, email, role, institution_id }
    req.user = {
      id: decoded.id,
      email: decoded.email,
      role: decoded.role,
      institution_id: decoded.institution_id,
    };
    next();
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return res.status(401).json({ success: false, message: 'Token has expired.' });
    }
    return res.status(401).json({ success: false, message: 'Invalid token.' });
  }
};

module.exports = { verifyToken };
