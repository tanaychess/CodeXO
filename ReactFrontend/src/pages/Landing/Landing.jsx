import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { fetchLandingStats, fetchPublicProblems, fetchPublicLeaderboard } from '../../services/api';
import ChatBot from '../../components/ChatBot/ChatBot.jsx';
import './Landing.css';

/* ============================================================
   Inline icon set
   ============================================================ */
const Icon = {
  Bolt: (p) => (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...p}>
      <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
    </svg>
  ),
  Code: (p) => (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...p}>
      <polyline points="16 18 22 12 16 6" /><polyline points="8 6 2 12 8 18" />
    </svg>
  ),
  Trophy: (p) => (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...p}>
      <path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0V4Z" />
      <path d="M17 5h3a2 2 0 0 1 2 2c0 3-2 4-4 4M7 5H4a2 2 0 0 0-2 2c0 3 2 4 4 4" />
    </svg>
  ),
  Chart: (p) => (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...p}>
      <path d="M3 3v18h18" /><rect x="7" y="12" width="3" height="6" /><rect x="13" y="8" width="3" height="10" />
      <rect x="18" y="5" width="3" height="13" />
    </svg>
  ),
  Layers: (p) => (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...p}>
      <polygon points="12 2 2 7 12 12 22 7 12 2" /><polyline points="2 17 12 22 22 17" /><polyline points="2 12 12 17 22 12" />
    </svg>
  ),
  Shield: (p) => (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...p}>
      <path d="M12 2 4 5v6c0 5 3.4 8.7 8 10 4.6-1.3 8-5 8-10V5l-8-3Z" /><polyline points="9 12 11 14 15 10" />
    </svg>
  ),
  Mail: (p) => (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...p}>
      <rect x="2" y="4" width="20" height="16" rx="2" /><path d="m2 7 10 6 10-6" />
    </svg>
  ),
  Users: (p) => (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...p}>
      <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" />
      <path d="M23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" />
    </svg>
  ),
  Check: (p) => (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" {...p}>
      <polyline points="20 6 9 17 4 12" />
    </svg>
  ),
  Chevron: (p) => (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...p}>
      <polyline points="6 9 12 15 18 9" />
    </svg>
  ),
  Menu: (p) => (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...p}>
      <line x1="3" y1="6" x2="21" y2="6" /><line x1="3" y1="12" x2="21" y2="12" /><line x1="3" y1="18" x2="21" y2="18" />
    </svg>
  ),
  X: (p) => (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...p}>
      <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
    </svg>
  ),
  Star: (p) => (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" stroke="none" {...p}>
      <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
    </svg>
  ),
  ArrowRight: (p) => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...p}>
      <line x1="5" y1="12" x2="19" y2="12" /><polyline points="12 5 19 12 12 19" />
    </svg>
  ),
  Lock: (p) => (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...p}>
      <rect x="3" y="11" width="18" height="10" rx="2" /><path d="M7 11V7a5 5 0 0 1 10 0v4" />
    </svg>
  ),
  Eye: (p) => (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...p}>
      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8Z" /><circle cx="12" cy="12" r="3" />
    </svg>
  ),
  GitHub: (p) => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" stroke="none" {...p}>
      <path d="M12 2C6.48 2 2 6.58 2 12.25c0 4.53 2.87 8.37 6.84 9.73.5.1.68-.22.68-.5 0-.24-.01-.87-.01-1.71-2.78.62-3.37-1.37-3.37-1.37-.46-1.2-1.11-1.52-1.11-1.52-.91-.64.07-.63.07-.63 1 .07 1.53 1.05 1.53 1.05.89 1.56 2.34 1.11 2.91.85.09-.66.35-1.11.63-1.37-2.22-.26-4.56-1.14-4.56-5.06 0-1.12.39-2.03 1.03-2.75-.1-.26-.45-1.31.1-2.72 0 0 .84-.28 2.75 1.05a9.3 9.3 0 0 1 5 0c1.91-1.33 2.75-1.05 2.75-1.05.55 1.41.2 2.46.1 2.72.64.72 1.03 1.63 1.03 2.75 0 3.93-2.34 4.79-4.57 5.05.36.32.68.94.68 1.9 0 1.37-.01 2.47-.01 2.81 0 .28.18.6.69.5A10.26 10.26 0 0 0 22 12.25C22 6.58 17.52 2 12 2Z" />
    </svg>
  ),
  Twitter: (p) => (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" stroke="none" {...p}>
      <path d="M18.9 2H22l-7.6 8.7L23 22h-7l-5.5-6.6L4.2 22H1l8.1-9.3L1.4 2h7.2l5 6.1L18.9 2Zm-1.2 18h1.7L7.4 3.9H5.6L17.7 20Z" />
    </svg>
  ),
  Discord: (p) => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" stroke="none" {...p}>
      <path d="M20.3 5.4A18 18 0 0 0 15.6 4l-.24.47a13.6 13.6 0 0 1 4.1 1.6c-1.73-.87-3.4-1.4-5.4-1.63a15.5 15.5 0 0 0-6.13 0c-2 .23-3.68.76-5.4 1.63a13.5 13.5 0 0 1 4.35-1.63L6.6 4a18 18 0 0 0-4.7 1.4C-.2 10.1-.6 14.6.5 19a18.3 18.3 0 0 0 5.5 2.8l1.06-1.7a11.6 11.6 0 0 1-1.85-.9c.16-.11.31-.23.46-.35a13 13 0 0 0 11 0c.15.12.3.24.46.35-.58.35-1.2.65-1.85.9l1.06 1.7A18.2 18.2 0 0 0 22 19c1.27-5.1.15-9.6-1.7-13.6ZM8.5 15.2c-1 0-1.9-.95-1.9-2.1s.85-2.1 1.9-2.1 1.93 1 1.9 2.1c0 1.15-.85 2.1-1.9 2.1Zm7 0c-1 0-1.9-.95-1.9-2.1s.85-2.1 1.9-2.1 1.93 1 1.9 2.1c0 1.15-.84 2.1-1.9 2.1Z" />
    </svg>
  ),
  LinkedIn: (p) => (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" stroke="none" {...p}>
      <path d="M4.98 3.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5ZM3 9h4v12H3V9Zm7 0h3.8v1.7h.05c.53-1 1.83-2.1 3.77-2.1 4 0 4.75 2.7 4.75 6.2V21h-4v-5.6c0-1.35-.02-3.1-1.9-3.1-1.9 0-2.2 1.5-2.2 3v5.7h-4V9Z" />
    </svg>
  ),
};

