const Job = require('../models/Job');
const JobApplication = require('../models/JobApplication');
const Student = require('../models/Student');
const ResumeFile = require('../models/ResumeFile');
const fs = require('fs');
const path = require('path');
const { logActivity } = require('./activityController');
const { sendPaymentReceiptEmail } = require('../utils/mailer');
const {
  uploadResumeToCloudinary,
  saveResumeBufferToMongo,
  serveResumeStream
} = require('../utils/resumeHelper');
const { getOrSetCache, invalidateCache } = require('../utils/ttlCache');

let legacyApplicationTypeBackfilled = false;

// 1. Get all jobs & internships
exports.getJobs = async (req, res) => {
  try {
    const jobs = await getOrSetCache('jobs:all', () => Job.find().sort({ createdAt: -1 }).lean());
    res.json(jobs);
  } catch (err) {
    console.error('Error fetching jobs:', err);
    res.status(500).json({ error: 'Server error' });
  }
};

// 2. Create a new job or internship (Admin)
exports.createJob = async (req, res) => {
  try {
    const { title, type, location, experience, salary, description, requirements } = req.body;

    let parsedRequirements = [];
    if (requirements) {
      if (Array.isArray(requirements)) {
        parsedRequirements = requirements;
      } else if (typeof requirements === 'string') {
        try {
          parsedRequirements = JSON.parse(requirements);
        } catch (e) {
          parsedRequirements = requirements.split('\n').map(s => s.trim()).filter(Boolean);
        }
      }
    }

    const newJob = new Job({
      title,
      type: type === 'Internship' ? 'Internship' : 'Job',
      location: location || 'Jamshedpur / Remote',
      experience: experience || (type === 'Internship' ? 'Fresher / Student' : '0-2 Years'),
      salary: salary || (type === 'Internship' ? 'Stipend Provided' : 'Best in Industry'),
      description,
      requirements: parsedRequirements
    });

    await newJob.save();
    invalidateCache('jobs:all');
    res.status(201).json({ message: 'Career opening posted successfully', job: newJob });
  } catch (err) {
    console.error('Error creating job posting:', err);
    res.status(500).json({ error: err.message || 'Server error' });
  }
};

// 3. Update an existing job opening (Admin)
exports.updateJob = async (req, res) => {
  try {
    const { title, type, location, experience, salary, description, requirements } = req.body;
    const job = await Job.findById(req.params.id);
    if (!job) {
      return res.status(404).json({ error: 'Career opening not found' });
    }

    if (title !== undefined) job.title = title;
    if (type !== undefined) job.type = type === 'Internship' ? 'Internship' : 'Job';
    if (location !== undefined) job.location = location;
    if (experience !== undefined) job.experience = experience;
    if (salary !== undefined) job.salary = salary;
    if (description !== undefined) job.description = description;

    if (requirements !== undefined) {
      if (Array.isArray(requirements)) {
        job.requirements = requirements;
      } else if (typeof requirements === 'string') {
        try {
          job.requirements = JSON.parse(requirements);
        } catch (e) {
          job.requirements = requirements.split('\n').map(s => s.trim()).filter(Boolean);
        }
      }
    }

    await job.save();
    invalidateCache('jobs:all');
    res.json({ message: 'Career opening updated successfully', job });
  } catch (err) {
    console.error('Error updating job posting:', err);
    res.status(500).json({ error: err.message || 'Server error' });
  }
};

// 4. Delete a job posting (Admin)
exports.deleteJob = async (req, res) => {
  try {
    const job = await Job.findById(req.params.id);
    if (!job) {
      return res.status(404).json({ error: 'Opening not found' });
    }

    await Job.findByIdAndDelete(req.params.id);
    invalidateCache('jobs:all');
    res.json({ message: 'Opening deleted successfully' });
  } catch (err) {
    console.error('Error deleting job posting:', err);
    res.status(500).json({ error: 'Server error' });
  }
};

