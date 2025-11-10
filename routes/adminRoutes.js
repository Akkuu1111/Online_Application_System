const express = require('express');
const { body } = require('express-validator');
const { protect } = require('../middleware/auth');
const { authorizeRoles } = require('../middleware/roles');
const { createUser, getUsers, getAdminStats, updateUser, deleteUser } = require('../controllers/adminController');

const router = express.Router();

router.post(
  '/create-user',
  protect,
  authorizeRoles('admin'),
  [
    body('name').isString().trim().notEmpty(),
    body('email').isEmail().normalizeEmail(),
    body('password').isLength({ min: 6 }),
    body('role').isIn(['student', 'teacher', 'hod', 'dean', 'admin', 'employee']),
    body('classTeacherId').optional().isString(),
    body('hodId').optional().isString(),
    body('deanId').optional().isString(),
    body('gender').optional().isIn(['Male', 'Female', 'Other']),
    body('rollNo').optional().isString().trim(),
    body('employeeId').optional().isString().trim(),
  ],
  createUser
);

router.get('/users', protect, authorizeRoles('admin'), getUsers);
router.get('/stats', protect, authorizeRoles('admin'), getAdminStats);
router.patch('/users/:id', protect, authorizeRoles('admin'), updateUser);
router.delete('/users/:id', protect, authorizeRoles('admin'), deleteUser);

module.exports = router;