/* Exactly 4 supported languages */
const LANG_TABS = [
  {
    id: 'java',
    label: 'Java',
    code: [
      { t: 'kw', v: 'public class ' }, { t: 'fn', v: 'Solution' }, { t: '', v: ' {\n  ' },
      { t: 'kw', v: 'public int[] ' }, { t: 'fn', v: 'twoSum' }, { t: '', v: '(int[] nums, int target) {\n    ' },
      { t: 'kw', v: 'Map<Integer, Integer> ' }, { t: '', v: 'seen = ' }, { t: 'kw', v: 'new ' }, { t: '', v: 'HashMap<>();\n    ' },
      { t: 'kw', v: 'for ' }, { t: '', v: '(int i = 0; i < nums.length; i++) {\n      ' },
      { t: 'kw', v: 'int ' }, { t: '', v: 'diff = target - nums[i];\n      ' },
      { t: 'kw', v: 'if ' }, { t: '', v: '(seen.containsKey(diff)) ' }, { t: 'kw', v: 'return ' }, { t: '', v: 'new int[]{seen.get(diff), i};\n      seen.put(nums[i], i);\n    }\n    return new int[]{};\n  }\n}' },
    ],
  },
  {
    id: 'js',
    label: 'JavaScript',
    code: [
      { t: 'kw', v: 'function ' }, { t: 'fn', v: 'twoSum' }, { t: '', v: '(nums, target) {\n  ' },
      { t: 'kw', v: 'const ' }, { t: '', v: 'seen = ' }, { t: 'kw', v: 'new ' }, { t: '', v: 'Map();\n  ' },
      { t: 'kw', v: 'for ' }, { t: '', v: '(' }, { t: 'kw', v: 'let ' }, { t: '', v: 'i = 0; i < nums.length; i++) {\n    ' },
      { t: 'kw', v: 'const ' }, { t: '', v: 'need = target - nums[i];\n    ' },
      { t: 'kw', v: 'if ' }, { t: '', v: '(seen.has(need)) ' }, { t: 'kw', v: 'return ' }, { t: '', v: '[seen.get(need), i];\n    seen.set(nums[i], i);\n  }\n}' },
    ],
  },
  {
    id: 'py',
    label: 'Python',
    code: [
      { t: 'kw', v: 'def ' }, { t: 'fn', v: 'two_sum' }, { t: '', v: '(nums, target):\n    seen = {}\n    ' },
      { t: 'kw', v: 'for ' }, { t: '', v: 'i, n ' }, { t: 'kw', v: 'in ' }, { t: '', v: 'enumerate(nums):\n        need = target - n\n        ' },
      { t: 'kw', v: 'if ' }, { t: '', v: 'need ' }, { t: 'kw', v: 'in ' }, { t: '', v: 'seen:\n            ' },
      { t: 'kw', v: 'return ' }, { t: '', v: '[seen[need], i]\n        seen[n] = i' },
    ],
  },
  {
    id: 'cpp',
    label: 'C++',
    code: [
      { t: 'kw', v: 'vector<int> ' }, { t: 'fn', v: 'twoSum' }, { t: '', v: '(vector<int>& nums, ' }, { t: 'kw', v: 'int ' }, { t: '', v: 'target) {\n  ' },
      { t: 'kw', v: 'unordered_map<int,int> ' }, { t: '', v: 'seen;\n  ' },
      { t: 'kw', v: 'for ' }, { t: '', v: '(' }, { t: 'kw', v: 'int ' }, { t: '', v: 'i = 0; i < nums.size(); i++) {\n    ' },
      { t: 'kw', v: 'int ' }, { t: '', v: 'need = target - nums[i];\n    ' },
      { t: 'kw', v: 'if ' }, { t: '', v: '(seen.count(need)) ' }, { t: 'kw', v: 'return ' }, { t: '', v: '{seen[need], i};\n    seen[nums[i]] = i;\n  }\n}' },
    ],
  },
];

