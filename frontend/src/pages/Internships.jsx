import React, { useState } from 'react';
import InternshipApplyModal from '../components/InternshipApplyModal';
import { 
  Briefcase, 
  DollarSign, 
  Send, 
  Sparkles,
  Upload,
  Code2,
  Terminal,
  Layers,
  Award,
  Users,
  ChevronRight,
  BarChart3,
  Database
} from 'lucide-react';

const INTERNSHIP_TRACKS = [
  // IT TRACKS
  {
    title: "Full Stack using PHP",
    category: "IT",
    icon: Code2,
    color: "from-indigo-500 to-purple-600",
    skills: ["PHP 8+", "Laravel", "MySQL", "JavaScript", "REST APIs", "TailwindCSS"],
    desc: "Master modern server-side engineering with PHP and the Laravel ecosystem. Build secure relational database architectures, robust authentication, and enterprise portals."
  },
  {
    title: "Full Stack using Python",
    category: "IT",
    icon: Terminal,
    color: "from-blue-500 to-emerald-500",
    skills: ["Python", "Django", "FastAPI", "PostgreSQL", "React Frontend", "REST APIs"],
    desc: "Develop full-stack web applications using Python, Django, and FastAPI with reactive modern frontends. Implement clean architecture, ORM models, and async tasks."
  },
  {
    title: "MERN Stack",
    category: "IT",
    icon: Layers,
    color: "from-orange-500 to-amber-500",
    skills: ["MongoDB", "Express.js", "React.js", "Node.js", "TailwindCSS", "JWT Auth"],
    desc: "Build scalable JavaScript applications across the entire stack. Master reactive frontend state, custom RESTful backends, NoSQL schema design, and production cloud deployment."
  },
  {
    title: "Frontend Web Development",
    category: "IT",
    icon: Code2,
    color: "from-amber-500 to-orange-600",
    skills: ["HTML5", "CSS3", "TailwindCSS", "JavaScript", "React.js", "Responsive UI"],
    desc: "Craft modern, high-speed responsive user interfaces and accessible component systems using React, TailwindCSS, and modern JavaScript engineering patterns."
  },
  {
    title: "Data Analytics",
    category: "IT",
    icon: BarChart3,
    color: "from-cyan-500 to-blue-600",
    skills: ["SQL", "Power BI", "Excel Advanced", "Pandas", "Tableau", "Data Pipelines"],
    desc: "Transform raw organizational data into actionable business intelligence. Learn data cleaning, exploratory analysis, automated reporting, and executive KPI dashboards."
  },
  {
    title: "Data Science",
    category: "IT",
    icon: Database,
    color: "from-emerald-500 to-teal-600",
    skills: ["Python", "NumPy & Pandas", "Statistics", "Scikit-Learn", "Data Mining", "Matplotlib"],
    desc: "Dive into statistical modeling, hypothesis testing, predictive analysis, and feature engineering to uncover deep insights from complex multi-dimensional datasets."
  },
  {
    title: "AI/ML",
    category: "IT",
    icon: Sparkles,
    color: "from-fuchsia-500 to-rose-600",
    skills: ["Machine Learning", "Deep Learning", "TensorFlow / PyTorch", "NLP", "LLM APIs", "Computer Vision"],
    desc: "Build and deploy state-of-the-art machine learning models, neural networks, and generative AI agents to solve cutting-edge computer vision and natural language challenges."
  },
  // NON-IT TRACKS
  {
    title: "Human Resources (HR)",
    category: "Non-IT",
    icon: Users,
    color: "from-rose-500 to-pink-600",
    skills: ["Talent Acquisition", "HR Onboarding", "Employee Engagement", "Performance Review", "HR Compliance"],
    desc: "Master real-world talent acquisition, corporate onboarding, HR compliance, attendance frameworks, and organizational development strategies."
  },
  {
    title: "Marketing",
    category: "Non-IT",
    icon: Briefcase,
    color: "from-amber-500 to-orange-600",
    skills: ["Market Research", "Brand Positioning", "Campaign Planning", "B2B Communication", "Lead Generation"],
    desc: "Learn strategic brand positioning, competitive market research, corporate B2B communication, product marketing, and lead acquisition."
  },
  {
    title: "Digital Marketing",
    category: "Non-IT",
    icon: BarChart3,
    color: "from-sky-500 to-blue-600",
    skills: ["SEO Optimization", "Social Media Ads", "Google Analytics", "Content Strategy", "Email Campaigns"],
    desc: "Drive online business growth through Search Engine Optimization (SEO), Meta & Google ad management, viral content strategy, and conversion funnel analytics."
  },
  {
    title: "Finance",
    category: "Non-IT",
    icon: DollarSign,
    color: "from-emerald-600 to-teal-700",
    skills: ["Financial Modeling", "Corporate Accounting", "GST & Taxation", "Budgeting", "Financial Reporting"],
    desc: "Gain practical exposure to corporate financial modeling, ledger management, tax compliance, budget planning, and auditing workflows."
  }
];

