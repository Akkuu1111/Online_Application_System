const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const ROLES = ['student', 'teacher', 'employee', 'hod', 'dean', 'admin'];
const GENDERS = ['Male', 'Female', 'Other'];

const UserSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true, minlength: 6 },
    role: { type: String, enum: ROLES, required: true },
    gender: { type: String, enum: GENDERS },
    rollNo: { type: String, trim: true }, // For students
    employeeId: { type: String, trim: true }, // For teachers/employees
    classTeacherId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    hodId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    deanId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }, // For teachers/employees
    active: { type: Boolean, default: true },
  },
  { timestamps: true }
);

UserSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

UserSchema.methods.comparePassword = async function (candidate) {
  return bcrypt.compare(candidate, this.password);
};

module.exports = mongoose.model('User', UserSchema);
