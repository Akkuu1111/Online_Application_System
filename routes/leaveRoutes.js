const express = require('express');
const path = require('path');
const multer = require('multer');
const { body } = require('express-validator');
const { protect } = require('../middleware/auth');
const { authorizeRoles } = require('../middleware/roles');
const { applyLeave, approveLeave, rejectLeave, deleteLeave, getMyLeaves, getPendingLeaves, getAllLeaves, getLeaveStats, getStudentStats } = require('../controllers/leaveController');

const router = express.Router();

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, path.join(__dirname, '..', 'public', 'uploads')),
  filename: (req, file, cb) => {
    const unique = Date.now() + '-' + Math.round(Math.random() * 1e9);
    const ext = path.extname(file.originalname) || '';
    cb(null, `${unique}${ext}`);
  },
});
const upload = multer({ storage });

router.post(
  '/apply',
  protect,
  authorizeRoles('student', 'teacher', 'employee', 'hod'),
  upload.single('document'),
  [
    body('leaveType').isString().trim().notEmpty(),
    body('reason').isString().trim().notEmpty(),
    body('startDate').isISO8601(),
    body('endDate').isISO8601(),
    body('attendancePercent').optional({ checkFalsy: true }).isFloat({ min: 0, max: 100 }),
    body('pendingLeaves').optional({ checkFalsy: true }).isInt({ min: 0 }),
  ],
  applyLeave
);

router.patch('/approve/:id', protect, authorizeRoles('teacher', 'hod', 'dean'), approveLeave);
router.patch('/reject/:id', protect, authorizeRoles('teacher', 'hod', 'dean'), rejectLeave);
router.delete('/:id', protect, authorizeRoles('student', 'teacher', 'employee', 'hod'), deleteLeave);
router.get('/list', protect, authorizeRoles('student', 'teacher', 'employee', 'hod'), getMyLeaves);
router.get('/pending', protect, authorizeRoles('teacher', 'hod', 'dean'), getPendingLeaves);
router.get('/all', protect, authorizeRoles('teacher', 'hod', 'dean'), getAllLeaves);
router.get('/stats', protect, getLeaveStats);
router.get('/student-stats/:studentId', protect, authorizeRoles('teacher', 'hod'), getStudentStats);

module.exports = router;