const UNIVERSITY_PARTNERS = [
  "Netaji Subhas University",
  "Srinath University",
  "Al Kabir Polytechnic College",
  "Arka Jain University",
  "Templecity Institute of Technology & Engineering (TITE)",
  "St. Xavier's College, Dumka"
];

const Internships = () => {
  // Modal State
  const [selectedInternship, setSelectedInternship] = useState(null);
  const [trainingMode, setTrainingMode] = useState('Offline');
  const [activeCategory, setActiveCategory] = useState('All');

  const handleOpenApplyModal = (internship, initialMode = 'Offline') => {
    setSelectedInternship(internship);
    setTrainingMode(initialMode || 'Offline');
  };

  const handleCloseModal = () => {
    setSelectedInternship(null);
  };

  return (
    <div className="bg-white min-h-screen">
      {/* Hero Section - Compact & Proportional to other pages */}
      <section className="bg-slate-900 py-6 sm:py-8 md:py-10 px-4 sm:px-6 text-center text-white border-b border-slate-800 relative overflow-hidden">
        {/* Glow ambient effects: Matching Brand Light */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[600px] h-[200px] bg-gradient-to-r from-orange-500/20 via-amber-500/20 to-emerald-500/15 blur-[85px] rounded-full pointer-events-none"></div>

        <div className="max-w-3xl mx-auto relative z-10">
          <p className="text-orange-400 text-xs sm:text-sm font-semibold uppercase tracking-wider mb-2">
            College Approved Industrial Training
          </p>

          <h1 className="text-2xl sm:text-3xl lg:text-4xl font-black text-white tracking-tight leading-tight mb-2">
            Industrial <span className="text-transparent bg-clip-text bg-gradient-to-r from-orange-400 via-amber-400 to-emerald-400">Internships</span>
          </h1>

          <p className="text-slate-300 text-xs sm:text-sm max-w-xl mx-auto font-light leading-relaxed mb-4">
            Bridge the gap between college theory and production engineering. Build live client software, earn ISO-verified credentials, and unlock Pre-Placement Offers (PPOs).
          </p>

          <div className="flex flex-row items-center justify-center gap-2.5 max-w-sm mx-auto">
            <a
              href="#tracks-section"
              className="inline-flex items-center justify-center gap-1.5 bg-gradient-to-r from-orange-500 to-amber-600 hover:from-orange-600 hover:to-amber-700 text-white font-bold px-4 sm:px-5 py-2 sm:py-2.5 rounded-xl shadow-md shadow-orange-500/20 transition-all text-xs sm:text-sm"
            >
              <span>Explore Tracks</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </a>

            <button
              onClick={() => handleOpenApplyModal({ title: 'General Industrial Internship', type: 'Internship' })}
              className="inline-flex items-center justify-center gap-1.5 bg-white/10 hover:bg-white/20 border border-white/20 text-white font-bold px-4 sm:px-5 py-2 sm:py-2.5 rounded-xl backdrop-blur-md transition-all text-xs sm:text-sm"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Apply Directly</span>
            </button>
          </div>
        </div>
      </section>

      {/* University Partners Compact Trust Strip */}
      <div className="bg-slate-900/90 py-2.5 px-4 text-center border-b border-white/5">
        <div className="max-w-5xl mx-auto flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 text-slate-400 text-[11px] sm:text-xs">
          <span className="font-semibold text-slate-300 uppercase tracking-wider text-[10px]">
            MoU Partners:
          </span>
          {UNIVERSITY_PARTNERS.map((univ, i) => (
            <span key={i} className="text-slate-300 font-medium">
              🎓 {univ}
            </span>
          ))}
        </div>
      </div>

      {/* 4 Core Value Pillars */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 py-10 sm:py-14">
        <div className="text-center max-w-2xl mx-auto mb-10 sm:mb-14">
          <span className="text-xs font-black uppercase tracking-widest text-orange-600 bg-orange-50 px-3 py-1 rounded-full border border-orange-200/80">
            Why Intern With Us
          </span>
          <h2 className="text-2xl sm:text-4xl font-black text-slate-900 mt-2.5">
            Engineered for Maximum Career Impact
          </h2>
          <p className="text-slate-600 text-xs sm:text-sm mt-2">
            We don't teach from slides. You ship real code, handle real user traffic, and learn actual industry DevOps pipelines.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 sm:gap-6">
          <div className="p-6 rounded-3xl bg-slate-50 border border-slate-200/80 shadow-sm hover:shadow-xl transition-all duration-300 hover:-translate-y-1">
            <div className="w-12 h-12 rounded-2xl bg-orange-500 text-white flex items-center justify-center mb-4 shadow-md shadow-orange-500/20">
              <Code2 className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-bold text-slate-900 mb-2">Live Production Code</h3>
            <p className="text-slate-600 text-xs sm:text-sm leading-relaxed">
              No textbook toys. Write scalable code deployed on production cloud servers with GitHub PR workflows.
            </p>
          </div>

          <div className="p-6 rounded-3xl bg-slate-50 border border-slate-200/80 shadow-sm hover:shadow-xl transition-all duration-300 hover:-translate-y-1">
            <div className="w-12 h-12 rounded-2xl bg-blue-500 text-white flex items-center justify-center mb-4 shadow-md shadow-blue-500/20">
              <Users className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-bold text-slate-900 mb-2">Architect Mentorship</h3>
            <p className="text-slate-600 text-xs sm:text-sm leading-relaxed">
              Get 1-on-1 code reviews, architectural feedback, and weekly sprints guided directly by senior engineers.
            </p>
          </div>

          <div className="p-6 rounded-3xl bg-slate-50 border border-slate-200/80 shadow-sm hover:shadow-xl transition-all duration-300 hover:-translate-y-1">
            <div className="w-12 h-12 rounded-2xl bg-emerald-500 text-white flex items-center justify-center mb-4 shadow-md shadow-emerald-500/20">
              <Award className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-bold text-slate-900 mb-2">QR Verified Credential</h3>
            <p className="text-slate-600 text-xs sm:text-sm leading-relaxed">
              Earn an anti-tamper digital certificate instantly verifiable online by recruiters worldwide on our portal.
            </p>
          </div>

          <div className="p-6 rounded-3xl bg-slate-50 border border-slate-200/80 shadow-sm hover:shadow-xl transition-all duration-300 hover:-translate-y-1">
            <div className="w-12 h-12 rounded-2xl bg-purple-500 text-white flex items-center justify-center mb-4 shadow-md shadow-purple-500/20">
              <Sparkles className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-bold text-slate-900 mb-2">Fast-Track PPO Pathway</h3>
            <p className="text-slate-600 text-xs sm:text-sm leading-relaxed">
              Top performing interns receive direct Pre-Placement Offers (PPO) for full-time software engineering roles.
            </p>
          </div>
        </div>
      </section>

      {/* Technology Tracks Showcase - 3 Column Layout */}
      <section id="tracks-section" className="bg-slate-50/70 py-10 sm:py-14 border-y border-slate-200/80">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="text-center max-w-2xl mx-auto mb-6 sm:mb-8">
            <span className="text-xs font-black uppercase tracking-widest text-orange-600 bg-orange-50 px-3 py-1 rounded-full border border-orange-200/80">
              Curriculum & Management Tracks
            </span>
            <h2 className="text-2xl sm:text-3xl font-black text-slate-900 mt-2">
              Specialized Industrial Tracks
            </h2>
            <p className="text-slate-600 text-xs sm:text-sm mt-1.5">
              Choose the specialized track that aligns with your career goals and college curriculum.
            </p>

            {/* Category Filter Tabs */}
            <div className="flex items-center justify-center gap-2 mt-6 flex-wrap">
              <button
                onClick={() => setActiveCategory('All')}
                className={`px-4 py-1.5 rounded-full text-xs font-bold transition-all ${
                  activeCategory === 'All'
                    ? 'bg-slate-900 text-white shadow-sm'
                    : 'bg-white text-slate-600 hover:bg-slate-200 border border-slate-200'
                }`}
              >
                All Tracks ({INTERNSHIP_TRACKS.length})
              </button>
              <button
                onClick={() => setActiveCategory('IT')}
                className={`px-4 py-1.5 rounded-full text-xs font-bold transition-all flex items-center gap-1.5 ${
                  activeCategory === 'IT'
                    ? 'bg-gradient-to-r from-orange-500 to-amber-500 text-white shadow-sm'
                    : 'bg-white text-slate-600 hover:bg-slate-200 border border-slate-200'
                }`}
              >
                <Code2 className="w-3.5 h-3.5" />
                IT & Software Tracks ({INTERNSHIP_TRACKS.filter(t => t.category === 'IT').length})
              </button>
              <button
                onClick={() => setActiveCategory('Non-IT')}
                className={`px-4 py-1.5 rounded-full text-xs font-bold transition-all flex items-center gap-1.5 ${
                  activeCategory === 'Non-IT'
                    ? 'bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-sm'
                    : 'bg-white text-slate-600 hover:bg-slate-200 border border-slate-200'
                }`}
              >
                <Briefcase className="w-3.5 h-3.5" />
                Non-IT & Management Tracks ({INTERNSHIP_TRACKS.filter(t => t.category === 'Non-IT').length})
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
            {INTERNSHIP_TRACKS
              .filter(track => activeCategory === 'All' || track.category === activeCategory)
              .map((track, idx) => {
                const TrackIcon = track.icon;
                return (
                  <div 
                    key={idx} 
                    className="bg-white rounded-3xl border border-slate-200/90 p-5 sm:p-6 shadow-sm hover:shadow-xl transition-all duration-300 flex flex-col justify-between hover:border-orange-400/40 hover:-translate-y-1 group relative overflow-hidden"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2 mb-3">
                        <div className="flex items-center gap-3">
                          <div className={`w-10 h-10 rounded-xl bg-gradient-to-r ${track.color} text-white flex items-center justify-center shadow-sm shrink-0 group-hover:scale-105 transition-transform`}>
                            <TrackIcon className="w-5 h-5" />
                          </div>
                          <h3 className="text-base sm:text-lg font-bold text-slate-900 group-hover:text-orange-600 transition-colors leading-snug">
                            {track.title}
                          </h3>
                        </div>
                        <span className={`text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full shrink-0 border ${
                          track.category === 'IT'
                            ? 'bg-orange-50 text-orange-700 border-orange-200'
                            : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                        }`}>
                          {track.category}
                        </span>
                      </div>

                      <p className="text-slate-600 text-xs sm:text-sm leading-relaxed mb-4 line-clamp-3">
                        {track.desc}
                      </p>

                      <div className="flex flex-wrap gap-1.5 mb-5">
                        {track.skills.map((skill, sIdx) => (
                          <span key={sIdx} className="px-2 py-0.5 rounded-lg bg-slate-100 text-slate-700 font-semibold text-[11px] border border-slate-200/70">
                            {skill}
                          </span>
                        ))}
                      </div>
                    </div>

                    <button
                      onClick={() => handleOpenApplyModal({ title: `${track.title} Intern`, type: 'Internship' })}
                      className="w-full py-2.5 rounded-xl bg-slate-900 hover:bg-gradient-to-r hover:from-orange-500 hover:to-amber-600 text-white font-bold text-xs sm:text-sm transition-all flex items-center justify-center gap-2 shadow-sm"
                    >
                      <span>Apply for this Track</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                );
              })}
          </div>
        </div>
      </section>

      {/* Direct Application CTA Section */}
      <section className="max-w-5xl mx-auto px-4 sm:px-6 py-12 text-center">
        <div className="bg-gradient-to-r from-slate-900 via-slate-800 to-slate-900 rounded-3xl p-8 sm:p-12 text-white border border-slate-800 shadow-xl relative overflow-hidden">
          <div className="relative z-10 max-w-2xl mx-auto space-y-4">
            <span className="px-3 py-1 rounded-full text-xs font-bold inline-flex items-center gap-1.5 bg-orange-500/20 text-orange-400 border border-orange-500/30">
              <Sparkles className="w-3.5 h-3.5" />
              Fast-Track Onboarding
            </span>
            <h3 className="text-2xl sm:text-3xl font-black">Ready to Kickstart Your Career?</h3>
            <p className="text-slate-300 text-xs sm:text-sm leading-relaxed">
              Select your preferred domain above or submit a direct application. Verified candidates receive official PaulTech offer letters and direct onboarding into client projects.
            </p>
            <div className="pt-2">
              <button
                onClick={() => handleOpenApplyModal({ title: 'General Industrial Internship', type: 'Internship' })}
                className="inline-flex items-center gap-2 bg-gradient-to-r from-orange-500 to-amber-600 hover:from-orange-600 hover:to-amber-700 text-white font-bold px-6 py-3 rounded-xl shadow-lg shadow-orange-500/25 transition-all text-xs sm:text-sm"
              >
                <Send className="w-4 h-4" />
                <span>Submit Direct Application</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* APPLICATION MODAL */}
      <InternshipApplyModal
        isOpen={Boolean(selectedInternship)}
        onClose={handleCloseModal}
        initialMode={trainingMode}
        internshipTitle={selectedInternship?.title || ''}
        jobId={selectedInternship?._id || null}
      />

    </div>
  );
};

export default Internships;
