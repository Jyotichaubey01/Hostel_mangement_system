const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
  },
  email: {
    type: String,
    required: true,
    unique: true,
  },
  password: {
    type: String,
    required: true,
  },
  role: {
    type: String,
    enum: ['admin', 'student', 'warden', 'director'],
    default: 'student',
  },
  studentId: {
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
}, { timestamps: true });

module.exports = mongoose.model('User', userSchema);