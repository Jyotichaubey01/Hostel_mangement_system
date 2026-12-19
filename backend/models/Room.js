const mongoose = require('mongoose');

const roomSchema = new mongoose.Schema({
  roomNumber: {
    type: String,
    required: true,
    unique: true,
  },
  block: {
    type: String,
    required: true,
  },
  hostelName: {
    type: String,
    default: 'HostelHub Central Residences',
  },
  acType: {
    type: String,
    enum: ['AC', 'Non-AC'],
    default: 'Non-AC',
  },
  floor: {
    type: Number,
    required: true,
  },
  capacity: {
    type: Number,
    required: true,
  },
  occupiedBeds: {
    type: Number,
    default: 0,
  },
  status: {
    type: String,
    enum: ['available', 'full', 'maintenance'],
    default: 'available',
  },
  maintenanceNotes: {
    type: String,
    default: '',
  },
  lastInspectedAt: {
    type: Date,
    default: null,
  },
  inspectionRemarks: {
    type: String,
    default: '',
  },
  side: {
    type: String,
    enum: ['Left Side', 'Right Side', 'Left', 'Right'],
    default: 'Left Side',
  },
  view: {
    type: String,
    enum: ['Garden View', 'Road View', 'Courtyard View', 'Open View'],
    default: 'Garden View',
  },
  facilities: {
    type: [String],
    default: ['High-speed Wi-Fi', 'Study Table & Chair', 'Wardrobe', 'Fan'],
  },
  occupants: [
    {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
  ],
  allocationHistory: [
    {
      student: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
      studentName: String,
      action: { type: String, enum: ['allocated', 'transferred', 'vacated'], default: 'allocated' },
      date: { type: Date, default: Date.now },
    },
  ],
  type: {
    type: String,
    enum: ['single', 'double', 'triple', 'dormitory'],
    default: 'double',
  },
}, { timestamps: true });

module.exports = mongoose.model('Room', roomSchema);