// 4. Candidate Applies for Job or Internship (Compulsory Resume Upload)
exports.applyForJob = async (req, res) => {
  try {
    const { 
      jobId, 
      jobTitle, 
      applicationType,
      candidateName, 
      candidateEmail, 
      candidatePhone, 
      domain, 
      duration, 
      joining_date, 
      college, 
      branch, 
      graduationYear, 
      experience, 
      technicalSkills,
      coverNote,
      mode,
      registrationFee,
      paymentStatus,
      paymentId,
      paymentMethod
    } = req.body;

    if (!candidateName || !candidateEmail || !candidatePhone || !jobTitle) {
      return res.status(400).json({ error: 'Candidate name, email, phone, and job title are required.' });
    }

    // Bulletproof determination of application type ('Job' vs 'Internship')
    const titleLower = (jobTitle || '').toLowerCase();
    const expLower = (experience || '').toLowerCase();
    const isInternKeywords = titleLower.includes('intern') || expLower.includes('student') || expLower.includes('batch') || expLower.includes('college');
    const isPaidInternship = Boolean(paymentId) || Number(registrationFee) > 0;

    let appType = applicationType;
    if (appType === 'Internship' || isPaidInternship || titleLower.includes('intern')) {
      appType = 'Internship';
    } else if (jobId) {
      try {
        const linkedJob = await Job.findById(jobId);
        if (linkedJob && linkedJob.type === 'Internship') {
          appType = 'Internship';
        } else {
          appType = appType === 'Job' ? 'Job' : (isInternKeywords ? 'Internship' : 'Job');
        }
      } catch (e) {
        appType = appType === 'Job' ? 'Job' : (isInternKeywords ? 'Internship' : 'Job');
      }
    } else if (appType === 'Job') {
      appType = 'Job';
    } else {
      appType = isInternKeywords ? 'Internship' : 'Job';
    }

    const isInternship = appType === 'Internship';

    if (!isInternship && !req.file) {
      return res.status(400).json({ error: 'Resume upload is compulsory. Please attach your PDF/DOC resume.' });
    }

    let resumePath = '';
    if (req.file) {
      resumePath = `/uploads/${req.file.filename}`;
      const cloudUrl = await uploadResumeToCloudinary(req.file.path);
      if (cloudUrl) {
        resumePath = cloudUrl;
      }
    }

    const applicationMode = (mode === 'Online' || mode === 'online') ? 'Online' : 'Offline';

    const newApplication = new JobApplication({
      jobId: jobId || null,
      applicationType: isInternship ? 'Internship' : 'Job',
      jobTitle,
      candidateName: (candidateName || '').trim(),
      candidateEmail: (candidateEmail || '').trim().toLowerCase(),
      candidatePhone: (candidatePhone || '').trim(),
      mode: applicationMode,
      domain: isInternship ? (domain || 'MERN stack') : (domain || ''),
      duration: isInternship ? (duration ? parseInt(duration, 10) : 2) : 0,
      joining_date: joining_date ? new Date(joining_date) : new Date(),
      college: college || '',
      branch: branch || '',
      graduationYear: graduationYear || '',
      experience: experience || (isInternship ? 'College Student' : 'Fresher'),
      technicalSkills: technicalSkills || '',
      coverNote: coverNote || '',
      resumeUrl: resumePath,
      localResumePath: req.file ? `/uploads/${req.file.filename}` : '',
      registrationFee: isInternship ? (registrationFee !== undefined ? parseInt(registrationFee, 10) : 1000) : 0,
      paymentStatus: isInternship ? (paymentStatus || 'Completed') : (paymentStatus || 'Exempted'),
      paymentId: isInternship ? (paymentId || '') : '',
      paymentMethod: isInternship ? (paymentMethod || 'UPI QR Scanner') : (paymentMethod || 'Direct Application'),
      status: 'Pending'
    });

    await newApplication.save();

    if (req.file) {
      // Persist resume binary permanently in MongoDB (survives container restarts & avoids Cloudinary ACL issues)
      await saveResumeBufferToMongo({
        file: req.file,
        applicationId: newApplication._id
      });
    }

    // Send Payment Receipt email (only for internships with paid registration fee)
    try {
      if (isInternship && (newApplication.paymentStatus === 'Completed') && newApplication.registrationFee > 0 && newApplication.paymentId) {
        sendPaymentReceiptEmail({
          candidateName: newApplication.candidateName,
          candidateEmail: newApplication.candidateEmail,
          jobTitle: newApplication.jobTitle,
          amount: newApplication.registrationFee || 1000,
          paymentId: newApplication.paymentId,
          paymentMethod: newApplication.paymentMethod
        }).catch(e => console.error('Error sending payment email:', e));
      }
    } catch (emailErr) {
      console.error('Error triggering payment receipt email:', emailErr);
    }

    // Log Activity for telemetry & audit trail
    try {
      await logActivity(
        isInternship ? 'New Internship Application' : 'New Job Application',
        `${candidateName} applied for ${jobTitle} (${candidateEmail})`,
        'user',
        candidateName
      );
    } catch (actErr) {
      console.error('Error logging application activity:', actErr);
    }

    res.status(201).json({ 
      message: isInternship ? 'Internship application submitted successfully!' : 'Job application submitted successfully! Our HR team will review your resume and contact you soon.', 
      application: newApplication 
    });
  } catch (err) {
    console.error('Error submitting job application:', err);
    res.status(500).json({ error: err.message || 'Failed to submit job application.' });
  }
};

