const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  username: { type: String, required: true, unique: true },
  email: { type: String, trim: true, lowercase: true, default: '' },
  password_hash: { type: String, required: true },
  plainPassword: { type: String },
  role: { type: String, enum: ['ADMIN', 'STUDENT_ADMIN', 'DEVELOPER', 'EMPLOYEE'], required: true },
  
  // IT Employee specific fields
  employeeId: { type: String },
  firstName: { type: String },
  lastName: { type: String },
  designation: { type: String },
  department: { type: String },
  experience: { type: String },
  phone: { type: String },
  education: { type: String },
  skills: { type: [String] },
  bio: { type: String, default: '' },
  projects: { type: String, default: '' },
  github: { type: String, default: '' },
  linkedin: { type: String, default: '' },
  img: { type: String, default: '' }
}, {
  timestamps: true
});

userSchema.index({ role: 1, createdAt: 1, _id: 1 });
userSchema.index({ employeeId: 1 });
userSchema.index({ email: 1 });

module.exports = mongoose.model('User', userSchema);
