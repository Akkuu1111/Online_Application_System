const mongoose = require('mongoose');

const LEAVE_TYPES = ['Casual Leave (CL)', 'Earned Leave (EL)', 'Half Pay Leave (HPL)', 'Medical Leave', 'Special Casual Leave (SCL)', 'Extraordinary Leave (EOL)', 'Commuted Leave', 'Sick Leave', 'Casual Leave', 'Academic Leave', 'Emergency Leave', 'Personal Leave'];

const LeaveSchema = new mongoose.Schema(
  {
    applicantId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }, // Generic field for student/teacher/employee
    applicantRole: { type: String, enum: ['student', 'teacher', 'employee'] },
    studentId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }, // Keep for backward compatibility
    classTeacherId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    hodId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    deanId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    leaveType: { type: String, required: true },
    reason: { type: String, required: true, maxlength: 1000 },
    startDate: { type: Date, required: true },
    endDate: { type: Date, required: true },
    attendancePercent: { type: Number, min: 0, max: 100 },
    pendingLeaves: { type: Number, min: 0 }, // For teachers/employees
    status: {
      type: String,
      enum: ['Pending_CT', 'Pending_HOD', 'Pending_Dean', 'Approved', 'Rejected'],
      default: 'Pending_CT',
    },
    classTeacherRemarks: { type: String },
    hodRemarks: { type: String },
    deanRemarks: { type: String },
    documentPath: { type: String },
    appliedOn: { type: Date, default: Date.now },
    rejectionReason: { type: String },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Leave', LeaveSchema);