const TOPICS = ['All', 'Arrays', 'Dynamic Programming', 'Graphs', 'Trees', 'Strings'];

const FEATURES = [
  { icon: Icon.Bolt, cls: 'icon-red', title: 'Instant Judging', body: 'Submissions are compiled and run against hidden test suites in milliseconds — no queue, no waiting for a verdict.' },
  { icon: Icon.Code, cls: 'icon-cyan', title: '4 Core Languages', body: 'Practice and solve problems in Java, JavaScript, Python, or C++ with full standard library support.' },
  { icon: Icon.Layers, cls: 'icon-amber', title: 'Curated Problem Library', body: 'Hand-tagged problems organized by topic and difficulty, targeting real skill gaps.' },
  { icon: Icon.Trophy, cls: 'icon-green', title: 'Global Leaderboard', body: 'Every accepted submission moves your rank. Compete on a live board that tracks top coders.' },
  { icon: Icon.Chart, cls: 'icon-cyan', title: 'Deep Analytics', body: 'Track accuracy, solve streaks, and difficulty breakdowns across easy, medium, and hard challenges.' },
  { icon: Icon.Shield, cls: 'icon-red', title: 'Sandboxed Execution', body: 'Every run happens in an isolated, network-locked container — your code, and everyone else\'s, stays contained.' },
];

const STEPS = [
  { n: '01', title: 'Pick a problem', body: 'Filter the library by topic, pattern, or difficulty until you find the right challenge.' },
  { n: '02', title: 'Submit your solution', body: 'Write and run your code in Java, JS, Python, or C++, right in the workspace.' },
  { n: '03', title: 'Get judged instantly', body: 'Receive a detailed verdict with runtime, memory, and failing test cases in milliseconds.' },
];

const CONTEST_FEATURES = [
  { icon: Icon.Mail, title: 'Invite-only, by design', body: 'Send private contest invites straight to a candidate\'s inbox — each one carries a unique, one-time access code.' },
  { icon: Icon.Eye, title: 'Built-in proctoring', body: 'Full-screen exit attempts are tracked automatically and the session locks itself after repeated warnings.' },
  { icon: Icon.Lock, title: 'Scoped live leaderboard', body: 'Every contest gets its own leaderboard — ranked by score, solve count, and runtime, visible to the host in real time.' },
];

const TESTIMONIALS = [
  { quote: "CodeXO's instant judging cut my interview prep time in half. I could iterate on a wrong answer in seconds.", name: 'Aditi R.', role: 'Software Engineer', initials: 'AR' },
  { quote: 'The difficulty breakdown on my analytics page showed me I was avoiding graph problems. Three weeks later they stopped being my weak spot.', name: 'Marcus T.', role: 'CS Student', initials: 'MT' },
  { quote: 'We run our whole cohort through CodeXO. The leaderboard alone does more for engagement than any lecture.', name: 'Lena K.', role: 'Program Director', initials: 'LK' },
];

