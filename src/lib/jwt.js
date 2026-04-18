const jwt = require('jsonwebtoken');

const secret = process.env.JWT_SECRET;
if (!secret || secret.length < 32) {
  throw new Error('JWT_SECRET must be set to a random string of at least 32 characters');
}

const expiresIn = process.env.JWT_EXPIRES_IN || '7d';

function signPayload(payload) {
  return jwt.sign(payload, secret, { expiresIn });
}

function verifyToken(token) {
  return jwt.verify(token, secret);
}

module.exports = { signPayload, verifyToken };