// 5. Get All Candidate Applications (Admin)
exports.getApplications = async (req, res) => {
  try {
    // Run legacy backfill at most once per server process to avoid extra DB writes on every GET
    if (!legacyApplicationTypeBackfilled) {
      try {
        await Promise.all([
          JobApplication.updateMany(
            {
              applicationType: { $exists: false },
              $or: [
                { jobTitle: { $regex: /intern/i } },
                { experience: { $regex: /student|college|batch/i } }
              ]
            },
            { $set: { applicationType: 'Internship' } }
          ),
          JobApplication.updateMany(
            { applicationType: { $exists: false } },
            { $set: { applicationType: 'Job', domain: '' } }
          )
        ]);
        legacyApplicationTypeBackfilled = true;
      } catch (backfillErr) {
        console.error('Backfill error (non-fatal):', backfillErr);
      }
    }

    const filter = {};
    if (req.query.type) {
      filter.applicationType = req.query.type;
    }

    const applications = await JobApplication.find(filter).sort({ appliedAt: -1 }).lean();
    res.json(applications);
  } catch (err) {
    console.error('Error fetching job applications:', err);
    res.status(500).json({ error: 'Failed to fetch job applications' });
  }
};

// 6. Get/View Candidate Resume File (Admin Proxy & Secure Streaming)
exports.getResume = async (req, res) => {
  try {
    const application = await JobApplication.findById(req.params.id);
    if (!application || !application.resumeUrl) {
      return res.status(404).send('Resume file not found');
    }

    return await serveResumeStream({
      res,
      candidateName: application.candidateName,
      resumeUrl: application.resumeUrl,
      localResumePath: application.localResumePath,
      applicationId: application._id,
      studentId: application.studentId
    });
  } catch (err) {
    console.error('Error serving candidate resume:', err);
    res.status(500).send('Failed to serve candidate resume');
  }
};

// 7. Update Application Status (Admin: Shortlisted, Rejected, etc.)
exports.updateApplicationStatus = async (req, res) => {
  try {
    const { status } = req.body;
    const application = await JobApplication.findById(req.params.id);
    if (!application) {
      return res.status(404).json({ error: 'Application not found' });
    }

    if (status) application.status = status;
    await application.save();

    res.json({ message: 'Application status updated successfully', application });
  } catch (err) {
    console.error('Error updating application status:', err);
    res.status(500).json({ error: 'Failed to update application status' });
  }
};

// 8. Delete Application (Admin)
exports.deleteApplication = async (req, res) => {
  try {
    const application = await JobApplication.findById(req.params.id);
    if (!application) {
      return res.status(404).json({ error: 'Application not found' });
    }

    // Delete local resume if applicable
    if (application.resumeUrl && application.resumeUrl.startsWith('/uploads/')) {
      const fullPath = path.join(__dirname, '..', application.resumeUrl);
      if (fs.existsSync(fullPath)) {
        try { fs.unlinkSync(fullPath); } catch (e) {}
      }
    }

    await ResumeFile.deleteMany({ applicationId: application._id });
    await JobApplication.findByIdAndDelete(req.params.id);
    res.json({ message: 'Application deleted successfully' });
  } catch (err) {
    console.error('Error deleting application:', err);
    res.status(500).json({ error: 'Failed to delete application' });
  }
};