const FAQS = [
  { q: 'Is CodeXO completely free?', a: 'Yes, CodeXO is free to use for all core features including practice problems, instant judging, and the global leaderboard.' },
  { q: 'What programming languages are supported?', a: 'We currently support Java, JavaScript, Python, and C++ with full standard library access.' },
  { q: 'How does the scoring system work?', a: 'Points are awarded based on problem difficulty and your submission\'s efficiency (runtime and memory usage).' },
  { q: 'Can I use CodeXO for interview prep?', a: 'Absolutely. Our curated problem library includes patterns and topics frequently asked in top tech company interviews.' },
  { q: 'Can I host a private contest for my class or team?', a: 'Yes — apply for host access from your dashboard. Once verified, you can create invite-only contests with timed windows and full-screen proctoring.' },
];

const LIVE_FEED = [
  { user: 'kavya_r', problem: 'Two Sum', lang: 'Java', ms: 12 },
  { user: 'devon.k', problem: 'Binary Tree Paths', lang: 'Python', ms: 34 },
  { user: 'wei_chen', problem: 'Merge Intervals', lang: 'C++', ms: 8 },
  { user: 'sofia_m', problem: 'LRU Cache', lang: 'JavaScript', ms: 21 },
  { user: 'arjun.p', problem: 'Course Schedule', lang: 'Java', ms: 45 },
  { user: 'noah_t', problem: 'Word Break', lang: 'Python', ms: 19 },
  { user: 'priya.d', problem: 'Longest Substring', lang: 'C++', ms: 6 },
  { user: 'liam_o', problem: 'Clone Graph', lang: 'JavaScript', ms: 28 },
];

/* ============================================================
   Scroll-reveal wrapper — fades/slides children in once, the
   first time they cross into the viewport.
   ============================================================ */
function Reveal({ children, className = '', delay = 0, as: Tag = 'div', ...rest }) {
  const ref = useRef(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const node = ref.current;
    if (!node) return undefined;
    if (typeof IntersectionObserver === 'undefined') {
      setVisible(true);
      return undefined;
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          observer.unobserve(node);
        }
      },
      { threshold: 0.15, rootMargin: '0px 0px -40px 0px' }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  return (
    <Tag
      ref={ref}
      className={`reveal ${visible ? 'is-visible' : ''} ${className}`.trim()}
      style={{ transitionDelay: `${delay}ms` }}
      {...rest}
    >
      {children}
    </Tag>
  );
}

const NAV_SECTIONS = [
  { id: 'problem-library', label: 'Problems' },
  { id: 'leaderboard', label: 'Leaderboard' },
  { id: 'contests', label: 'Contests' },
  { id: 'faq', label: 'FAQ' },
];

