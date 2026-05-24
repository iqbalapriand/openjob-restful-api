const TokenManager = require('../utils/token');

const auth = (req, res, next) => {
  try {
    const header = req.headers.authorization;

    if (!header || !header.startsWith('Bearer ')) {
      const error = new Error('Missing authentication');
      error.statusCode = 401;
      throw error;
    }

    const token = header.replace('Bearer ', '');
    const payload = TokenManager.verifyAccessToken(token);
    req.auth = { id: payload.id };
    return next();
  } catch (error) {
    return next(error);
  }
};

module.exports = auth;