// 9. Student Admin Accepts Application, Creates Student & Dispatches Offer Letter
exports.acceptApplication = async (req, res) => {
  try {
    const application = await JobApplication.findById(req.params.id);
    if (!application) {
      return res.status(404).json({ error: 'Application not found' });
    }

    const Certificate = require('../models/Certificate');

    // Auto-generate sequential Certificate Number starting from PSS/2026/001
    const existingCerts = await Certificate.find({}, { certificateNo: 1 });
    const existingStudents = await Student.find({}, { 'certificate.certificateNo': 1 });

    let maxNum = 0;
    const regex = /PSS\/2026\/(\d+)/i;
    const checkNum = (str) => {
      if (str) {
        const m = str.toString().match(regex);
        if (m) {
          const val = parseInt(m[1], 10);
          if (!isNaN(val) && val > maxNum) maxNum = val;
        }
      }
    };
    existingCerts.forEach(c => checkNum(c.certificateNo));
    existingStudents.forEach(s => checkNum(s.certificate?.certificateNo));

    let nextVal = maxNum + 1;
    let certNo = `PSS/2026/${String(nextVal).padStart(3, '0')}`;
    while (
      (await Certificate.exists({ certificateNo: certNo })) ||
      (await Student.exists({ 'certificate.certificateNo': certNo }))
    ) {
      nextVal++;
      certNo = `PSS/2026/${String(nextVal).padStart(3, '0')}`;
    }

    const joinDate = application.joining_date ? new Date(application.joining_date) : new Date();
    const durationMonths = application.duration ? parseInt(application.duration, 10) : 2;
    const endDate = new Date(joinDate);
    endDate.setMonth(endDate.getMonth() + durationMonths);

    // Find if student exists with email or create new
    let student = null;
    if (application.candidateEmail) {
      student = await Student.findOne({ email: application.candidateEmail.toLowerCase() });
    }

    if (!student) {
      student = await Student.create({
        name: application.candidateName,
        email: application.candidateEmail ? application.candidateEmail.toLowerCase() : '',
        phone: application.candidatePhone || '',
        domain: application.domain || 'MERN stack',
        joining_date: joinDate,
        duration: durationMonths,
        mode: application.mode || 'Offline',
        college: application.college || '',
        branch: application.branch || '',
        graduationYear: application.graduationYear || '',
        resumeUrl: application.resumeUrl || '',
        applicationId: application._id,
        status: 'Active',
        certificate: {
          certificateNo: certNo,
          startDate: joinDate,
          endDate: endDate,
          issueDate: new Date()
        }
      });

      // Sync Certificate collection
      try {
        await Certificate.create({
          certificateNo: student.certificate.certificateNo,
          candidateName: student.name,
          email: student.email ? student.email.toLowerCase() : '',
          phone: student.phone || '',
          domain: student.domain,
          startDate: student.certificate.startDate,
          endDate: student.certificate.endDate,
          issueDate: student.certificate.issueDate,
          duration: `${durationMonths} Months`
        });
      } catch (certErr) {
        console.error('Error auto-syncing Certificate in acceptApplication:', certErr);
      }
    } else {
      student.status = 'Active';
      student.domain = application.domain || student.domain;
      student.joining_date = joinDate;
      student.duration = durationMonths;
      student.applicationId = application._id;
      if (application.college) student.college = application.college;
      if (application.branch) student.branch = application.branch;
      if (application.graduationYear) student.graduationYear = application.graduationYear;
      if (application.resumeUrl) student.resumeUrl = application.resumeUrl;
      await student.save();
    }

    // Dispatch official Offer Letter Email
    let emailSent = false;
    if (student.email) {
      try {
        const { sendWelcomeEmail } = require('../utils/mailer');
        await sendWelcomeEmail(student);
        emailSent = true;
      } catch (mailErr) {
        console.error('Error sending offer letter email:', mailErr);
      }
    }

    application.status = 'Accepted';
    application.studentId = student._id;
    application.offerLetterSent = emailSent;
    application.offerLetterSentAt = new Date();
    await application.save();

    // Log Activity
    try {
      await logActivity(
        'Student Application Accepted & Offer Letter Sent',
        `Mrs. Daljeet accepted ${application.candidateName} for ${application.domain || 'Internship'}. Offer Letter dispatched to ${application.candidateEmail}.`,
        'student',
        'Student Admin'
      );
    } catch (actErr) {
      console.error('Error logging accept activity:', actErr);
    }

    res.json({
      success: true,
      message: `Student application accepted successfully! Registered into Student Directory and official Offer Letter email sent to ${student.email}.`,
      student,
      application
    });
  } catch (err) {
    console.error('Error in acceptApplication:', err);
    res.status(500).json({ error: err.message || 'Failed to accept student application' });
  }
};

// 10. Student Admin Rejects Application
exports.rejectApplication = async (req, res) => {
  try {
    const application = await JobApplication.findById(req.params.id);
    if (!application) {
      return res.status(404).json({ error: 'Application not found' });
    }

    application.status = 'Rejected';
    await application.save();

    res.json({ success: true, message: 'Application rejected', application });
  } catch (err) {
    console.error('Error in rejectApplication:', err);
    res.status(500).json({ error: 'Failed to reject application' });
  }
};

// 11. Download / Preview Offer Letter PDF for an Application
exports.downloadOfferLetter = async (req, res) => {
  try {
    const application = await JobApplication.findById(req.params.id);
    if (!application) {
      return res.status(404).json({ error: 'Application not found' });
    }

    const { generateOfferLetterPdfBuffer } = require('../utils/pdfGenerator');
    const studentData = {
      name: application.candidateName,
      email: application.candidateEmail,
      phone: application.candidatePhone,
      domain: application.jobTitle,
      date: application.appliedAt || new Date(),
      joining_date: new Date(),
      duration: 2
    };

    const pdfResult = await generateOfferLetterPdfBuffer(studentData);
    if (!pdfResult.success || !pdfResult.pdfBuffer) {
      return res.status(500).json({ error: pdfResult.error || 'Failed to generate Offer Letter PDF' });
    }

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `inline; filename="${pdfResult.filename}"`);
    return res.send(pdfResult.pdfBuffer);
  } catch (err) {
    console.error('Error generating offer letter PDF for application:', err);
    res.status(500).json({ error: 'Failed to generate Offer Letter PDF' });
  }
};



