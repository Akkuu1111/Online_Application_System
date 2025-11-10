const { validationResult } = require('express-validator');
const User = require('../models/User');
const Leave = require('../models/Leave');

// POST /api/admin/create-user (admin only)
const createUser = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

    const { name, email, password, role, classTeacherId, hodId, deanId, gender, rollNo, employeeId } = req.body;
    const exists = await User.findOne({ email });
    if (exists) return res.status(409).json({ message: 'Email already in use' });

    // Validate student has teacher and HOD
    if (role === 'student') {
      if (!classTeacherId) {
        return res.status(400).json({ message: 'Class Teacher is required for students' });
      }
      if (!hodId) {
        return res.status(400).json({ message: 'HOD is required for students' });
      }
      // Verify teacher and HOD exist
      const teacher = await User.findById(classTeacherId);
      if (!teacher || teacher.role !== 'teacher') {
        return res.status(400).json({ message: 'Invalid Class Teacher selected' });
      }
      const hod = await User.findById(hodId);
      if (!hod || hod.role !== 'hod') {
        return res.status(400).json({ message: 'Invalid HOD selected' });
      }
    }

    // Validate teacher has Dean only; employee only Dean; HOD must have Dean
    if (role === 'teacher') {
      if (!deanId) {
        return res.status(400).json({ message: 'Dean is required for teachers' });
      }
      const dean = await User.findById(deanId);
      if (!dean || dean.role !== 'dean') {
        return res.status(400).json({ message: 'Invalid Dean selected' });
      }
      // Ensure no HOD linkage for teachers
      if (hodId) {
        // Ignore provided HOD by clearing later when saving
      }
    }

    if (role === 'employee') {
      if (!deanId) {
        return res.status(400).json({ message: 'Dean is required for employees' });
      }
      const dean = await User.findById(deanId);
      if (!dean || dean.role !== 'dean') {
        return res.status(400).json({ message: 'Invalid Dean selected' });
      }
    }

    if (role === 'hod') {
      if (!deanId) {
        return res.status(400).json({ message: 'Dean is required for HODs' });
      }
      const dean = await User.findById(deanId);
      if (!dean || dean.role !== 'dean') {
        return res.status(400).json({ message: 'Invalid Dean selected' });
      }
    }

    const userData = { name, email, password, role };
    if (gender) userData.gender = gender;
    if (rollNo) userData.rollNo = rollNo;
    if (employeeId) userData.employeeId = employeeId;
    if (classTeacherId) userData.classTeacherId = classTeacherId;
    if (hodId) userData.hodId = hodId;
    if (deanId) userData.deanId = deanId;

    const user = await User.create(userData);
    res.status(201).json({
      message: 'User created',
      user: { id: user._id, name: user.name, email: user.email, role: user.role },
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

// GET /api/admin/users
const getUsers = async (req, res) => {
  try {
    const { role } = req.query;
    let query = {};
    if (role) query.role = role;

    const users = await User.find(query)
      .select('-password')
      .populate('classTeacherId', 'name email')
      .populate('hodId', 'name email')
      .populate('deanId', 'name email')
      .sort({ createdAt: -1 });
    res.json(users);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

// GET /api/admin/stats
const getAdminStats = async (req, res) => {
  try {
    const users = await User.find();
    const leaves = await Leave.find();

    const stats = {
      users: {
        total: users.length,
        students: users.filter(u => u.role === 'student').length,
        teachers: users.filter(u => u.role === 'teacher').length,
        hods: users.filter(u => u.role === 'hod').length,
        deans: users.filter(u => u.role === 'dean').length,
        admins: users.filter(u => u.role === 'admin').length,
      },
      leaves: {
        total: leaves.length,
        approved: leaves.filter(l => l.status === 'Approved').length,
        rejected: leaves.filter(l => l.status === 'Rejected').length,
        pendingCT: leaves.filter(l => l.status === 'Pending_CT').length,
        pendingHOD: leaves.filter(l => l.status === 'Pending_HOD').length,
        pendingDean: leaves.filter(l => l.status === 'Pending_Dean').length,
      },
      roleActivity: {
        students: users.filter(u => u.role === 'student').length,
        teachers: users.filter(u => u.role === 'teacher').length,
        hods: users.filter(u => u.role === 'hod').length,
        deans: users.filter(u => u.role === 'dean').length,
        admins: users.filter(u => u.role === 'admin').length,
      }
    };

    res.json(stats);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

// PATCH /api/admin/users/:id
const updateUser = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, email, role, classTeacherId, hodId, deanId, active, gender, rollNo, employeeId } = req.body;

    const user = await User.findById(id);
    if (!user) return res.status(404).json({ message: 'User not found' });

    if (name) user.name = name;
    if (email) user.email = email;
    if (gender !== undefined) user.gender = gender;
    if (rollNo !== undefined) user.rollNo = rollNo;
    if (employeeId !== undefined) user.employeeId = employeeId;
    
    if (role) {
      user.role = role;
      // If changing to student, ensure teacher and HOD are set
      if (role === 'student' && (!classTeacherId || !hodId)) {
        return res.status(400).json({ message: 'Class Teacher and HOD are required for students' });
      }
      // If changing to teacher, ensure Dean is set (no HOD)
      if ((role === 'teacher') && (!deanId)) {
        return res.status(400).json({ message: 'Dean is required for teachers' });
      }
      // If changing to employee, ensure Dean is set
      if ((role === 'employee') && (!deanId)) {
        return res.status(400).json({ message: 'Dean is required for employees' });
      }
      // If changing to HOD, ensure Dean is set
      if ((role === 'hod') && (!deanId)) {
        return res.status(400).json({ message: 'Dean is required for HODs' });
      }
      // If changing from student, clear teacher
      if (role !== 'student') {
        user.classTeacherId = null;
      }
      // If role is teacher, ensure HOD is cleared (teacher links only to Dean)
      if (role === 'teacher') {
        user.hodId = null;
      }
      // If changing from teacher/employee/hod, clear dean
      if (role !== 'teacher' && role !== 'employee' && role !== 'hod') {
        user.deanId = null;
      }
    }
    
    if (classTeacherId !== undefined && classTeacherId !== null && classTeacherId !== '') {
      // Validate teacher exists
      const teacher = await User.findById(classTeacherId);
      if (!teacher || teacher.role !== 'teacher') {
        return res.status(400).json({ message: 'Invalid Class Teacher selected' });
      }
      user.classTeacherId = classTeacherId;
    } else if (classTeacherId === null || classTeacherId === '') {
      user.classTeacherId = null;
    }
    
    if (hodId !== undefined && hodId !== null && hodId !== '') {
      // Validate HOD exists
      const hod = await User.findById(hodId);
      if (!hod || hod.role !== 'hod') {
        return res.status(400).json({ message: 'Invalid HOD selected' });
      }
      user.hodId = hodId;
    } else if (hodId === null || hodId === '') {
      user.hodId = null;
    }
    
    if (deanId !== undefined && deanId !== null && deanId !== '') {
      // Validate Dean exists
      const dean = await User.findById(deanId);
      if (!dean || dean.role !== 'dean') {
        return res.status(400).json({ message: 'Invalid Dean selected' });
      }
      user.deanId = deanId;
    } else if (deanId === null || deanId === '') {
      user.deanId = null;
    }
    
    if (active !== undefined) user.active = active;

    await user.save();
    res.json({ message: 'User updated', user });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

// DELETE /api/admin/users/:id
const deleteUser = async (req, res) => {
  try {
    const { id } = req.params;
    const user = await User.findById(id);
    if (!user) return res.status(404).json({ message: 'User not found' });

    // Don't allow deleting admin users
    if (user.role === 'admin') {
      return res.status(400).json({ message: 'Cannot delete admin user' });
    }

    await User.findByIdAndDelete(id);
    res.json({ message: 'User deleted' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

module.exports = { createUser, getUsers, getAdminStats, updateUser, deleteUser };