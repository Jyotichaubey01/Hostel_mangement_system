const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true,
  },
  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true,
  },
  password: {
    type: String,
    required: true,
  },
  role: {
    type: String,
    enum: ['admin', 'student', 'warden', 'director', 'parent'],
    default: 'student',
  },
  linkedStudent: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null,
  },
  studentId: {
    type: String,
    default: '',
  },
  profilePhoto: {
    type: String,
    default: '',
  },
  phone: {
    type: String,
    default: '',
  },
  roomNumber: {
    type: String,
    default: '',
  },
  block: {
    type: String,
    default: 'Block A',
  },
  course: {
    type: String,
    default: 'B.Tech',
  },
  department: {
    type: String,
    default: 'Computer Science',
  },
  year: {
    type: String,
    default: '3rd Year',
  },
  bloodGroup: {
    type: String,
    default: 'O+',
  },
  emergencyContact: {
    type: String,
    default: '',
  },
  parentName: {
    type: String,
    default: '',
  },
  parentPhone: {
    type: String,
    default: '',
  },
  parentEmail: {
    type: String,
    default: '',
  },
  status: {
    type: String,
    enum: ['active', 'inactive'],
    default: 'active',
  },
  admissionDate: {
    type: Date,
    default: Date.now,
  },
  dischargeDate: {
    type: Date,
    default: null,
  },
  roomHistory: [
    {
      roomNumber: String,
      block: String,
      allocatedAt: { type: Date, default: Date.now },
      vacatedAt: { type: Date, default: null },
    },
  ],
  resetPasswordToken: {
    type: String,
    default: null,
  },
  resetPasswordExpires: {
    type: Date,
    default: null,
  },
}, { timestamps: true });

module.exports = mongoose.model('User', userSchema);
