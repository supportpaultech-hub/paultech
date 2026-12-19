import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { createPortal } from 'react-dom';
import axios from 'axios';
import { API_BASE_URL } from '../student-app/config';
import { dedupedGet } from '../utils/apiCache';
import { 
  Briefcase, 
  GraduationCap, 
  MapPin, 
  Clock, 
  CheckCircle2, 
  Send, 
  Mail, 
  ArrowRight,
  FileText,
  Upload,
  X,
  ShieldCheck,
  AlertCircle,
  ChevronDown,
  ChevronUp
} from 'lucide-react';
import { CardGridSkeleton } from '../components/SkeletonLoader';

const Careers = () => {
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);

  // Application Modal State
  const [selectedJob, setSelectedJob] = useState(null);
  const [showJobDetailsInModal, setShowJobDetailsInModal] = useState(false);
  const [candidateName, setCandidateName] = useState('');
  const [candidateEmail, setCandidateEmail] = useState('');
  const [candidatePhone, setCandidatePhone] = useState('');
  const [experience, setExperience] = useState('0-2 Years');
  const [coverNote, setCoverNote] = useState('');
  const [resumeFile, setResumeFile] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitSuccess, setSubmitSuccess] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    fetchJobs();
  }, []);

  const fetchJobs = async () => {
    try {
      setLoading(true);
      const res = await dedupedGet(`${API_BASE_URL}/api/jobs`, { ttlMs: 30000 });
      setJobs(res.data || []);
    } catch (err) {
      console.error('Error fetching careers:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleOpenApplyModal = (job, showDetails = false) => {
    setSelectedJob(job);
    setShowJobDetailsInModal(Boolean(showDetails && job?._id));
    setCandidateName('');
    setCandidateEmail('');
    setCandidatePhone('');
    setExperience('0-2 Years');
    setCoverNote('');
    setResumeFile(null);
    setSubmitSuccess(false);
    setErrorMsg('');
  };

  const handleCloseModal = () => {
    setSelectedJob(null);
    setShowJobDetailsInModal(false);
    setSubmitSuccess(false);
    setErrorMsg('');
  };

  const handleApplySubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    if (!candidateName || !candidateEmail || !candidatePhone) {
      setErrorMsg('Please fill in your name, email, and phone number.');
      return;
    }

    if (!resumeFile) {
      setErrorMsg('Resume upload is COMPULSORY. Please attach your PDF or DOC resume file.');
      return;
    }

    try {
      setSubmitting(true);
      const formData = new FormData();
      if (selectedJob && selectedJob._id) {
        formData.append('jobId', selectedJob._id);
      }
      const isIntern = selectedJob?.type === 'Internship' || (selectedJob?.title || '').toLowerCase().includes('intern');
      formData.append('applicationType', isIntern ? 'Internship' : 'Job');
      formData.append('jobTitle', selectedJob ? selectedJob.title : 'General Application');
      formData.append('candidateName', candidateName);
      formData.append('candidateEmail', candidateEmail);
      formData.append('candidatePhone', candidatePhone);
      formData.append('domain', '');
      formData.append('experience', experience);
      formData.append('coverNote', coverNote);
      formData.append('resume', resumeFile);

      await axios.post(`${API_BASE_URL}/api/jobs/apply`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });

      setSubmitSuccess(true);
    } catch (err) {
      console.error('Error applying for job:', err);
      setErrorMsg(err.response?.data?.error || 'Failed to submit application. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const fullTimeJobs = jobs.filter(j => j.type === 'Job');

  return (
    <div className="bg-[#EAEFF5] min-h-screen">
      {/* Hero Section */}
      <section className="bg-slate-900 py-6 sm:py-8 md:py-10 px-4 sm:px-6 text-center text-white border-b border-slate-800 relative overflow-hidden">
        {/* Glow ambient effects: Matching Brand Light */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[600px] h-[200px] bg-gradient-to-r from-orange-500/20 via-amber-500/20 to-emerald-500/15 blur-[85px] rounded-full pointer-events-none"></div>

        <div className="max-w-3xl mx-auto relative z-10">
          <p className="text-orange-400 text-xs sm:text-sm font-semibold uppercase tracking-wider mb-2">
            Build The Future With Us
          </p>

          <h1 className="text-2xl sm:text-3xl lg:text-4xl font-black text-white tracking-tight leading-tight mb-2">
            Full-Time Careers at <span className="text-transparent bg-clip-text bg-gradient-to-r from-orange-400 via-amber-400 to-emerald-400">PaulTech</span>
          </h1>

          <p className="text-slate-300 text-xs sm:text-sm max-w-xl mx-auto font-light leading-relaxed">
            Join our elite engineering and software architecture team. Build high-impact enterprise applications, cloud ecosystems, and intelligent systems.
          </p>
        </div>
      </section>

      {/* Main Section */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-10">
        {/* Callout Banner to Dedicated Industrial Internships */}
        <div className="mb-8 p-4 sm:p-5 rounded-xl bg-white border border-slate-200 shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-start sm:items-center gap-3.5">
            <div className="w-10 h-10 rounded-lg bg-slate-900 text-orange-400 flex items-center justify-center shrink-0">
              <GraduationCap className="w-5 h-5" />
            </div>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-orange-600 mb-0.5">
                For Students & Freshers
              </p>
              <h3 className="text-sm sm:text-base font-bold text-slate-900 leading-snug">
                Looking for Industrial Internships & Live Projects?
              </h3>
              <p className="text-slate-500 text-xs sm:text-[13px] mt-0.5">
                Work on live client codebases with 1-on-1 mentorship, ISO-verified credentials, and Pre-Placement Offers (PPOs).
              </p>
            </div>
          </div>
          <Link
            to="/internships"
            className="shrink-0 w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-slate-900 hover:bg-orange-600 text-white font-semibold px-4 py-2.5 rounded-lg text-xs sm:text-sm transition-colors"
          >
            <span>Explore Internships</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {/* Section Heading */}
        <div className="mb-5 sm:mb-6 flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div>
            <div className="flex items-center gap-2.5">
              <h2 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
                Full-Time Career Openings
              </h2>
              <span className="px-2.5 py-0.5 rounded-md bg-white border border-slate-200 text-xs font-bold text-slate-700">
                {fullTimeJobs.length}
              </span>
            </div>
            <p className="text-slate-500 text-xs sm:text-sm mt-1">
              Open engineering and operational positions at PaulTech Software Services.
            </p>
          </div>
        </div>

        {/* Openings Grid */}
        {loading ? (
          <CardGridSkeleton count={6} />
        ) : fullTimeJobs.length === 0 ? (
          <div className="bg-white rounded-xl p-8 sm:p-12 text-center border border-slate-200">
            <Briefcase className="w-10 h-10 text-slate-300 mx-auto mb-3" />
            <h3 className="text-base font-bold text-slate-800">
              No Active Full-Time Openings Right Now
            </h3>
            <p className="text-slate-500 text-xs sm:text-sm max-w-md mx-auto mt-1.5">
              Check back soon or submit your general resume below for upcoming roles.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 items-stretch">
            {fullTimeJobs.map((opening) => (
              <article
                key={opening._id}
                className="relative overflow-hidden bg-gradient-to-b from-white to-slate-50/70 rounded-xl border border-slate-200/90 ring-1 ring-inset ring-white p-5 flex flex-col justify-between shadow-[0_1px_2px_rgba(15,23,42,0.04),0_8px_24px_-12px_rgba(15,23,42,0.08)] hover:border-orange-300/80 hover:shadow-[0_14px_30px_-12px_rgba(15,23,42,0.14)] hover:-translate-y-0.5 transition-all duration-300 group"
              >
                {/* Hairline top architectural accent */}
                <div className="absolute inset-x-0 top-0 h-[2.5px] bg-gradient-to-r from-orange-500 via-amber-400/80 to-transparent opacity-75 group-hover:opacity-100 transition-opacity" />

                <div>
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-orange-50/90 border border-orange-200/70 text-orange-800 font-semibold text-[11px] tracking-wide">
                      <span className="w-1.5 h-1.5 rounded-full bg-orange-500" />
                      Full-Time
                    </span>
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-100/90 text-slate-600 font-medium text-[11px] truncate">
                      <MapPin className="w-3 h-3 text-slate-400 shrink-0" />
                      {opening.location}
                    </span>
                  </div>

                  <h3 className="text-[17px] sm:text-lg font-bold tracking-[-0.01em] text-slate-900 mt-3 leading-snug group-hover:text-orange-600 transition-colors">
                    {opening.title}
                  </h3>

                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-slate-500 font-medium mt-1.5">
                    <span className="inline-flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5 text-orange-500/80" />
                      {opening.experience}
                    </span>
                    <span className="h-3 w-px bg-slate-200" />
                    <span className="text-slate-600 font-semibold">{opening.salary}</span>
                  </div>

                  <p className="text-[13px] text-slate-600 leading-relaxed mt-3 line-clamp-2">
                    {opening.description}
                  </p>

                  {opening.requirements && opening.requirements.length > 0 && (
                    <div className="mt-3.5 p-3 rounded-lg bg-slate-50/95 border border-slate-200/70 group-hover:bg-orange-50/25 group-hover:border-orange-200/60 transition-colors">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-2">
                        Key Requirements
                      </p>
                      <ul className="grid grid-cols-1 sm:grid-cols-2 gap-x-3 gap-y-1.5">
                        {opening.requirements.slice(0, 6).map((req, idx) => (
                          <li
                            key={idx}
                            title={req}
                            className="flex items-start gap-1.5 text-xs text-slate-600"
                          >
                            <span className="w-1.5 h-1.5 rounded-[2px] bg-orange-500/80 mt-1.5 shrink-0" />
                            <span className="line-clamp-1">{req}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>

                <div className="mt-4 pt-3 border-t border-slate-200/70 flex items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => handleOpenApplyModal(opening, true)}
                    className="text-xs font-semibold text-slate-500 hover:text-orange-600 transition-colors"
                  >
                    View Details
                  </button>
                  <button
                    type="button"
                    onClick={() => handleOpenApplyModal(opening, false)}
                    className="group/btn inline-flex items-center gap-1.5 bg-slate-900 hover:bg-orange-600 text-white font-semibold px-4 py-2 rounded-lg text-xs shadow-sm transition-all duration-200 whitespace-nowrap"
                  >
                    <span>Apply Now</span>
                    <ArrowRight className="w-3.5 h-3.5 transition-transform duration-200 group-hover/btn:translate-x-0.5" />
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}

        {/* General Resume Box */}
        <div className="mt-10 sm:mt-12 bg-slate-900 text-white rounded-xl p-6 sm:p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-5 border border-slate-800">
          <div className="flex items-start gap-4">
            <div className="w-10 h-10 rounded-lg bg-slate-800 text-orange-400 flex items-center justify-center shrink-0">
              <Mail className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg sm:text-xl font-bold">Don't See a Fitting Role Right Now?</h3>
              <p className="text-slate-400 text-xs sm:text-sm max-w-xl mt-1 leading-relaxed">
                Send your updated resume to our talent acquisition team for upcoming engineering and management openings.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => handleOpenApplyModal({ title: 'General Career Application', type: 'Job' })}
            className="shrink-0 w-full md:w-auto inline-flex items-center justify-center gap-2 bg-orange-600 hover:bg-orange-500 text-white font-semibold px-5 py-2.5 rounded-lg transition-colors text-xs sm:text-sm"
          >
            <Upload className="w-4 h-4" />
            <span>Submit General Resume</span>
          </button>
        </div>
      </div>

      {/* JOB APPLICATION & RESUME UPLOAD MODAL */}
      {selectedJob && createPortal(
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-sm animate-fade-in" style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0 }}>
          <div className="bg-white rounded-2xl sm:rounded-3xl max-w-lg w-full p-5 sm:p-8 shadow-2xl border border-slate-100 max-h-[92vh] overflow-y-auto relative" onClick={e => e.stopPropagation()}>
            
            <button
              onClick={handleCloseModal}
              className="absolute top-4 right-4 sm:top-6 sm:right-6 p-2 rounded-full text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-all"
            >
              <X className="w-5 h-5" />
            </button>

            {submitSuccess ? (
              <div className="text-center py-6 space-y-4">
                <div className="w-16 h-16 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto border border-emerald-200">
                  <ShieldCheck className="w-10 h-10" />
                </div>
                <h3 className="text-2xl font-bold text-slate-900">Application Submitted!</h3>
                <p className="text-slate-600 text-sm max-w-sm mx-auto leading-relaxed">
                  Thank you, <strong className="text-slate-900">{candidateName}</strong>! Your application and resume for <strong className="text-orange-600">{selectedJob.title}</strong> have been received by PaulTech HR team.
                </p>
                <div className="pt-4">
                  <button
                    onClick={handleCloseModal}
                    className="w-full py-3 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-xl text-sm transition-all"
                  >
                    Close Window
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleApplySubmit} className="space-y-4">
                <div>
                  <span className="text-[11px] font-bold uppercase text-orange-600 tracking-wider">Applying For</span>
                  <h3 className="text-xl sm:text-2xl font-bold text-slate-900 leading-tight mt-0.5">{selectedJob.title}</h3>
                  {selectedJob._id && (
                    <div className="mt-2">
                      <button
                        type="button"
                        onClick={() => setShowJobDetailsInModal((prev) => !prev)}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600 hover:text-orange-600 transition-colors"
                      >
                        <span>{showJobDetailsInModal ? 'Hide role details' : 'View full role details'}</span>
                        {showJobDetailsInModal ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                      </button>
                      {showJobDetailsInModal && (
                        <div className="mt-2.5 p-3.5 bg-slate-50 border border-slate-200 rounded-xl space-y-2 text-xs text-slate-600">
                          <div className="flex flex-wrap gap-x-3 gap-y-1 font-medium text-slate-700">
                            <span>{selectedJob.location}</span>
                            <span className="text-slate-300">•</span>
                            <span>{selectedJob.experience}</span>
                            <span className="text-slate-300">•</span>
                            <span>{selectedJob.salary}</span>
                          </div>
                          {selectedJob.description && (
                            <p className="leading-relaxed">{selectedJob.description}</p>
                          )}
                          {selectedJob.requirements && selectedJob.requirements.length > 0 && (
                            <ul className="space-y-1 pt-1">
                              {selectedJob.requirements.map((req, idx) => (
                                <li key={idx} className="flex items-start gap-2">
                                  <span className="w-1 h-1 rounded-full bg-orange-500 mt-1.5 shrink-0" />
                                  <span>{req}</span>
                                </li>
                              ))}
                            </ul>
                          )}
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {errorMsg && (
                  <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-xl text-xs font-semibold text-rose-700 flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                    <span>{errorMsg}</span>
                  </div>
                )}

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Full Name *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Rahul Sharma"
                    value={candidateName}
                    onChange={(e) => setCandidateName(e.target.value)}
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-orange-500 font-medium"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Email Address *</label>
                    <input
                      type="email"
                      required
                      placeholder="rahul@example.com"
                      value={candidateEmail}
                      onChange={(e) => setCandidateEmail(e.target.value)}
                      className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-orange-500 font-medium"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Phone Number *</label>
                    <input
                      type="tel"
                      required
                      placeholder="+91 9876543210"
                      value={candidatePhone}
                      onChange={(e) => setCandidatePhone(e.target.value)}
                      className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-orange-500 font-medium"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Experience Level</label>
                  <input
                    type="text"
                    placeholder="e.g. Fresher / 1-2 Years MERN Stack"
                    value={experience}
                    onChange={(e) => setExperience(e.target.value)}
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-orange-500 font-medium"
                  />
                </div>

                {/* COMPULSORY RESUME FILE UPLOAD */}
                <div className="bg-orange-50/60 p-4 rounded-2xl border border-orange-200 space-y-2">
                  <label className="block text-xs font-bold text-orange-900 uppercase flex items-center justify-between">
                    <span className="flex items-center gap-1.5">
                      <FileText className="w-4 h-4 text-orange-600" />
                      Upload Resume File * (COMPULSORY)
                    </span>
                    <span className="text-[10px] text-orange-700 font-mono">.pdf, .doc, .docx</span>
                  </label>

                  <input
                    type="file"
                    required
                    accept=".pdf,.doc,.docx"
                    onChange={(e) => setResumeFile(e.target.files[0])}
                    className="w-full text-xs text-slate-600 file:mr-3 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-bold file:bg-orange-600 file:text-white hover:file:bg-orange-700 cursor-pointer"
                  />

                  {resumeFile && (
                    <p className="text-[11px] font-bold text-emerald-700 flex items-center gap-1 pt-1">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                      Attached: {resumeFile.name} ({(resumeFile.size / 1024 / 1024).toFixed(2)} MB)
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Cover Note / Key Skills (Optional)</label>
                  <textarea
                    rows={2}
                    placeholder="Briefly state your technical skills and why you're a great fit..."
                    value={coverNote}
                    onChange={(e) => setCoverNote(e.target.value)}
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-orange-500 font-medium"
                  />
                </div>

                <div className="pt-3 flex justify-end gap-3 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={handleCloseModal}
                    className="px-5 py-2.5 rounded-xl border border-slate-200 text-slate-600 font-bold text-sm hover:bg-slate-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="px-6 py-2.5 rounded-xl bg-orange-600 hover:bg-orange-700 text-white font-bold text-sm shadow-md shadow-orange-600/20 disabled:opacity-50 flex items-center gap-2"
                  >
                    {submitting ? (
                      <>
                        <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                        <span>Uploading Resume...</span>
                      </>
                    ) : (
                      <>
                        <Send className="w-4 h-4" />
                        <span>Submit Application</span>
                      </>
                    )}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>,
        document.body
      )}
    </div>
  );
};

export default Careers;
