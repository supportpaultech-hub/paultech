const mongoose = require('mongoose');

const resumeFileSchema = new mongoose.Schema({
  applicationId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'JobApplication',
    index: true
  },
  studentId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Student',
    index: true
  },
  filename: { type: String, required: true },
  contentType: { type: String, default: 'application/pdf' },
  size: { type: Number, default: 0 },
  data: { type: Buffer, required: true },
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('ResumeFile', resumeFileSchema);