export default function Landing() {
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [activeLang, setActiveLang] = useState('java');
  const [activeTopic, setActiveTopic] = useState('All');
  const [openFaq, setOpenFaq] = useState(0);
  const [activeSection, setActiveSection] = useState('');
  const [scrolled, setScrolled] = useState(false);

  const [stats, setStats] = useState({ totalProblems: 0, totalUsers: 0, totalSubmissions: 0, supportedLanguagesCount: 4 });
  const [problems, setProblems] = useState([]);
  const [leaderboard, setLeaderboard] = useState([]);

  useEffect(() => {
    async function loadData() {
      try {
        const [statsData, problemsData, leaderboardData] = await Promise.all([
          fetchLandingStats().catch(() => null),
          fetchPublicProblems().catch(() => []),
          fetchPublicLeaderboard().catch(() => []),
        ]);
        if (statsData) setStats(statsData);
        if (problemsData) setProblems(problemsData);
        if (leaderboardData) setLeaderboard(leaderboardData);
      } catch (err) {
        console.error('Failed to load landing page data:', err);
      }
    }
    loadData();
  }, []);

  /* Sticky header shadow/blur intensifies after scrolling past the hero */
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  /* Track which section is in view so the nav can highlight it */
  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return undefined;
    const ids = NAV_SECTIONS.map((s) => s.id);
    const els = ids.map((id) => document.getElementById(id)).filter(Boolean);
    if (els.length === 0) return undefined;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) setActiveSection(entry.target.id);
        });
      },
      { rootMargin: '-45% 0px -45% 0px', threshold: 0 }
    );
    els.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [problems, leaderboard]);

  const scrollToSection = useCallback((id) => {
    setMobileOpen(false);
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, []);

  const scrollToTop = useCallback(() => {
    setMobileOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const currentLang = LANG_TABS.find((l) => l.id === activeLang) || LANG_TABS[0];
  const visibleProblems = activeTopic === 'All'
    ? problems
    : problems.filter((p) => p.topic === activeTopic || p.category === activeTopic);

  const goToLogin = () => navigate('/login');
  const goToRegister = () => navigate('/register');

  return (
    <div className="lp-root">
      {/* ---------------- HEADER ---------------- */}
      <header className={`lp-header ${scrolled ? 'is-scrolled' : ''}`}>
        <div className="lp-header-inner">
          <button className="lp-logo" onClick={scrollToTop}>
            <span className="lp-logo-mark"><Icon.Bolt /></span>
            Code<span>XO</span>
          </button>

          <nav className="lp-nav-links">
            {NAV_SECTIONS.map((s) => (
              <button
                key={s.id}
                className={`lp-nav-link ${activeSection === s.id ? 'active' : ''}`}
                onClick={() => scrollToSection(s.id)}
              >
                {s.label}
              </button>
            ))}
          </nav>

          <div className="lp-header-actions">
            <button className="lp-btn lp-btn-ghost" onClick={goToLogin}>Log in</button>
            <button className="lp-btn lp-btn-primary" onClick={goToRegister}>Sign up free</button>
            <button className="lp-menu-toggle" onClick={() => setMobileOpen((v) => !v)} aria-label="Toggle menu" aria-expanded={mobileOpen}>
              {mobileOpen ? <Icon.X /> : <Icon.Menu />}
            </button>
          </div>
        </div>

        <div className={`lp-mobile-menu ${mobileOpen ? 'open' : ''}`}>
          {NAV_SECTIONS.map((s) => (
            <button
              key={s.id}
              className={`lp-nav-link ${activeSection === s.id ? 'active' : ''}`}
              onClick={() => scrollToSection(s.id)}
            >
              {s.label}
            </button>
          ))}
          <div className="lp-mobile-menu-actions">
            <button className="lp-btn lp-btn-ghost" onClick={goToLogin}>Log in</button>
            <button className="lp-btn lp-btn-primary" onClick={goToRegister}>Sign up free</button>
          </div>
        </div>
      </header>

      {/* ---------------- HERO ---------------- */}
      <section className="lp-hero" id="home">
        <div className="lp-hero-glow lp-hero-glow-a" aria-hidden="true" />
        <div className="lp-hero-glow lp-hero-glow-b" aria-hidden="true" />
        <div className="lp-grid-overlay" aria-hidden="true" />

        <div className="lp-shell lp-hero-inner">
          <div className="lp-hero-copy">
            <span className="lp-eyebrow"><span className="pulse-dot" />Core Languages: Java, JS, Python, C++</span>
            <h1 className="lp-hero-title">
              Prove your code.<br />Not just <span className="accent">write it.</span>
            </h1>
            <p className="lp-hero-sub">
              CodeXO is the evaluation platform where developers solve real problems, get judged instantly with detailed
              verdicts, and climb a live leaderboard — built for people who want proof, not participation.
            </p>
            <div className="lp-hero-cta-row">
              <button className="lp-btn lp-btn-primary lp-btn-lg" onClick={goToRegister}>
                Start solving — it's free <Icon.ArrowRight />
              </button>
              <button className="lp-btn lp-btn-ghost lp-btn-lg" onClick={() => scrollToSection('problem-library')}>
                Explore problems
              </button>
            </div>

            <div className="lp-hero-trust">
              <div className="lp-avatar-stack">
                <span className="avatar-placeholder">AR</span>
                <span className="avatar-placeholder">MT</span>
                <span className="avatar-placeholder">LK</span>
                <span className="avatar-placeholder">+</span>
              </div>
              <span className="lp-hero-trust-text"><strong>{stats.totalUsers || '42,000'}+</strong> developers already solving on CodeXO</span>
            </div>
          </div>

          <div className="lp-hero-visual">
            <div className="lp-console-frame">
              <div className="lp-console-topbar">
                <div className="lp-console-dots"><span /><span /><span /></div>
                <span className="lp-console-filename">two_sum.{currentLang.id}</span>
                <div className="lp-console-lang-tabs">
                  {LANG_TABS.map((l) => (
                    <button
                      key={l.id}
                      className={activeLang === l.id ? 'active' : ''}
                      onClick={() => setActiveLang(l.id)}
                    >
                      {l.label}
                    </button>
                  ))}
                </div>
              </div>
              <div className="lp-console-body">
                <pre className="lp-console-code">
                  {currentLang.code.map((tok, i) => (
                    <span key={i} className={tok.t ? `tok-${tok.t}` : ''}>{tok.v}</span>
                  ))}
                </pre>
                <div className="lp-console-divider" />
                <div className="lp-console-tests">
                  <div className="lp-console-test-row">
                    <span className="test-name"><span className="test-pass"><Icon.Check /></span>Test case 1</span>
                    <span className="test-time">4ms</span>
                  </div>
                  <div className="lp-console-test-row">
                    <span className="test-name"><span className="test-pass"><Icon.Check /></span>Test case 2</span>
                    <span className="test-time">3ms</span>
                  </div>
                </div>
                <div className="lp-console-footer">
                  <span className="lp-console-verdict"><Icon.Check /> Accepted</span>
                  <span className="lp-console-metric">Runtime beats <strong>94%</strong> · 12ms</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ---------------- LIVE VERDICT TICKER ---------------- */}
      <div className="lp-ticker" role="marquee" aria-label="Recently accepted submissions">
        <div className="lp-ticker-track">
          {[...LIVE_FEED, ...LIVE_FEED].map((item, i) => (
            <span className="lp-ticker-item" key={i}>
              <span className="lp-ticker-check"><Icon.Check /></span>
              <strong>{item.user}</strong>&nbsp;solved&nbsp;<strong>{item.problem}</strong>
              <span className="lp-ticker-meta">{item.lang} · {item.ms}ms</span>
            </span>
          ))}
        </div>
      </div>

      {/* ---------------- STATS ---------------- */}
      <section className="lp-stats-strip" id="stats">
        <div className="lp-shell lp-stats-grid">
          <Reveal as="div" className="lp-stat-card">
            <span className="lp-stat-value lp-mono">{stats.totalProblems || 0}</span>
            <span className="lp-stat-label">Problems</span>
          </Reveal>
          <Reveal as="div" className="lp-stat-card" delay={60}>
            <span className="lp-stat-value lp-mono">{stats.totalUsers || 0}</span>
            <span className="lp-stat-label">Developers</span>
          </Reveal>
          <Reveal as="div" className="lp-stat-card" delay={120}>
            <span className="lp-stat-value lp-mono">{stats.totalSubmissions || 0}</span>
            <span className="lp-stat-label">Submissions judged</span>
          </Reveal>
          <Reveal as="div" className="lp-stat-card" delay={180}>
            <span className="lp-stat-value lp-mono">4</span>
            <span className="lp-stat-label">Supported languages</span>
          </Reveal>
        </div>
      </section>

      {/* ---------------- FEATURES ---------------- */}
      <section className="lp-section" id="features">
        <div className="lp-shell">
          <Reveal className="lp-section-head">
            <span className="lp-eyebrow">Platform</span>
            <h2 className="lp-section-title">Everything a serious judging platform needs</h2>
            <p className="lp-section-sub">
              Built for the full loop: practice, get a real verdict, see where you stand, and come back sharper.
            </p>
          </Reveal>
          <div className="lp-features-grid">
            {FEATURES.map((f, i) => (
              <Reveal as="div" className="lp-feature-card" key={f.title} delay={i * 70}>
                <div className={`lp-feature-icon ${f.cls}`}><f.icon /></div>
                <h3>{f.title}</h3>
                <p>{f.body}</p>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ---------------- HOW IT WORKS ---------------- */}
      <section className="lp-section lp-section-tight lp-section-alt" id="how-it-works">
        <div className="lp-shell">
          <Reveal className="lp-section-head centered">
            <span className="lp-eyebrow">The loop</span>
            <h2 className="lp-section-title">From problem to verdict in three steps</h2>
          </Reveal>
          <div className="lp-steps-grid">
            {STEPS.map((s, i) => (
              <Reveal as="div" className="lp-step-card" key={s.n} delay={i * 90}>
                <div className="lp-step-number lp-mono">{s.n}</div>
                <h3>{s.title}</h3>
                <p>{s.body}</p>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ---------------- CONTESTS ---------------- */}
      <section className="lp-section" id="contests">
        <div className="lp-shell lp-contests-split">
          <Reveal className="lp-contests-copy">
            <span className="lp-eyebrow"><Icon.Trophy style={{ width: 13, height: 13 }} />Host mode</span>
            <h2 className="lp-section-title">Run real assessments, not just practice sets</h2>
            <p className="lp-section-sub" style={{ marginBottom: 28 }}>
              Verified hosts can spin up timed, invite-only contests with proctoring built in — perfect for technical
              screens, hackathons, and classroom assessments.
            </p>
            <ul className="lp-contest-feature-list">
              {CONTEST_FEATURES.map((c) => (
                <li key={c.title}>
                  <span className="lp-contest-feature-icon"><c.icon /></span>
                  <div>
                    <h4>{c.title}</h4>
                    <p>{c.body}</p>
                  </div>
                </li>
              ))}
            </ul>
            <button className="lp-btn lp-btn-primary" onClick={goToRegister}>
              Apply for host access <Icon.ArrowRight />
            </button>
          </Reveal>

          <Reveal className="lp-contest-mock" delay={120}>
            <div className="lp-contest-card">
              <div className="lp-contest-card-head">
                <span className="lp-contest-badge">LIVE</span>
                <span className="lp-contest-timer lp-mono">28:41 remaining</span>
              </div>
              <h4>Spring Onsite Screen — Batch 4</h4>
              <p className="lp-contest-sub">3 problems · Invite-only · Full-screen proctoring</p>
              <div className="lp-contest-progress"><span style={{ width: '64%' }} /></div>
              <div className="lp-contest-participants">
                <div className="lp-avatar-stack">
                  <span className="avatar-placeholder">JS</span>
                  <span className="avatar-placeholder">PK</span>
                  <span className="avatar-placeholder">RM</span>
                  <span className="avatar-placeholder">+9</span>
                </div>
                <span>12 candidates active</span>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* ---------------- SHOWCASE: PROBLEMS + LEADERBOARD ---------------- */}
      <section className="lp-section lp-section-alt">
        <div className="lp-shell">
          <Reveal className="lp-section-head">
            <span className="lp-eyebrow">Inside CodeXO</span>
            <h2 className="lp-section-title">A library and a leaderboard synced live with our DB</h2>
            <p className="lp-section-sub">
              Browse problems, solve them in the workspace, and see your rank update dynamically.
            </p>
          </Reveal>

          <div className="lp-showcase-split">
            {/* Dynamic Problems List */}
            <Reveal as="div" className="lp-panel-card" id="problem-library">
              <div className="lp-panel-header">
                <h4>Problem Library</h4>
                <span className="lp-panel-header-tag">{visibleProblems.length} shown</span>
              </div>
              <div className="lp-pill-row">
                {TOPICS.map((t) => (
                  <button
                    key={t}
                    className={`lp-topic-pill ${activeTopic === t ? 'active' : ''}`}
                    onClick={() => setActiveTopic(t)}
                  >
                    {t}
                  </button>
                ))}
              </div>
              <div className="lp-problem-list">
                {visibleProblems.length === 0 ? (
                  <div className="lp-empty-filter">No problems found in the database for this topic.</div>
                ) : (
                  visibleProblems.slice(0, 10).map((p, idx) => (
                    <div className="lp-problem-row" key={p.id || idx} onClick={goToRegister}>
                      <span className="idx-tag lp-mono">#{p.id || idx + 1}</span>
                      <span className="p-title">{p.title}</span>
                      <span className={`lp-diff diff-${(p.difficulty || 'Easy').toLowerCase()}`}>
                        {p.difficulty || 'Easy'}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </Reveal>

            {/* Dynamic Leaderboard */}
            <Reveal as="div" className="lp-panel-card" delay={100} id="leaderboard">
              <div className="lp-panel-header">
                <h4>Global Leaderboard</h4>
                <span className="lp-panel-header-tag lp-panel-header-tag-live"><span className="pulse-dot" />Live</span>
              </div>
              <div className="lp-leaderboard-list">
                {leaderboard.length === 0 ? (
                  <div className="lp-empty-filter">No entries on the leaderboard yet.</div>
                ) : (
                  leaderboard.slice(0, 5).map((u, idx) => (
                    <div className="lp-lb-row" key={u.id || idx}>
                      <span className={`lp-rank-disc ${idx === 0 ? 'rank-gold' : idx === 1 ? 'rank-silver' : idx === 2 ? 'rank-bronze' : 'rank-std'}`}>
                        {idx + 1}
                      </span>
                      <div className="lp-lb-user">
                        <span className="lp-mini-avatar">{(u.username || u.name || 'User').slice(0, 2).toUpperCase()}</span>
                        <span>{u.username || u.name}</span>
                      </div>
                      <span className="lp-points-capsule lp-mono">{u.score || u.points || 0} pts</span>
                    </div>
                  ))
                )}
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      {/* ---------------- TESTIMONIALS ---------------- */}
      <section className="lp-section lp-section-tight" id="testimonials">
        <div className="lp-shell">
          <Reveal className="lp-section-head centered">
            <span className="lp-eyebrow">Trusted by developers</span>
            <h2 className="lp-section-title">Built for engineers who want proof</h2>
          </Reveal>
          <div className="lp-testimonial-grid">
            {TESTIMONIALS.map((t, i) => (
              <Reveal as="div" className="lp-testimonial-card" key={t.name} delay={i * 80}>
                <div className="lp-testimonial-stars">
                  {Array.from({ length: 5 }).map((_, j) => <Icon.Star key={j} />)}
                </div>
                <p className="quote">{t.quote}</p>
                <div className="lp-testimonial-person">
                  <span className="avatar-placeholder">{t.initials}</span>
                  <div>
                    <h5>{t.name}</h5>
                    <span>{t.role}</span>
                  </div>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ---------------- FAQ SECTION ---------------- */}
      <section className="lp-section lp-section-alt" id="faq">
        <div className="lp-shell">
          <Reveal className="lp-section-head centered">
            <span className="lp-eyebrow">Questions</span>
            <h2 className="lp-section-title">Frequently asked questions</h2>
          </Reveal>
          <div className="lp-faq-list">
            {FAQS.map((f, i) => (
              <Reveal as="div" className={`lp-faq-item ${openFaq === i ? 'open' : ''}`} key={f.q} delay={i * 50}>
                <button className="lp-faq-question" onClick={() => setOpenFaq(openFaq === i ? -1 : i)}>
                  {f.q}
                  <Icon.Chevron />
                </button>
                <div className="lp-faq-answer">
                  <p>{f.a}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ---------------- CTA BANNER ---------------- */}
      <section className="lp-section lp-section-tight">
        <div className="lp-shell">
          <Reveal className="lp-cta-banner">
            <div className="lp-cta-glow" aria-hidden="true" />
            <h2>Ready to get judged?</h2>
            <p>Start building your track record on CodeXO today — free, forever.</p>
            <div className="lp-cta-banner-actions">
              <button className="lp-btn lp-btn-primary lp-btn-lg" onClick={goToRegister}>Create free account</button>
              <button className="lp-btn lp-btn-ghost lp-btn-lg" onClick={goToLogin}>I already have an account</button>
            </div>
          </Reveal>
        </div>
      </section>

      {/* ---------------- FOOTER ---------------- */}
      <footer className="lp-footer">
        <div className="lp-footer-glow" aria-hidden="true" />
        <div className="lp-shell lp-footer-grid">
          <div className="lp-footer-brand">
            <button className="lp-logo" style={{ fontSize: '18px' }} onClick={scrollToTop}>
              <span className="lp-logo-mark"><Icon.Bolt /></span>
              Code<span>XO</span>
            </button>
            <p>The coding and evaluation platform for developers who want proof, not promises.</p>
            <p className="lp-footer-comment lp-mono">// judged in milliseconds, ranked in real time</p>
            <div className="lp-footer-socials">
              <a href="#github" aria-label="GitHub"><Icon.GitHub /></a>
              <a href="#twitter" aria-label="Twitter"><Icon.Twitter /></a>
              <a href="#discord" aria-label="Discord"><Icon.Discord /></a>
              <a href="#linkedin" aria-label="LinkedIn"><Icon.LinkedIn /></a>
            </div>
          </div>

          <div className="lp-footer-col">
            <h5>Product</h5>
            <ul>
              <li><a onClick={() => scrollToSection('problem-library')}>Problems</a></li>
              <li><a onClick={() => scrollToSection('leaderboard')}>Leaderboard</a></li>
              <li><a onClick={() => scrollToSection('contests')}>Contests</a></li>
              <li><a onClick={() => scrollToSection('features')}>Features</a></li>
            </ul>
          </div>

          <div className="lp-footer-col">
            <h5>Company</h5>
            <ul>
              <li><a href="#about">About</a></li>
              <li><a href="#careers">Careers</a></li>
              <li><a href="#blog">Blog</a></li>
            </ul>
          </div>

          <div className="lp-footer-col">
            <h5>Resources</h5>
            <ul>
              <li><a href="#docs">Docs</a></li>
              <li><a href="#community">Community</a></li>
              <li><a onClick={() => scrollToSection('faq')}>FAQ</a></li>
            </ul>
          </div>

          <div className="lp-footer-col">
            <h5>Legal</h5>
            <ul>
              <li><a href="#privacy">Privacy</a></li>
              <li><a href="#terms">Terms</a></li>
            </ul>
          </div>
        </div>

        <div className="lp-shell lp-footer-bottom">
          <span>© 2026 CodeXO. All rights reserved.</span>
          <span className="lp-footer-status"><span className="pulse-dot pulse-dot-green" />All judging systems operational</span>
        </div>
      </footer>

      <ChatBot />
    </div>
  );
}
