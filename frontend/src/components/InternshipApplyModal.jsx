import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import axios from 'axios';
import { API_BASE_URL } from '../student-app/config';
import {
  ArrowRight,
  Building2,
  Check,
  CheckCircle2,
  Copy,
  Globe,
  QrCode,
  ShieldCheck,
  X
} from 'lucide-react';

export const PRESET_INTERNSHIP_DOMAINS = [
  'MERN Stack',
  'Full Stack using Python',
  'Full Stack using PHP',
  'Frontend Web Development',
  'Data Analytics',
  'Data Science',
  'AI/ML',
  'Human Resources (HR)',
  'Marketing',
  'Digital Marketing',
  'Finance'
];

const resolveInitialDomain = (initialDomain, internshipTitle) => {
  if (initialDomain) return initialDomain;
  const titleLower = (internshipTitle || '').toLowerCase();
  if (titleLower.includes('php')) return 'Full Stack using PHP';
  if (titleLower.includes('django') || titleLower.includes('python')) return 'Full Stack using Python';
  if (titleLower.includes('analytic')) return 'Data Analytics';
  if (titleLower.includes('science')) return 'Data Science';
  if (titleLower.includes('ai') || titleLower.includes('machine') || titleLower.includes('ml')) return 'AI/ML';
  if (titleLower.includes('human') || titleLower.includes('hr')) return 'Human Resources (HR)';
  if (titleLower.includes('digital')) return 'Digital Marketing';
  if (titleLower.includes('marketing')) return 'Marketing';
  if (titleLower.includes('finance')) return 'Finance';
  if (titleLower.includes('frontend') || titleLower.includes('design') || titleLower.includes('web') || titleLower.includes('ui')) return 'Frontend Web Development';
  return 'MERN Stack';
};

