const express = require('express');
const { body } = require('express-validator');
const { protect } = require('../middleware/auth');
const { authorizeRoles } = require('../middleware/roles');
const { register, login, me } = require('../controllers/authController');

const router = express.Router();

// Admin creates users
router.post(
  '/register',
  protect,
  authorizeRoles('admin'),
  [
    body('name').isString().trim().notEmpty(),
    body('email').isEmail().normalizeEmail(),
    body('password').isLength({ min: 6 }),
    body('role').isIn(['student', 'teacher', 'hod', 'admin']),
    body('classTeacherId').optional().isString(),
    body('hodId').optional().isString(),
  ],
  register
);

// Public login
router.post('/login', [body('email').isEmail(), body('password').notEmpty()], login);

// Current user profile
router.get('/me', protect, me);

module.exports = router;