const InternshipApplyModal = ({
  isOpen,
  onClose,
  initialMode = 'Offline',
  initialDomain = '',
  internshipTitle = '',
  jobId = null
}) => {
  const [internshipMode, setInternshipMode] = useState(initialMode || 'Offline');
  const [candidateName, setCandidateName] = useState('');
  const [candidateEmail, setCandidateEmail] = useState('');
  const [candidatePhone, setCandidatePhone] = useState('');
  const [universityName, setUniversityName] = useState('');
  const [highestQualification, setHighestQualification] = useState('');
  const [technicalSkills, setTechnicalSkills] = useState('');
  const [domain, setDomain] = useState(() => resolveInitialDomain(initialDomain, internshipTitle));
  const [duration, setDuration] = useState('2');
  const [joiningDate, setJoiningDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [transactionId, setTransactionId] = useState('');
  const [copiedUpi, setCopiedUpi] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [submitSuccess, setSubmitSuccess] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setInternshipMode(initialMode || 'Offline');
    setDomain(resolveInitialDomain(initialDomain, internshipTitle));
    setCandidateName('');
    setCandidateEmail('');
    setCandidatePhone('');
    setUniversityName('');
    setHighestQualification('');
    setTechnicalSkills('');
    setDuration('2');
    setJoiningDate(new Date().toISOString().split('T')[0]);
    setTransactionId('');
    setCopiedUpi(false);
    setSubmitting(false);
    setSubmitSuccess(false);
    setErrorMsg('');
  }, [isOpen, initialMode, initialDomain, internshipTitle]);

  if (!isOpen) return null;

  const handleCopyUpi = async () => {
    try {
      await navigator.clipboard.writeText('7209986943@hdfc');
      setCopiedUpi(true);
      setTimeout(() => setCopiedUpi(false), 1800);
    } catch (_) {
      // Fallback ignored when clipboard API is unavailable
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    if (
      !candidateName.trim() ||
      !candidateEmail.trim() ||
      !candidatePhone.trim() ||
      !universityName.trim() ||
      !highestQualification.trim() ||
      !domain.trim() ||
      !duration ||
      !joiningDate ||
      !transactionId.trim()
    ) {
      setErrorMsg('Please fill in all required fields including Transaction ID.');
      return;
    }

    try {
      setSubmitting(true);
      const cleanTxId = transactionId.trim();
      const cleanSkills = technicalSkills.trim();

      const combinedNotes = [
        `Internship Mode: ${internshipMode}`,
        `University Name: ${universityName.trim()}`,
        `Highest Qualification: ${highestQualification.trim()}`,
        `Technical Skills: ${cleanSkills || 'N/A'}`,
        `Domain: ${domain}`,
        `Duration: ${duration} Months`,
        `Expected Joining Date: ${joiningDate}`,
        `UPI Transaction ID: ${cleanTxId}`
      ].join('\n');

      await axios.post(`${API_BASE_URL}/api/jobs/apply`, {
        jobId: jobId || undefined,
        applicationType: 'Internship',
        jobTitle: internshipTitle || `${domain} Industrial Internship (${internshipMode})`,
        candidateName: candidateName.trim(),
        candidateEmail: candidateEmail.trim(),
        candidatePhone: candidatePhone.trim(),
        mode: internshipMode,
        domain,
        duration,
        joining_date: joiningDate,
        college: universityName.trim(),
        branch: highestQualification.trim(),
        technicalSkills: cleanSkills,
        experience: `${highestQualification.trim()} - ${universityName.trim()}`,
        coverNote: combinedNotes,
        registrationFee: 1000,
        paymentStatus: 'Completed',
        paymentId: cleanTxId,
        paymentMethod: 'UPI QR Scanner'
      });

      setSubmitSuccess(true);
    } catch (err) {
      console.error('Error submitting internship application:', err);
      setErrorMsg(err.response?.data?.error || 'Failed to submit application. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center p-3 sm:p-4 bg-slate-900/70 backdrop-blur-sm animate-fade-in"
      style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0 }}
      onClick={onClose}
    >
      <div
        className="bg-white rounded-2xl max-w-xl w-full p-5 sm:p-6 shadow-2xl border border-slate-200 max-h-[92vh] overflow-y-auto relative"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition-colors"
          aria-label="Close modal"
        >
          <X className="w-4 h-4" />
        </button>

        {submitSuccess ? (
          <div className="text-center py-6 sm:py-8 space-y-4">
            <div className="w-14 h-14 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto border border-emerald-200">
              <ShieldCheck className="w-8 h-8" />
            </div>
            <div>
              <h3 className="text-xl sm:text-2xl font-bold text-slate-900">
                Application Submitted Successfully!
              </h3>
              <p className="text-slate-600 text-xs sm:text-sm max-w-md mx-auto leading-relaxed mt-1">
                Thank you, <strong className="text-slate-900">{candidateName}</strong>! Your internship application for{' '}
                <strong className="text-slate-900">{domain} ({internshipMode} Mode)</strong> has been received.
              </p>
            </div>

            <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl max-w-sm mx-auto text-left text-xs space-y-1.5">
              <div className="flex justify-between border-b border-slate-200/70 pb-1.5">
                <span className="text-slate-500 font-medium">Transaction ID:</span>
                <span className="font-mono font-bold text-slate-900">{transactionId.trim()}</span>
              </div>
              <div className="flex justify-between border-b border-slate-200/70 pb-1.5">
                <span className="text-slate-500 font-medium">Registration Fee:</span>
                <span className="font-bold text-emerald-600">₹1,000 INR</span>
              </div>
              <div className="flex justify-between border-b border-slate-200/70 pb-1.5">
                <span className="text-slate-500 font-medium">Payment Mode:</span>
                <span className="font-bold text-slate-700">UPI QR Scanner</span>
              </div>
              <div className="flex justify-between pt-0.5">
                <span className="text-slate-500 font-medium">Status:</span>
                <span className="inline-flex items-center gap-1 font-bold text-emerald-600">
                  <CheckCircle2 className="w-3.5 h-3.5" /> Submitted for Verification
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="px-6 py-2.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-semibold text-xs sm:text-sm transition-colors"
            >
              Done & Return
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-3.5 text-left">
            <div className="pr-8 pb-3 border-b border-slate-100">
              <h3 className="text-lg sm:text-xl font-bold text-slate-900 tracking-tight">
                {internshipTitle ? `Apply for ${internshipTitle}` : 'Apply for Industrial Internship'}
              </h3>
              <p className="text-slate-500 text-xs mt-0.5">
                Fill in your details below and verify your registration via UPI transaction ID.
              </p>
            </div>

            {errorMsg && (
              <div className="p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
                {errorMsg}
              </div>
            )}

            {/* Internship Mode */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Internship Mode *
              </label>
              <div className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-slate-100 border border-slate-200/80">
                <button
                  type="button"
                  onClick={() => setInternshipMode('Offline')}
                  className={`py-2 px-3 rounded-md text-xs font-semibold transition-all flex items-center justify-center gap-1.5 ${
                    internshipMode === 'Offline'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  <Building2 className={`w-3.5 h-3.5 ${internshipMode === 'Offline' ? 'text-orange-600' : 'text-slate-400'}`} />
                  <span>Offline (Jamshedpur)</span>
                </button>

                <button
                  type="button"
                  onClick={() => setInternshipMode('Online')}
                  className={`py-2 px-3 rounded-md text-xs font-semibold transition-all flex items-center justify-center gap-1.5 ${
                    internshipMode === 'Online'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  <Globe className={`w-3.5 h-3.5 ${internshipMode === 'Online' ? 'text-emerald-600' : 'text-slate-400'}`} />
                  <span>Online (Remote)</span>
                </button>
              </div>
            </div>

            {/* 1. Student Name * */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Student Name *</label>
              <input
                type="text"
                required
                placeholder="e.g. Rahul Sharma"
                value={candidateName}
                onChange={(e) => setCandidateName(e.target.value)}
                className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-slate-900 focus:ring-2 focus:ring-slate-900/5 transition-all"
              />
            </div>

            {/* 2. Email ID * & 3. Mobile No * */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Email ID *</label>
                <input
                  type="email"
                  required
                  placeholder="e.g. rahul@gmail.com"
                  value={candidateEmail}
                  onChange={(e) => setCandidateEmail(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-slate-900 focus:ring-2 focus:ring-slate-900/5 transition-all"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Mobile No *</label>
                <input
                  type="tel"
                  required
                  placeholder="e.g. +91 9876543210"
                  value={candidatePhone}
                  onChange={(e) => setCandidatePhone(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-slate-900 focus:ring-2 focus:ring-slate-900/5 transition-all"
                />
              </div>
            </div>

            {/* 4. University Name * & 5. Highest Qualification * */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">University Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. NSU / Arka Jain / NIT"
                  value={universityName}
                  onChange={(e) => setUniversityName(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-slate-900 focus:ring-2 focus:ring-slate-900/5 transition-all"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Highest Qualification *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. B.Tech CSE / BCA / MCA"
                  value={highestQualification}
                  onChange={(e) => setHighestQualification(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-slate-900 focus:ring-2 focus:ring-slate-900/5 transition-all"
                />
              </div>
            </div>

            {/* 6. Technical Skills (not required, no "(Optional)" label) */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Technical Skills</label>
              <input
                type="text"
                placeholder="e.g. HTML, CSS, JavaScript, React, Python, SQL"
                value={technicalSkills}
                onChange={(e) => setTechnicalSkills(e.target.value)}
                className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-slate-900 focus:ring-2 focus:ring-slate-900/5 transition-all"
              />
            </div>

            {/* 7. Domain Dropdown * */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Internship Domain *</label>
              <select
                value={domain}
                onChange={(e) => setDomain(e.target.value)}
                required
                className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-sm text-slate-900 focus:outline-none focus:border-slate-900 focus:ring-2 focus:ring-slate-900/5 font-medium transition-all"
              >
                {PRESET_INTERNSHIP_DOMAINS.map((d) => (
                  <option key={d} value={d}>{d}</option>
                ))}
              </select>
            </div>

            {/* Duration * & Joining Date * */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Duration *</label>
                <select
                  value={duration}
                  onChange={(e) => setDuration(e.target.value)}
                  required
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-sm text-slate-900 focus:outline-none focus:border-slate-900 focus:ring-2 focus:ring-slate-900/5 font-medium transition-all"
                >
                  <option value="1">1 Month</option>
                  <option value="2">2 Months</option>
                  <option value="3">3 Months</option>
                  <option value="6">6 Months</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Expected Joining Date *</label>
                <input
                  type="date"
                  required
                  value={joiningDate}
                  onChange={(e) => setJoiningDate(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-sm text-slate-900 focus:outline-none focus:border-slate-900 focus:ring-2 focus:ring-slate-900/5 font-medium transition-all"
                />
              </div>
            </div>

            {/* 8. UPI QR Scanner + 9. Transaction ID * */}
            <div className="p-4 rounded-xl bg-slate-50/90 border border-slate-200 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-800">
                  <QrCode className="w-4 h-4 text-orange-600" />
                  <span>Scan QR &amp; Pay ₹1,000 Registration Fee *</span>
                </div>
                <button
                  type="button"
                  onClick={handleCopyUpi}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-white border border-slate-200 hover:border-slate-300 text-[11px] font-medium text-slate-700 transition-colors"
                >
                  {copiedUpi ? (
                    <>
                      <Check className="w-3 h-3 text-emerald-600" />
                      <span className="text-emerald-700">Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3 h-3 text-slate-400" />
                      <span>7209986943@hdfc</span>
                    </>
                  )}
                </button>
              </div>

              <div className="flex justify-center">
                <img
                  src="/images/upi-scanner.jpg"
                  alt="PaulTech UPI Payment QR Code - 7209986943@hdfc"
                  className="w-48 sm:w-52 rounded-lg border border-slate-200 bg-white"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Transaction ID *
                </label>
                <input
                  type="text"
                  required
                  placeholder="Enter UPI Transaction ID / UTR Number"
                  value={transactionId}
                  onChange={(e) => setTransactionId(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-slate-900 focus:ring-2 focus:ring-slate-900/5 font-mono transition-all"
                />
              </div>
            </div>

            {/* Submit Actions */}
            <div className="pt-3 flex items-center justify-end gap-2.5 border-t border-slate-100">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-lg border border-slate-200 text-slate-600 font-semibold text-xs sm:text-sm hover:bg-slate-50 transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="px-5 py-2 rounded-lg bg-slate-900 hover:bg-orange-600 text-white font-semibold text-xs sm:text-sm disabled:opacity-50 inline-flex items-center gap-1.5 transition-colors"
              >
                <span>{submitting ? 'Submitting...' : 'Submit Application'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </form>
        )}
      </div>
    </div>,
    document.body
  );
};

export default InternshipApplyModal;
