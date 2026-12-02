/* Shown whenever a course / service photo is missing or can't be loaded.
   Put the file in the /images folder with exactly this name. */
const COMING_SOON_IMG = 'images/photo_coming_soon_2048.webp';

/* Optimised images: tools/optimize-images.mjs writes img-manifest.js (window.UMA_IMG) listing the WebP sizes it made
   for every JPEG/PNG. Images that JavaScript creates (course detail gallery, content-manager cards) call this so they
   get a responsive WebP srcset too. If the manifest is missing or has no entry, nothing changes - the original src loads. */
function umaOptimise(img, sizes) {
    const m = window.UMA_IMG && window.UMA_IMG[img.getAttribute('src')];
    if (!m || !m.w || !m.w.length) return;
    img.srcset = m.w.map(w => m.s + '-' + w + '.webp ' + w + 'w').join(', ');
    if (sizes && m.w.length > 1) img.sizes = sizes;
}
// Public Desk number - kept in pieces on purpose so it is not sitting in the page source as plain text. Update anytime.
const WHATSAPP_NUMBER = ['91', '83404', '34138'].join('');
// Every <a data-wa> in the HTML gets its WhatsApp link filled in here (optional data-wa-text = pre-filled message).
(function wireWhatsAppLinks() {
    function wire() {
        document.querySelectorAll('a[data-wa]').forEach(function (a) {
            var t = a.getAttribute('data-wa-text');
            a.href = 'https://wa.me/' + WHATSAPP_NUMBER + (t ? '?text=' + encodeURIComponent(t) : '');
        });
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', wire); else wire();
})();
/* ============================================================================
   UNIQUE REFERENCE IDs — shared across every backend record type
   ----------------------------------------------------------------------------
   One consistent ID scheme for anything that gets saved to the Sheet backend,
   so a person can be given a single code to reference no matter which "desk"
   it belongs to: PREFIX-YYYYMMDD-XXXX
     - PREFIX tells you the record type at a glance:
         STU  = Student / Admission record
         ENQ  = Enquiry (Learning Campus or Services Studio)
         INV  = Invoice (Services Studio / paid course fee — added when the
                invoicing feature is built)
         SRV  = Service engagement / project (Services Studio clients)
         CERT = Certificate (already has its own ID scheme in viewCertificate()
                — kept as-is since it's derived from name+course+date and
                needs to stay reproducible, not random)
     - YYYYMMDD is today's date, so IDs sort/scan chronologically at a glance.
     - XXXX is 4 random base-36 characters for uniqueness within the day.
   This is generated client-side and sent to the backend as `uniqueId` on
   every register/enquiry call — Code.gs just needs to store whatever value
   arrives in that field rather than generating its own, so the same ID a
   student/enquirer is shown on screen is exactly what staff see in the Sheet
   and in the Staff Panel. See the GOOGLE SHEET BACKEND SETUP note below for
   the extra Sheet column this needs. ============================ */
   function generateUniqueId(prefix) {
    const now = new Date();
    const datePart = now.getFullYear().toString() +
        String(now.getMonth() + 1).padStart(2, '0') +
        String(now.getDate()).padStart(2, '0');
    const randomPart = Math.random().toString(36).slice(2, 6).toUpperCase();
    return `${prefix}-${datePart}-${randomPart}`;
}

/* Every ID from generateUniqueId() embeds its creation date as YYYYMMDD
   right after the prefix (STU-20260811-A1B2 -> 2026-08-11). Admin lists use
   this to sort "newest to oldest" without needing a separate timestamp
   column — if a record has no parseable ID, it sorts to the bottom. */
/* Formats any date-ish value the Sheet backend might send back (a real
   Date, an ISO string, or a Sheet-native date string) into a readable
   "11 Aug 2026" style string. Returns '' for anything unparseable so
   callers can just do `${formatDate(x) ? 'Enrolled: ' + formatDate(x) : ''}`
   without extra checks. */
function formatDate(value) {
    if (!value) return '';
    const d = new Date(value);
    if (isNaN(d.getTime())) return '';
    return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

function dateFromUniqueId(uniqueId) {
    if (!uniqueId) return 0;
    const match = String(uniqueId).match(/-(\d{8})-/);
    if (!match) return 0;
    const y = match[1].slice(0, 4), m = match[1].slice(4, 6), d = match[1].slice(6, 8);
    const t = new Date(`${y}-${m}-${d}`).getTime();
    return isNaN(t) ? 0 : t;
}
/* ============================================================================
   COURSE DURATIONS
   ----------------------------------------------------------------------------
   Single source of truth for how long each course runs. Keyed by the EXACT
   course name used in the "New Admission" dropdown (#admCourse) so the same
   map drives three things:
     1. The small duration ribbon shown on every course card (applyCourseDurations()).
     2. The "Duration" field on the Detail page (openDetail() reads this too).
     3. Auto-filling the Duration field on the New Admission form when staff
        pick a course — staff can still overwrite it per-student (e.g. a
        student doing an accelerated or extended batch) since admissions send
        whatever is in that field, not this default.
   Edit the values below any time — every place duration is shown updates
   automatically, nothing else needs to change. ============================ */
const COURSE_DURATIONS = {
    /* These three were fixed by the owner directly \u2014 not auto-adjusted. */
    "Advanced Excel + Macro/VBA with AI": "1.5 Months",
    "Data Analytics and Data Science with AI": "6 Months",
    "Python Programming": "1.5 Months",

    /* Everyone else: set to the typical duration charged by local Jaipur
       computer institutes for that subject, then +1 week on top so our
       course still reads as more thorough than the market average. */
    "Macro & VBA Engineering": "2 Months 1 Week",
    "AI": "7 Weeks",
    "Looker Studio / Power BI / Tableau": "2 Months 1 Week",
    "Google Workspace with AI": "1 Month 1 Week",
    "Google Apps Script": "7 Weeks",
    "PHP Language": "2 Months 1 Week",
    "MERN Full Stack Development": "4 Months 1 Week",
    "C,C Plus,C++ Programming": "2 Months 1 Week",
    "SQL Database Management": "7 Weeks",
    "JavaScript, HTML5, CSS3": "2 Months 1 Week",
    "Website Development": "3 Months 1 Week",
    "ERP Development": "4 Months 1 Week",
    "Rhino & Matrix Jewellery Designing": "2 Months 1 Week",
    "CAD Designing": "2 Months 1 Week",
    "Adobe Photoshop, Figma, Canva & CorelDRAW Designing": "2 Months 1 Week",
    "Digital Marketing & SEO": "3 Months 1 Week",
    "Tally Prime with GST": "2 Months 1 Week",
    "Advance Diploma In Finance and Accounting (ADFA)": "6 Months 1 Week",
    "Hindi & English Typing": "2 Months 1 Week",
    "Logo / Post & Creative Designing": "7 Weeks",
    "Basic Computer & Logic Building": "1 Month 1 Week",
    "Internet Surfing": "22 Days",
    "MS-Office": "7 Weeks",
    "DCA": "6 Months 1 Week",
    "ADCA": "12 Months 1 Week",
    "ADCA PLUS": "15 Months 1 Week",
    "O-LEVEL": "12 Months 1 Week",
    "INDESIGN": "1 Month 1 Week",
    "GRAPHIC DESIGN": "3 Months 1 Week",
    "Spoken English": "2 Months 1 Week",
    "Android App Development": "3 Months 1 Week"
};

/* ============================================================================
   COURSE RATINGS
   ----------------------------------------------------------------------------
   Same pattern as COURSE_DURATIONS above \u2014 keyed by the exact course title,
   drives the star badge on every course card (applyCourseRatings()) AND the
   star row on the Detail page (openDetail() reads this too). Values are out
   of 5. Edit any time. ============================================ */
const COURSE_RATINGS = {
    "Advanced Excel + Macro/VBA with AI": 5.0,
    "Data Analytics and Data Science with AI": 5.0,
    "Python Programming": 4.8,
    "Macro & VBA Engineering": 4.8,
    "AI": 4.9,
    "Looker Studio / Power BI / Tableau": 4.7,
    "Google Workspace with AI": 4.6,
    "Google Apps Script": 4.6,
    "PHP Language": 4.6,
    "MERN Full Stack Development": 4.8,
    "C,C Plus,C++ Programming": 4.5,
    "SQL Database Management": 4.6,
    "JavaScript, HTML5, CSS3": 4.6,
    "Website Development": 4.7,
    "ERP Development": 4.6,
    "Rhino & Matrix Jewellery Designing": 4.7,
    "CAD Designing": 4.6,
    "Adobe Photoshop, Figma, Canva & CorelDRAW Designing": 4.6,
    "Digital Marketing & SEO": 4.7,
    "Tally Prime with GST": 4.8,
    "Advance Diploma In Finance and Accounting (ADFA)": 4.7,
    "Hindi & English Typing": 4.5,
    "Logo / Post & Creative Designing": 4.5,
    "Basic Computer & Logic Building": 4.5,
    "Internet Surfing": 4.5,
    "MS-Office": 4.6,
    "DCA": 4.6,
    "ADCA": 4.7,
    "ADCA PLUS": 4.8,
    "O-LEVEL": 4.6,
    "INDESIGN": 4.5,
    "GRAPHIC DESIGN": 4.6,
    "Spoken English": 4.7,
    "Android App Development": 4.7
};

/* Renders a 5-star row (rounded to the nearest whole star for the icons)
   plus the exact numeric score, e.g. "\u2605\u2605\u2605\u2605\u2605 5.0" or "\u2605\u2605\u2605\u2605\u2606 4.5". */
function renderStars(rating) {
    const filled = Math.max(0, Math.min(5, Math.round(rating)));
    return '\u2605'.repeat(filled) + '\u2606'.repeat(5 - filled) + ' ' + rating.toFixed(1);
}

/* Injects a duration ribbon onto every course card (Learning Campus column
   only — Services Studio cards are project-based, not duration-based) and
   sets data-duration on each card so openDetail()'s existing duration lookup
   picks it up automatically. Matches purely by the card's visible title
   against COURSE_DURATIONS, so it keeps working even if cards get reordered
   or new ones get added — just add the new title to the map above. */
function applyCourseDurations() {
    document.querySelectorAll('.academy-column .card').forEach(card => {
        const titleEl = card.querySelector('.card-title');
        if (!titleEl) return;
        const title = titleEl.textContent.trim();
        const duration = COURSE_DURATIONS[title];
        if (!duration) return;

        card.setAttribute('data-duration', duration);

        const carousel = card.querySelector('.card-image-carousel');
        if (carousel && !carousel.querySelector('.card-duration-badge')) {
            const badge = document.createElement('span');
            badge.className = 'card-duration-badge';
            badge.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 3"/></svg>' + duration;
            carousel.appendChild(badge);
        }
    });
}
document.addEventListener('DOMContentLoaded', applyCourseDurations);

/* Injects a star-rating badge onto every course card (top-left of the image,
   mirrors the duration ribbon on the top-right) using COURSE_RATINGS above,
   and sets data-rating on the card so openDetail() picks it up too. */
function applyCourseRatings() {
    document.querySelectorAll('.academy-column .card').forEach(card => {
        const titleEl = card.querySelector('.card-title');
        if (!titleEl) return;
        const title = titleEl.textContent.trim();
        const rating = COURSE_RATINGS[title];
        if (!rating) return;

        card.setAttribute('data-rating', rating);
        // Rating badge is intentionally NOT shown on the card image itself
        // anymore (front of the card) — it's only shown on the course's
        // Detail page (see openDetail()'s #detailRating block below).
    });
}
document.addEventListener('DOMContentLoaded', applyCourseRatings);

/* ---------- COURSE CURRICULUM DATA (educational courses) ----------
   Keyed by a short slug (matches each course card's data-course attribute).
   Used by openDetail() to render the description + a structured
   curriculum/features/roles/highlights breakdown for that course. */
const courses = {
    "macro-vba": {
        title: "Macro & VBA Engineering",
        description: "Master Microsoft Excel automation using VBA and build professional automation tools, dashboards, reporting systems and custom Excel Add-ins for real business requirements.",
curriculum: [
    {
        title: "Macro & VBA Basics",
        topics: [
            "Excel Automation",
            "Macro Recorder",
            "VBA Editor",
            "Variables",
            "Data Types",
            "Procedures & Functions"
        ]
    },
    {
        title: "Programming Fundamentals",
        topics: [
            "If...Else",
            "Select Case",
            "Loops",
            "Arrays",
            "Error Handling",
            "Debugging"
        ]
    },
    {
        title: "Excel Object Model",
        topics: [
            "Workbook",
            "Worksheet",
            "Range & Cells",
            "Rows & Columns",
            "Named Ranges",
            "Events"
        ]
    },
    {
        title: "Data Automation",
        topics: [
            "Sorting & Filtering",
            "Find & Replace",
            "Formatting",
            "Data Validation",
            "Pivot Tables",
            "Charts"
        ]
    },
    {
        title: "UserForms & UI",
        topics: [
            "TextBox",
            "ComboBox",
            "ListBox",
            "Buttons",
            "Validation",
            "Event Handling"
        ]
    },
    {
        title: "File & Office Automation",
        topics: [
            "PDF Export",
            "File Handling",
            "Folder Operations",
            "Outlook Email",
            "Workbook Management",
            "Templates"
        ]
    },
    {
        title: "Advanced VBA",
        topics: [
            "Collections",
            "Dictionary",
            "Class Modules",
            "Custom Functions",
            "Performance Optimization",
            "Code Reusability"
        ]
    },
    {
        title: "Integration & Deployment",
        topics: [
            "APIs",
            "JSON/XML",
            "Database Basics",
            "Custom Add-ins",
            "Ribbon Customization",
            "Deployment"
        ]
    },
    {
        title: "Real-World Projects",
        topics: [
            "MIS Reports",
            "Dashboards",
            "Payroll",
            "Inventory",
            "Invoice System",
            "Business Automation"
        ]
    }
],
        features: ["Hands-on Projects", "Professional Code Reviews", "Reusable Templates", "LMS Access", "Assignments", "Certificate"],
        roles: ["Excel VBA Developer", "MIS Executive", "Business Automation Developer", "Reporting Analyst", "Data Analyst (Excel/VBA)", "Automation Consultant and More"],
        highlights: ["Build Professional Add-ins", "Real Business Projects", "Portfolio Ready", "Industry Best Practices", "In-Demand Automation Skillset", "Mentor-Guided Project Building"],
    },
    "advanced-excel-vba-ai": {
        title: "Advanced Excel + Macro/VBA with AI",
        description: "Go beyond basic Excel with Power Query, Power Pivot, DAX, VBA automation and AI-assisted tools like Copilot to build interactive dashboards and automated reports for real business use.",
curriculum: [
    {
        title: "Excel Fundamentals",
        topics: [
            "Excel Interface & All Tabs",
            "Workbook & Worksheet",
            "Formatting",
            "Tables",
            "Named Ranges",
            "Shortcuts"
        ]
    },
    {
        title: "Formulas & Functions",
        topics: [
            "Basic Formulas",
            "Logical Functions",
            "Lookup Functions",
            "Text Functions",
            "Date & Time",
            "Math & Statistical",
            "Nested & Complex Formulas",
            "Dynamic Arrays"
        ]
    },
    {
        title: "Data Analysis",
        topics: [
            "Data Validation",
            "Conditional Formatting",
            "Data Cleaning",
            "Sort & Filter",
            "Charts & Graphs",
            "Pivot Tables"
        ]
    },
    {
        title: "Business Intelligence",
        topics: [
            "Interactive Dashboards",
            "Power Query",
            "Data Modeling",
            "Relationships",
            "DAX Basics",
            "Measures & Calculated Columns"
        ]
    },
    {
        title: "Automation & AI",
        topics: [
            "Recording Macros",
            "Editing Macros",
            "VBA Essentials",
            "UserForms",
            "Task Automation",
            "Copilot & AI"
        ]
    },
    {
        title: "Projects",
        topics: [
            "Smart Data Analysis",
            "MIS Reports",
            "Dashboard Projects",
            "Business Reports",
            "Automation Projects",
            "Capstone Project"
        ]
    }
],

        features: ["Covers Excel to AI-Powered Automation", "Power Query, Power Pivot & DAX", "Hands-on Dashboard Building", "Free Bonus Google Sheets Course", "Real Dataset Practice", "Certificate"],
        roles: ["MIS Executive", "Data Analyst", "Reporting & Dashboard Specialist", "Business Analyst", "Excel Automation Consultant", "VBA Developer And More"],
        highlights: ["One Course, Excel + VBA + AI", "Job-ready Dashboards & Reports", "Learn Microsoft 365 Copilot Workflows", "Mentorship from Data Experts", "Trusted by Working Professionals & Analysts", "Boosts Efficiency Across Any Excel-Heavy Role"],
    },
    "ai": {
        title: "AI",
        description: "Learn to use today's leading AI tools confidently — from prompt engineering to AI-assisted productivity, content, image, video and business automation — with no coding required.",
        curriculum: [
            { title: "Introduction to AI", topics: ["What is AI, ML & Generative AI", "How Large Language Models Work (Basics)", "Real-World AI Use Cases", "AI Tools Landscape Overview", "Free vs Paid AI Tools", "Setting Up Your AI Toolkit"] },
            { title: "Prompt Engineering", topics: ["Writing Effective Prompts", "Prompt Patterns & Techniques", "Zero-shot vs Few-shot Prompting", "Chaining & Iterative Prompts", "Prompting Across Different Tools", "Common Prompting Mistakes"] },
            { title: "AI for Productivity", topics: ["AI in Excel/Office Tools", "AI for Content & Writing", "AI for Research & Summarization", "AI for Meeting Notes & Emails", "AI-Assisted Presentations", "Building Personal AI Workflows"] },
            { title: "AI for Image, Audio & Video", topics: ["AI Image Generation Tools", "AI Video & Voice Tools", "Text-to-Speech & Voice Basics", "AI Photo/Video Editing", "Practical Creative Workflows", "Brand-Consistent AI Content"] },
            { title: "AI for Business & Automation", topics: ["AI Chatbots & Assistants", "Workflow Automation with AI", "AI in Marketing & Sales", "AI for Customer Support", "No-Code AI Automation Tools", "Connecting AI Tools to Everyday Apps"] },
            { title: "Ethics & Best Practices", topics: ["Responsible AI Use", "Data Privacy Considerations", "Fact-Checking AI Output", "Avoiding AI Bias & Hallucination", "Copyright & AI-Generated Content", "Building a Continuous AI-Learning Habit"] },
            { title: "Capstone Project", topics: ["Personal AI Toolkit Build", "Business Use-Case Project", "AI-Assisted Presentation & Report", "Portfolio-Ready Final Submission"] },
        ],
        features: ["Beginner Friendly, No Coding", "Hands-on with Popular AI Tools", "Covers Text, Image, Audio & Video AI", "Real Workplace Productivity Focus", "Practical Assignments", "Certificate"],
        roles: ["AI Tools Specialist", "Prompt Engineer (Associate)", "Digital Productivity Consultant", "AI-Assisted Content Creator", "Automation Executive", "Freelance AI Consultant"],
        highlights: ["Use AI Tools Confidently at Work", "Save Hours Weekly with AI Workflows", "Stay Current with a Fast-Growing Skillset", "Suitable for Students & Professionals", "No Coding Required to Get Started", "Applicable Across Every Industry"],
    },
    "bi-tools": {
        title: "Looker Studio / Power BI / Tableau",
        description: "Become fluent in the top three business intelligence platforms and learn to design real, interactive dashboards that turn business data into clear, decision-ready insights.",
        curriculum: [
            { title: "BI Fundamentals", topics: ["What is Business Intelligence", "Data Visualization Principles", "Choosing the Right BI Tool", "BI Workflow: Source to Dashboard", "Data Types & Chart Selection", "Setting Up Each Platform"] },
            { title: "Power BI", topics: ["Power Query & Data Modeling", "Relationships & Data Model Design", "DAX Measures & Calculated Columns", "Interactive Report Building", "Slicers, Filters & Drill-Throughs", "Publishing to Power BI Service"] },
            { title: "Tableau", topics: ["Connecting Data Sources", "Calculated Fields", "Dashboard Design & Storytelling", "Filters, Parameters & Actions", "Maps & Advanced Visuals", "Publishing to Tableau Public/Server"] },
            { title: "Looker Studio", topics: ["Connecting Google Data Sources", "Building Shareable Reports", "Blending Data Sources", "Calculated Fields & Custom Metrics", "Scheduling & Sharing Automation"] },
            { title: "Dashboard Design Best Practices", topics: ["Layout & UX for Dashboards", "Choosing the Right Chart Types", "KPI Tracking Design", "Colour, Typography & Visual Hierarchy", "Mobile-Friendly Dashboard Design"] },
            { title: "Real-World Reporting Projects", topics: ["Sales/Marketing Dashboards", "Finance & Operations Dashboards", "Live Client-Style Datasets", "Publishing & Sharing Reports", "Client Presentation of Insights"] },
        ],
        features: ["Covers 3 Major BI Tools", "Real Dataset Dashboard Building", "DAX & Calculated Fields Included", "Business Storytelling with Data", "Portfolio-Ready Projects", "Certificate"],
        roles: ["BI Analyst", "Power BI Developer", "Data Visualization Specialist", "Reporting Analyst", "Dashboard Consultant", "Data Analyst (BI Focus)"],
        highlights: ["Fluent in the Top 3 BI Platforms", "Dashboard Portfolio for Interviews", "Learn from Real Business Datasets", "Project-First Teaching Approach", "In-Demand Skillset Across Every Industry", "Hands-on Training on Real Business Data"],
    },
    "data-analytics-ds-ai": {
        title: "Data Analytics and Data Science with AI",
        description: "A complete pathway from data analytics foundations to Python, SQL, BI tools and machine learning — accelerated with AI-assisted workflows and a resume-ready capstone project.",
        curriculum: [
            { title: "Foundations of Data Analytics", topics: ["Statistics Basics", "Probability Fundamentals", "Data Types & Data Cleaning", "Analytical Thinking", "Excel for Quick Analysis"] },
            { title: "Python for Data Science", topics: ["Python Fundamentals", "NumPy & Pandas", "Data Wrangling", "Working with Real Datasets", "Automating Analysis Scripts"] },
            { title: "Data Visualization", topics: ["Matplotlib & Seaborn", "Power BI/Tableau Basics", "Choosing the Right Chart", "Storytelling with Data", "Dashboard Fundamentals"] },
            { title: "SQL for Analysts", topics: ["Querying Databases", "Filtering & Aggregation", "Joins & Subqueries", "Window Functions", "Real Dataset Analysis"] },
            { title: "Machine Learning Basics", topics: ["Supervised vs Unsupervised Learning", "Regression & Classification", "Clustering Basics", "Feature Engineering", "Model Evaluation & Metrics"] },
            { title: "AI-Assisted Data Science", topics: ["Using AI for EDA", "AI-Assisted Model Building", "Automating Analysis Workflows", "Prompt-Based Data Exploration"] },
            { title: "Capstone Projects", topics: ["End-to-End Analytics Project", "Business Case Study", "Model Building & Validation", "Presenting Insights", "Resume-Ready Portfolio Project"] },
        ],
        features: ["Python, SQL, BI & ML in One Track", "AI-Assisted Analytics Workflows", "Real Dataset Projects Throughout", "Beginner to Job-Ready Structure", "Resume-Ready Capstone Project", "Certificate"],
        roles: ["Data Analyst", "Junior Data Scientist", "Business Intelligence Analyst", "Reporting Analyst", "Analytics Consultant", "AI/ML Enthusiast (Entry-Level)"],
        highlights: ["Complete Data Analytics + Data Science Pathway", "Use AI to Accelerate Analysis", "Capstone Project for Your Portfolio", "Mentorship from Working Analysts", "Beginner to Job-Ready Learning Path", "Strong Foundation for Advanced AI/ML Roles"],
    },
    "google-workspace-ai": {
        title: "Google Workspace with AI",
        description: "Master the full Google Workspace suite — Gmail, Docs, Sheets, Drive and Forms — enhanced with Gemini AI features for faster, smarter everyday productivity at work.",
        curriculum: [
            { title: "Gmail & Calendar Mastery", topics: ["Inbox Organization & Filters", "Calendar Scheduling & Sharing", "Google Meet Essentials", "Labels, Rules & Smart Replies", "Email Etiquette & Templates"] },
            { title: "Google Docs & Slides", topics: ["Collaborative Document Editing", "Templates & Formatting", "Comments & Suggestion Mode", "Slide Design Basics", "AI-Assisted Writing (Gemini)"] },
            { title: "Google Sheets", topics: ["Formulas & Functions", "Data Organization & Validation", "Charts & Basic Pivot Tables", "Conditional Formatting", "AI-Assisted Analysis"] },
            { title: "Google Drive & Sharing", topics: ["File Organization & Permissions", "Shared Drives", "Version History", "Offline Access & Sync"] },
            { title: "Forms & Data Collection", topics: ["Building Forms & Surveys", "Response Analysis", "Integrating with Sheets", "Conditional Logic in Forms"] },
            { title: "AI in Google Workspace", topics: ["Gemini for Workspace", "AI-Assisted Content Creation", "Smart Automation Features", "AI for Meeting Summaries", "Everyday AI Productivity Habits"] },
        ],
        features: ["Full Google Workspace Suite", "AI (Gemini) Integration Throughout", "Practical, Workplace-Ready Skills", "Hands-on Assignments Every Module", "Certificate"],
        roles: ["Executive Assistant", "Office Administrator", "Virtual Assistant", "Operations Coordinator", "Digital Workplace Specialist", "Admin Support Executive"],
        highlights: ["Master Tools Used by Modern Workplaces Daily", "Learn AI-Assisted Productivity Features", "Great for Freshers & Office Professionals", "Boost Collaboration & Efficiency", "Widely Applicable Across Every Office Role", "Learn Directly on Real Google Workspace Tools"],
    },
    "google-apps-script": {
        title: "Google Apps Script",
        description: "Learn to automate the entire Google Workspace suite with Apps Script — from custom Sheets functions to API integrations and fully custom business tools.",
        curriculum: [
            { title: "Apps Script Fundamentals", topics: ["JavaScript Basics for Apps Script", "Script Editor & Project Structure", "Variables, Loops & Functions", "Running & Debugging Scripts", "Reading the Execution Log"] },
            { title: "Automating Google Sheets", topics: ["Custom Functions", "Triggers & Automation", "Working with Ranges & Data", "Sheet-to-Sheet Automation", "Conditional Automation Logic"] },
            { title: "Automating Docs & Forms", topics: ["Auto-Generating Documents", "Form Response Automation", "Email Automation from Sheets", "Scheduled Auto-Reports"] },
            { title: "Working with APIs", topics: ["Connecting to External APIs", "Handling JSON Data", "Authentication Basics (OAuth)", "Building Custom Integrations"] },
            { title: "Building Custom Tools", topics: ["Custom Menus & UI", "HTML Service for Custom Dialogs", "Web App Deployment", "Real Business Automation Projects", "Publishing & Sharing Tools"] },
        ],
        features: ["Automate the Entire Workspace Suite", "Real Scripting Projects", "Learn API Integration Basics", "Build Custom Business Tools", "Certificate"],
        roles: ["Automation Developer", "Workspace Solutions Specialist", "Junior Web Developer", "Business Systems Analyst", "Low-Code/No-Code Developer", "Google Workspace Automation Consultant"],
        highlights: ["Automate Repetitive Workspace Tasks", "Learn Practical JavaScript through Real Projects", "Bridge Between No-Code and Full Coding", "Mentor-Guided Project Building", "High-Value, Low-Competition Skill", "Hands-on Real Scripting Practice"],
    },
    "python": {
        title: "Python Programming",
        description: "Build a strong programming foundation with Python — from core syntax and data structures to OOP, libraries and real capstone projects that prepare you for further specialization.",
        curriculum: [
            { title: "Python Fundamentals", topics: ["Syntax & Variables", "Data Types", "Operators & Control Flow", "Loops & Functions", "Input/Output Basics", "Writing Clean, Readable Code"] },
            { title: "Data Structures", topics: ["Lists, Tuples & Dictionaries", "Sets & Strings", "Comprehensions", "Nested Data Structures", "Sorting & Searching Basics"] },
            { title: "Object-Oriented Programming", topics: ["Classes & Objects", "Inheritance & Polymorphism", "Encapsulation & Abstraction", "Exception Handling", "Custom Exceptions"] },
            { title: "File Handling & Modules", topics: ["Reading/Writing Files", "Working with CSV/JSON", "Modules & Packages", "Virtual Environments", "Package Management (pip)"] },
            { title: "Libraries for Real Work", topics: ["NumPy & Pandas Basics", "Data Visualization Basics", "Web Scraping Basics", "Working with APIs", "Automation Scripting"] },
            { title: "Mini & Capstone Projects", topics: ["Automation Scripts", "Data Analysis Project", "Simple GUI/CLI Tool", "Portfolio-Ready Final Project"] },
        ],
        features: ["Beginner-Friendly, Project-Based", "Core Python to Real Libraries", "Hands-on Coding Every Class", "Capstone Portfolio Project", "LMS Access with Code & Recordings", "Certificate"],
        roles: ["Python Developer", "Junior Software Engineer", "Automation Engineer", "Data Analyst (Python)", "Backend Developer (Trainee)", "Software Developer (Entry-Level)"],
        highlights: ["Build a Strong Programming Foundation", "Learn the Language Powering AI, Data & Web", "Practical Projects, Not Just Syntax", "Ideal Launchpad for Further Specialization", "Beginner-Friendly, Step-by-Step Teaching", "Strong Foundation for AI, Web & Data Careers"],
    },
    "php": {
        title: "PHP Language",
        description: "Learn PHP from core syntax to dynamic, database-driven websites — covering MySQL integration, OOP, authentication and a real deployable project.",
        curriculum: [
            { title: "Web & PHP Basics", topics: ["How the Web Works", "PHP Syntax & Variables", "Control Structures & Functions", "Arrays & String Handling", "Setting Up a Local Server"] },
            { title: "Forms & Data Handling", topics: ["Handling GET/POST Data", "Form Validation", "Sessions & Cookies", "File Uploads"] },
            { title: "MySQL Database Integration", topics: ["Database Design Basics", "CRUD Operations with PHP", "Prepared Statements & Security", "Joins & Relational Queries"] },
            { title: "Object-Oriented PHP", topics: ["Classes & Objects in PHP", "Inheritance & Interfaces", "Reusable Code Structure", "Error & Exception Handling"] },
            { title: "Building Dynamic Websites", topics: ["Authentication Systems", "Role-Based Access", "Building a Mini CMS", "Basic API Endpoints"] },
            { title: "Real Project Development", topics: ["Dynamic Website Project", "Admin Panel Development", "Security Best Practices", "Deployment Basics"] },
        ],
        features: ["PHP Basics to Dynamic Websites", "MySQL Database Integration", "Hands-on CRUD & Auth Projects", "Secure Coding Practices", "Real Deployable Project", "Certificate"],
        roles: ["PHP Developer", "Web Developer", "Backend Developer", "WordPress Developer (Foundation)", "Freelance Web Developer", "CMS Developer (WordPress/Custom)"],
        highlights: ["Build Fully Dynamic, Database-Driven Websites", "In-Demand Backend Skill", "Real-World Secure Coding Practices", "Great Foundation for Freelancing", "Widely Used, In-Demand Backend Language", "Hands-on Database-Driven Website Building"],
    },
    "mern-fullstack": {
        title: "MERN Full Stack Development",
        description: "Become a job-ready full stack developer with MongoDB, Express, React and Node.js — building, integrating and deploying a complete real-world web application.",
        curriculum: [
            { title: "Frontend Foundations", topics: ["HTML5, CSS3 & Responsive Design", "JavaScript (ES6+)", "Git & GitHub Basics", "Flexbox & Grid Layouts", "DOM & Event Handling"] },
            { title: "React.js", topics: ["Components & Props", "State & Hooks", "Routing & Forms", "Context API", "Reusable Component Design"] },
            { title: "Node.js & Express", topics: ["Server-Side JavaScript", "Building REST APIs", "Middleware & Routing", "Error Handling & Validation"] },
            { title: "MongoDB", topics: ["NoSQL Database Concepts", "CRUD Operations", "Mongoose & Schema Design", "Relationships & Aggregation"] },
            { title: "Full Stack Integration", topics: ["Connecting Frontend to Backend", "Authentication (JWT)", "State Management", "Environment Variables & Config"] },
            { title: "Deployment & Real Projects", topics: ["Deploying MERN Apps", "Building a Capstone Application", "Version Control Workflow", "Performance & Security Basics"] },
        ],
        features: ["MongoDB, Express, React & Node End-to-End", "Build & Deploy Real Applications", "Industry-Standard Tools & Workflow", "Project-Based, Job-Focused Curriculum", "Personal Mentorship & Code Reviews", "Certificate"],
        roles: ["Full Stack Developer", "Frontend Developer (React)", "Backend Developer (Node.js)", "MERN Stack Engineer", "Web Application Developer", "JavaScript Full Stack Engineer"],
        highlights: ["Job-Ready Full Stack Developer", "Build & Deploy a Complete Web App", "Most In-Demand JS Stack", "Portfolio Project for Placements", "Covers the Complete Modern Web Stack", "Strong Placement-Focused Curriculum"],
    },
    
    "c-cpp": {
        title: "C,C Plus,C++ Programming",
        description: "Build the programming logic every developer needs — from C fundamentals and pointers to C++ object-oriented programming and core data structures.",
        curriculum: [
            { title: "C Programming Basics", topics: ["Syntax, Variables & Data Types", "Operators & Control Flow", "Functions & Recursion", "Arrays & Strings"] },
            { title: "Pointers & Memory", topics: ["Pointers & Arrays", "Dynamic Memory Allocation", "Structures & Unions", "File Handling in C"] },
            { title: "C++ Fundamentals", topics: ["C++ Syntax over C", "Input/Output Streams", "Functions & Overloading", "References & Default Arguments"] },
            { title: "OOP in C++", topics: ["Classes & Objects", "Inheritance & Polymorphism", "Constructors/Destructors", "Operator Overloading"] },
            { title: "Data Structures Basics", topics: ["Arrays, Linked Lists & Stacks", "Queues & Trees (Intro)", "Basic Sorting & Searching", "Problem-Solving Practice"] },
            { title: "Practical Projects", topics: ["Console-Based Applications", "Mini Data Structure Projects", "Logic-Building Exercises", "Interview-Style Coding Practice"] },
        ],
        features: ["Strong Programming Logic Foundation", "Covers Procedural (C) and OOP (C++)", "Data Structures Fundamentals", "Extensive Problem-Solving Practice", "Certificate"],
        roles: ["Junior Software Developer", "C/C++ Programmer", "Embedded Systems Trainee", "Competitive Programmer", "Software Engineering Trainee", "Systems Programming Trainee"],
        highlights: ["Build the Logic Every Developer Needs", "Strong Base for Data Structures & Algorithms", "Prepares You for Technical Interviews", "Foundation for Further Languages", "Time-Tested, Universally Respected Skill", "Great Foundation for Competitive Coding"],
    },
    "sql": {
        title: "SQL Database Management",
        description: "Learn to design, query and manage relational databases — from core SQL queries and joins to database design, optimization and real business reporting.",
        curriculum: [
            { title: "Database Fundamentals", topics: ["RDBMS Concepts", "Tables, Keys & Relationships", "Installing & Using SQL Tools", "Data Types & Schema Basics"] },
            { title: "Core SQL Queries", topics: ["SELECT, WHERE & ORDER BY", "Filtering & Aggregation", "GROUP BY & HAVING", "String & Date Functions"] },
            { title: "Joins & Subqueries", topics: ["Inner/Outer Joins", "Self Joins", "Subqueries & Nested Queries", "Set Operations", "Window Functions (Intro)"] },
            { title: "Database Design", topics: ["Normalization", "ER Diagrams", "Constraints & Indexing", "Primary/Foreign Key Design"] },
            { title: "Data Manipulation & Administration", topics: ["INSERT/UPDATE/DELETE", "Views & Stored Procedures Basics", "Triggers (Intro)", "Backup & User Permissions"] },
            { title: "Real-World Projects", topics: ["Business Database Design", "Reporting Queries", "Query Optimization Practice", "Real Dataset Case Study"] },
        ],
        features: ["Query Writing to Database Design", "Hands-on Practice on Real Datasets", "Joins, Subqueries & Optimization", "Useful Across Every Tech Role", "Certificate"],
        roles: ["Database Administrator (Junior)", "SQL Developer", "Data Analyst", "Backend Developer", "Reporting Analyst", "Business Intelligence Executive (Junior)"],
        highlights: ["Most Universally Required Tech Skill", "Design and Query Real Databases", "Strengthens Every Analytics & Dev Path", "Practice-Heavy, Query-Writing Focused", "Applicable Across Nearly Every Tech Role", "Real Business Database Practice Throughout"],
    },
    "js-html-css": {
        title: "JavaScript, HTML5, CSS3",
        description: "Learn the three core building blocks of the web — from semantic HTML and responsive CSS to modern JavaScript — and build a real portfolio website by course end.",
        curriculum: [
            { title: "HTML5 Fundamentals", topics: ["Semantic HTML Structure", "Forms & Media Elements", "Tables & Lists", "Accessibility Basics"] },
            { title: "CSS3 Styling", topics: ["Selectors & Box Model", "Flexbox & Grid Layouts", "Responsive Design & Media Queries", "Animations & Transitions"] },
            { title: "JavaScript Basics", topics: ["Variables, Data Types & Operators", "Control Flow & Functions", "Arrays & Objects", "DOM Manipulation"] },
            { title: "Interactive Web Pages", topics: ["Events & Event Handling", "Form Validation", "Dynamic Content Updates", "Local Storage Basics"] },
            { title: "Modern JavaScript (ES6+)", topics: ["Arrow Functions & let/const", "Array/Object Methods", "Fetch API & JSON", "Async/Await Basics"] },
            { title: "Mini Projects", topics: ["Responsive Landing Page", "Interactive JS App", "Portfolio Website Build", "Deploying Your Site"] },
        ],
        features: ["Three Core Building Blocks of the Web", "Responsive Design with Flexbox & Grid", "Hands-on DOM & Event Handling", "Modern ES6+ JavaScript", "Real Portfolio Website", "Certificate"],
        roles: ["Frontend Developer (Junior)", "Web Designer", "UI Developer", "WordPress/Web Editor", "Freelance Web Developer", "JavaScript Developer (Junior)"],
        highlights: ["Perfect Starting Point for Web Development", "Build Fully Responsive, Interactive Websites", "Foundation for React, Vue & Other Frameworks", "Portfolio Website by Course End", "Strong Fundamentals-First Teaching Approach", "Great Entry Point into Web Development Careers"],
    },
    "website-development": {
        title: "Website Development",
        description: "Learn to build and launch complete websites through both WordPress and custom coding routes — with responsive design, SEO basics and a real live project.",
        curriculum: [
            { title: "Web Fundamentals", topics: ["How Websites Work", "HTML5 & CSS3 Essentials", "Domain & Hosting Basics", "Planning a Website Structure"] },
            { title: "Responsive Design", topics: ["Flexbox & Grid Layouts", "Mobile-First Design", "Cross-Browser Compatibility", "UI Design Basics"] },
            { title: "CMS-Based Development", topics: ["WordPress Basics", "Themes & Plugins", "Page Builders", "WooCommerce Basics"] },
            { title: "Custom Website Development", topics: ["JavaScript Interactivity", "Contact Forms & Integrations", "Basic Backend Connection", "Third-Party API Integration"] },
            { title: "SEO & Performance Basics", topics: ["On-Page SEO", "Page Speed Optimization", "Google Search Console Basics", "Basic Analytics Setup"] },
            { title: "Launch & Real Projects", topics: ["Business Website Project", "E-commerce Site Basics", "Going Live & Maintenance", "Client Handover Process"] },
        ],
        features: ["CMS (WordPress) & Custom Coding Routes", "Responsive, Mobile-First Websites", "SEO & Performance Basics Included", "Build & Launch a Real Website", "Certificate"],
        roles: ["Website Developer", "WordPress Developer", "Freelance Web Designer", "Digital Agency Executive", "Junior Web Developer", "E-commerce Website Executive"],
        highlights: ["Build & Launch Complete Websites", "Both No-Code and Coding Paths Covered", "Great for Freelancers & Small Businesses", "Real Website Project by Course End", "Complete No-Code + Coding Skillset", "Real Business Website Delivered"],
    },
    "erp-development": {
        title: "ERP Development",
        description: "Learn to design and build real ERP systems — covering database design, backend APIs, dashboards and core business modules like inventory, billing and HR.",
        curriculum: [
            { title: "ERP Concepts", topics: ["What is ERP", "Business Process Mapping", "Modules Overview (Sales, Inventory, HR, Finance)", "Requirement Gathering Basics"] },
            { title: "Database Design for ERP", topics: ["Relational Schema Design", "Master & Transaction Tables", "Data Integrity & Constraints", "Normalization for ERP Data"] },
            { title: "Backend Development", topics: ["Server-Side Logic (PHP/Node)", "API Design for ERP Modules", "Role-Based Access Control", "Workflow & Approval Logic"] },
            { title: "Frontend & Dashboards", topics: ["Admin Panel Development", "Reports & Dashboards", "Form-Driven Workflows", "Notifications & Alerts"] },
            { title: "Core ERP Modules", topics: ["Inventory & Billing Module", "HR & Payroll Basics", "Sales & Purchase Workflows", "Accounts/Finance Module Basics"] },
            { title: "Deployment & Customization", topics: ["Testing & Debugging", "Client Customization Approach", "Deployment & Maintenance", "Handling Feature Requests"] },
        ],
        features: ["Build Real ERP Systems from Scratch", "Database, Backend & Frontend Together", "Real Business-Module Development", "Role-Based Access & Security Practices", "Certificate"],
        roles: ["ERP Developer", "Software Developer (Business Systems)", "Systems Analyst", "ERP Implementation Executive", "Full Stack Developer (Business Apps)", "Business Automation Developer"],
        highlights: ["Build a Complete, Working ERP System", "Rare, High-Value Specialization", "Real Business Process Automation", "Great for Entrepreneurs Building Own Tools", "Covers Database, Backend & Frontend Together", "Highly Valuable, Niche Specialization"],
    },
    "rhino-matrix-jewellery": {
        title: "Rhino & Matrix Jewellery Designing",
        description: "Master the industry-standard Rhino and Matrix jewellery CAD workflow — from 3D modeling of rings, pendants and earrings to rendering and production-ready files.",
        curriculum: [
            { title: "Jewellery Design Fundamentals", topics: ["Design Principles & Terminology", "Sketching Basics", "Industry Workflow Overview", "Gemstone & Metal Basics"] },
            { title: "Rhino 3D Basics", topics: ["Interface & Navigation", "2D/3D Modeling Tools", "Curves & Surfaces", "Precision Modeling Techniques"] },
            { title: "Jewellery Modeling in Rhino", topics: ["Ring, Pendant & Earring Modeling", "Bangle & Chain Modeling", "Stone Setting Techniques", "Component Assembly"] },
            { title: "Matrix for Jewellery", topics: ["Matrix Plugin Tools", "Parametric Jewellery Design", "Pattern & Shank Generation", "Auto Prong & Setting Tools"] },
            { title: "Rendering & Presentation", topics: ["Material & Texture Setup", "Lighting for Realistic Renders", "Rendering for Client Presentation", "Technical Drawings for Production"] },
            { title: "Real Design Projects", topics: ["Custom Jewellery Piece Design", "Client Brief-Based Project", "Production-Ready File Prep", "Portfolio Compilation"] },
        ],
        features: ["Industry-Standard Rhino + Matrix Workflow", "Hands-on 3D Jewellery Modeling", "Rendering & Production-Ready Files", "Real Client-Style Design Briefs", "Portfolio of Designed Pieces", "Certificate"],
        roles: ["Jewellery CAD Designer", "3D Jewellery Modeler", "Rhino/Matrix Designer", "Jewellery Design Consultant", "CAD-CAM Production Assistant", "Freelance Jewellery CAD Artist"],
        highlights: ["Master Industry-Standard Jewellery CAD Tools", "Build a Professional Design Portfolio", "High Demand in Jewellery Manufacturing Hubs", "Concept to Production-Ready Files", "In High Demand at Jewellery Manufacturing Hubs", "Strong, Visual Portfolio by Course End"],
    },
    "cad-designing": {
        title: "CAD Designing",
        description: "Build strong technical drafting skills with industry-standard CAD software — covering 2D drafting, 3D modeling, assemblies and real design projects.",
        curriculum: [
            { title: "CAD Fundamentals", topics: ["2D Drafting Basics", "Interface & Tools Overview", "Precision Drawing Techniques", "Coordinate Systems & Snapping"] },
            { title: "2D Drafting & Documentation", topics: ["Layers & Annotations", "Dimensioning Standards", "Technical Drawing Conventions", "Blocks & Templates"] },
            { title: "3D Modeling Basics", topics: ["Solid Modeling Tools", "Extrude, Revolve & Sweep", "Assemblies & Constraints", "Editing & Modifying Solids"] },
            { title: "Design Projects", topics: ["Mechanical Part Design", "Architectural/Product Drawings", "Rendering Basics", "Bill of Materials Basics"] },
            { title: "Industry Workflow", topics: ["File Formats & Sharing", "Design Revisions & Version Control", "Client Presentation of Designs", "Print & Plot Setup"] },
        ],
        features: ["2D Drafting & 3D Modeling", "Industry-Standard CAD Workflow", "Real Design & Drafting Projects", "Precision & Documentation Focus", "Certificate"],
        roles: ["CAD Designer/Drafter", "Junior Design Engineer", "Architecture Drafting Assistant", "Product Design Trainee", "CAD Technician", "Manufacturing Design Support Executive"],
        highlights: ["Build Strong Technical Drafting Skills", "Industry-Aligned CAD Training", "Useful Across Mechanical, Civil & Product Design", "Portfolio of Design Drawings", "Applicable Across Mechanical, Civil & Product Design", "Hands-on Precision Drafting Practice"],
    },
    "design-tools-suite": {
        title: "Adobe Photoshop,Figma, Canva & CorelDRAW Designing",
        description: "Master four industry-standard design tools in one course — covering print, digital, UI/UX and social media design — and build a strong, varied design portfolio.",
        curriculum: [
            { title: "Design Fundamentals", topics: ["Color Theory & Typography", "Composition Principles", "Choosing the Right Tool for the Job", "File Formats & Export Basics"] },
            { title: "Adobe Photoshop", topics: ["Layers & Masking", "Photo Editing & Retouching", "Compositing & Effects", "Working with Selections & Filters"] },
            { title: "CorelDRAW", topics: ["Vector Illustration Basics", "Logo & Print Design", "Working with Typography", "Print-Ready Export Settings"] },
            { title: "Figma", topics: ["UI/UX Design Basics", "Components & Auto-Layout", "Prototyping & Sharing", "Design Systems Basics"] },
            { title: "Canva", topics: ["Quick Social Media Designs", "Templates & Branding Kits", "Presentation & Marketing Design", "Animated Post Basics"] },
            { title: "Real Design Projects", topics: ["Brand Identity Project", "Social Media Design Set", "UI Mockup Project", "Portfolio Compilation"] },
        ],
        features: ["4 Industry-Standard Design Tools", "Print, Digital & UI/UX Design Covered", "Real Branding & Social Media Projects", "Beginner-Friendly", "Portfolio-Ready Project Set", "Certificate"],
        roles: ["Graphic Designer", "Social Media Designer", "UI/UX Designer (Junior)", "Freelance Designer", "Brand & Marketing Designer", "Print & Digital Design Executive"],
        highlights: ["One Course, Four Industry-Standard Tools", "Build a Strong, Varied Design Portfolio", "Covers Both Print and Digital Design", "Great for Freelancers & Content Creators", "Covers Both Print and Digital Design Together", "Ideal for Freelancers & Content Creators"],
    },
    "digital-marketing-seo": {
        title: "Digital Marketing & SEO",
        description: "Learn organic (SEO) and paid digital marketing together — covering social media, Google/Meta Ads, content marketing and analytics through a real campaign project.",
        curriculum: [
            { title: "Digital Marketing Foundations", topics: ["Marketing Funnel Basics", "Digital Marketing Channels Overview", "Setting Goals & KPIs", "Understanding Your Target Audience"] },
            { title: "SEO Fundamentals", topics: ["On-Page & Off-Page SEO", "Keyword Research", "Technical SEO Basics", "Local SEO & Google Business Profile"] },
            { title: "Social Media Marketing", topics: ["Platform Strategy (Instagram, FB, LinkedIn)", "Content Calendars", "Organic Growth Tactics", "Influencer & Collaboration Basics"] },
            { title: "Paid Advertising", topics: ["Google Ads Basics", "Meta Ads Basics", "Audience Targeting & Retargeting", "Campaign Optimization"] },
            { title: "Content & Email Marketing", topics: ["Content Strategy", "Email Campaigns & Automation Basics", "Analytics-Driven Content Planning", "Copywriting Basics"] },
            { title: "Analytics & Real Campaigns", topics: ["Google Analytics Basics", "Reporting & Performance Tracking", "A/B Testing Basics", "Live Campaign Project"] },
        ],
        features: ["SEO, Social Media, Paid Ads & Analytics", "Hands-on Google & Meta Ads Practice", "Real Campaign Planning & Execution", "Analytics-Driven Decision Making", "Portfolio-Ready Campaign Project", "Certificate"],
        roles: ["Digital Marketing Executive", "SEO Executive", "Social Media Manager", "Performance Marketing Associate", "Content Marketing Specialist", "E-commerce Marketing Executive"],
        highlights: ["Complete Digital Marketing Skillset", "Organic (SEO) & Paid Strategies Together", "Real Ad Campaign Experience", "High-Demand, Fast-Growing Career Field", "Combines Organic and Paid Strategy Together", "Real Ad-Spend Campaign Experience"],
    },
    "tally-gst": {
        title: "Tally Prime with GST",
        description: "Learn Tally Prime and GST compliance end-to-end — from vouchers and inventory to GST returns, payroll and TDS, with real business data-entry practice.",
        curriculum: [
            { title: "Accounting Fundamentals", topics: ["Basic Accounting Principles", "Ledgers & Vouchers", "Chart of Accounts Setup", "Golden Rules of Accounting"] },
            { title: "Tally Prime Basics", topics: ["Company Creation & Setup", "Voucher Entry", "Inventory Management Basics", "Godown & Stock Groups"] },
            { title: "GST in Tally", topics: ["GST Concepts & Registration", "GST Voucher Entry", "GST Returns (GSTR-1, GSTR-3B)", "E-Way Bill & E-Invoicing Basics"] },
            { title: "Banking & Reconciliation", topics: ["Bank Reconciliation", "Payment & Receipt Entries", "Cheque Printing", "Multi-Currency Basics"] },
            { title: "Payroll & TDS", topics: ["Payroll Processing in Tally", "TDS Basics & Entries", "Statutory Compliance Overview", "PF/ESI Entries (Basics)"] },
            { title: "Reports & Real Practice", topics: ["MIS & Financial Reports", "Balance Sheet & P&L in Tally", "Real Business Data Entry Practice", "Year-End Closing Basics"] },
        ],
        features: ["Tally Prime + GST Compliance Training", "Real Business Accounting Practice", "Covers Payroll & TDS Basics", "Job-Ready Accounting Software Skills", "Certificate"],
        roles: ["Accounts Executive", "Tally Operator", "GST Executive", "Billing & Inventory Executive", "Junior Accountant", "Payroll & Compliance Executive"],
        highlights: ["Most In-Demand Accounting Software Skill", "GST Compliance End-to-End", "Real Business Scenario Training", "Great for Commerce Students & Job Seekers", "Covers Payroll, TDS & GST Together", "Practical, Real Business Data-Entry Focused"],
    },
    "adfa": {
        title: "Advance Diploma In Finance and Accounting(ADFA)",
        description: "A complete finance and accounting career pathway — covering Tally, GST, taxation, financial reporting, payroll and Excel for finance in one structured diploma.",
        curriculum: [
            { title: "Accounting Fundamentals", topics: ["Principles of Accounting", "Journal, Ledger & Trial Balance", "Financial Statements Basics", "Double-Entry Bookkeeping"] },
            { title: "Tally Prime & GST", topics: ["Company & Voucher Setup", "GST Compliance & Returns", "Inventory & Billing", "E-Way Bill & E-Invoicing Basics"] },
            { title: "Taxation Basics", topics: ["Income Tax Fundamentals", "TDS Concepts", "GST Return Filing Practice", "Tax Computation Basics"] },
            { title: "Financial Reporting", topics: ["Balance Sheet & P&L Preparation", "MIS Reporting", "Bank Reconciliation", "Cash Flow Statement Basics"] },
            { title: "Payroll & Compliance", topics: ["Payroll Processing", "Statutory Compliance (PF/ESI Basics)", "Audit Fundamentals", "Compliance Calendar & Filing"] },
            { title: "Excel for Finance", topics: ["Financial Formulas & Functions", "Budgeting & Analysis", "Real Accounting Case Studies", "Finance Dashboard Basics"] },
        ],
        features: ["Comprehensive Finance + Accounting Diploma", "Tally, GST, Taxation & Excel Together", "Real Accounting Case Study Practice", "Career-Focused, Job-Ready Curriculum", "Certificate"],
        roles: ["Accountant", "Finance Executive", "Tax & GST Executive", "Accounts Payable/Receivable Executive", "Audit Assistant", "Finance Process Executive"],
        highlights: ["Complete Finance & Accounting Career Pathway", "Software, Taxation & Reporting Together", "Strong Foundation for CA/CS/CMA Studies", "Practical, Employer-Ready Skillset", "One Diploma, Multiple Finance Career Paths", "Strong Base for CA/CS/CMA Aspirants"],
    },
    "typing": {
        title: "Hindi & English Typing",
        description: "Build speed and accuracy in both Hindi and English typing with structured, exam-pattern practice designed for government exams and office roles.",
        curriculum: [
            { title: "Keyboard Fundamentals", topics: ["Touch Typing Technique", "Keyboard Layout Mastery", "Posture & Speed-Building Basics", "Finger Placement Drills"] },
            { title: "English Typing Practice", topics: ["Speed-Building Exercises", "Accuracy Drills", "Common Document Typing Practice", "Paragraph Typing Practice"] },
            { title: "Hindi Typing (Krutidev/Mangal/Unicode)", topics: ["Hindi Keyboard Layout", "Typing Tools & Fonts", "Speed & Accuracy Practice", "Switching Between Fonts/Layouts"] },
            { title: "Formatting & Document Skills", topics: ["MS Word Formatting Basics", "Typing Government/Office Documents", "Proofreading Skills", "Table & Form Typing"] },
            { title: "Speed & Accuracy Tests", topics: ["Timed Typing Tests", "Error Reduction Techniques", "Exam-Pattern Practice (SSC/Court Typing Tests)", "Final Speed Certification Test"] },
        ],
        features: ["Both English & Hindi Typing", "Focus on Speed AND Accuracy", "Exam-Pattern Typing Test Practice", "Great for Government Exam Preparation", "Certificate with Speed/Accuracy Record"],
        roles: ["Data Entry Operator", "Typist (Govt./Court/Office)", "Computer Operator", "Back Office Executive", "Admin Assistant", "Court/Government Exam Aspirant"],
        highlights: ["Essential Skill for Govt. Exams & Office Jobs", "Structured Speed-Building Method", "Covers Both Hindi & English Typing", "Practice Tests in Exam Format", "Exam-Format Practice Included Throughout", "Covers Both Speed and Accuracy Training"],
    },
    "logo-creative-design": {
        title: "Logo / Post & Creative Designing",
        description: "Learn logo design and social media creative design through real client-brief style projects, and build a ready-to-show freelance design portfolio.",
        curriculum: [
            { title: "Design Fundamentals", topics: ["Color Theory & Typography", "Composition & Balance", "Branding Basics", "Choosing the Right Style"] },
            { title: "Logo Design", topics: ["Logo Design Process", "Vector Logo Creation", "Brand Identity Basics", "Logo Variations & Usage"] },
            { title: "Social Media Post Design", topics: ["Platform-Specific Sizing", "Template-Based Design", "Engaging Visual Content Creation", "Reel Cover & Story Design"] },
            { title: "Creative Tools Practice", topics: ["Canva & CorelDRAW/Photoshop Basics", "Design Software Workflow", "Export & Delivery Formats", "Working with Client Assets"] },
            { title: "Client Projects", topics: ["Logo Design Brief Project", "Social Media Content Pack", "Portfolio Building", "Presenting Work to Clients"] },
        ],
        features: ["Logo Design & Social Media Creatives", "Real Client-Brief Style Projects", "Beginner-Friendly Design Tool Training", "Ready-to-Show Design Portfolio", "Certificate"],
        roles: ["Graphic Designer", "Social Media Content Designer", "Freelance Logo Designer", "Junior Brand Designer", "Creative Executive", "Freelance Social Media Designer"],
        highlights: ["Skills in Constant Business Demand", "Great Starting Point for Freelance Design", "Build a Strong, Visual Portfolio", "Practical Training on Real Design Briefs", "Real, Client-Brief Style Design Practice", "Strong Starting Point for Freelance Careers"],
    },
    "basic-computer-logic": {
        title: "Basic Computer & Logic Building",
        description: "The ideal starting point for computer beginners — covering OS, internet and MS Office fundamentals alongside real logical thinking and problem-solving skills.",
        curriculum: [
            { title: "Computer Fundamentals", topics: ["Hardware & Software Basics", "Operating System Essentials", "File Management", "Using Peripherals & Storage Devices"] },
            { title: "Internet & Digital Basics", topics: ["Browsing & Email Basics", "Online Safety Essentials", "Basic Troubleshooting", "Using Search Engines Effectively"] },
            { title: "MS Office Basics", topics: ["Word & Excel Essentials", "PowerPoint Basics", "Practical Document Creation", "Printing & File Sharing"] },
            { title: "Logic Building", topics: ["Flowcharts & Algorithms", "Problem-Solving Approach", "Basic Programming Logic (Pseudocode)", "Everyday Decision-Making Logic"] },
            { title: "Practical Application", topics: ["Everyday Computer Tasks", "Simple Logic-Building Exercises", "Foundation for Further Courses", "Final Practice Assessment"] },
        ],
        features: ["Perfect Start for Computer Beginners", "Builds Real Logical Thinking Skills", "OS, Internet & MS Office Basics", "Hands-on, Practice-First Teaching", "Certificate"],
        roles: ["Computer Operator (Trainee)", "Data Entry Operator", "Office Assistant", "Junior IT Support", "Entry-Level Admin Executive", "Digital Literacy Trainer (Foundation)"],
        highlights: ["Ideal First Step for Absolute Beginners", "Builds Confidence with Computers Quickly", "Strong Logical Foundation for Future Courses", "Practical, Everyday-Use Focused Training", "Builds Real Confidence with Computers Fast", "Strong Logical Base for Future Tech Courses"],
    },
    "internet-surfing": {
        title: "Internet Surfing",
        description: "Learn to use the internet safely and confidently for everyday tasks — from searching and email to online safety, government portals and digital payments.",
        curriculum: [
            { title: "Internet Basics", topics: ["How the Internet Works", "Browsers & Search Engines", "Setting Up Accounts Safely", "Navigating Websites Confidently"] },
            { title: "Effective Searching", topics: ["Search Techniques & Filters", "Evaluating Reliable Sources", "Downloading & Saving Files Safely", "Using Maps & Navigation Apps"] },
            { title: "Email & Communication", topics: ["Email Setup & Etiquette", "Video Calling Tools", "Online Forms & Applications", "Sharing Files Online"] },
            { title: "Online Safety", topics: ["Identifying Scams & Phishing", "Password & Privacy Basics", "Safe Online Shopping/Banking", "Recognizing Fake Websites"] },
            { title: "Practical Everyday Use", topics: ["Government Portal Navigation", "Online Bill Payments & Bookings", "UPI & Digital Payments Basics", "Practical Assignments"] },
        ],
        features: ["Beginner-Friendly, Practical Internet Training", "Strong Focus on Online Safety", "Covers Everyday Digital Tasks", "Hands-on Practice on Real Websites", "Certificate"],
        roles: ["Office Assistant", "Digital Literacy Trainer (Foundation)", "Cyber Café Operator", "Entry-Level Admin Support", "E-Governance Facilitator", "Digital Payments/Banking Support Executive"],
        highlights: ["Essential Digital Literacy for Daily Life", "Use the Internet Safely & Confidently", "Practical Training on Real, Everyday Tasks", "Great for All Age Groups", "Covers Government Portals & Digital Payments", "Confidence to Use the Internet Safely Every Day"],
    },
    "ms-office": {
        title: "MS-Office",
        description: "Learn Word, Excel, PowerPoint and Outlook through practical, office-task focused training — building real documents and presentations from day one.",
        curriculum: [
            { title: "MS Word", topics: ["Document Formatting", "Tables & Mail Merge", "Templates & Styles", "Headers, Footers & Page Setup"] },
            { title: "MS Excel", topics: ["Formulas & Functions", "Data Sorting & Filtering", "Charts & Basic Pivot Tables", "Conditional Formatting"] },
            { title: "MS PowerPoint", topics: ["Slide Design & Layouts", "Animations & Transitions", "Presentation Delivery Tips", "Working with Images & Charts"] },
            { title: "MS Outlook", topics: ["Email Management", "Calendar & Scheduling", "Contacts & Tasks", "Attachments & Signatures"] },
            { title: "Integration & Practice", topics: ["Combining Office Tools", "Real Office Document Projects", "Printing & File Sharing", "Practical Assignments"] },
        ],
        features: ["Word, Excel, PowerPoint & Outlook", "Practical, Office-Task Focused Training", "Real Document & Presentation Projects", "Beginner-Friendly, Step-by-Step Teaching", "Certificate"],
        roles: ["Office Assistant", "Data Entry Operator", "Administrative Executive", "Computer Operator", "Back Office Executive", "Front Office/Reception Executive"],
        highlights: ["Covers the Most-Used Office Software Suite", "Practical Skills Needed in Almost Every Job", "Great Foundation for Further Computer Courses", "Hands-on Document & Presentation Projects", "Most Practical Skillset for Any Office Job", "Real Document & Presentation Practice Throughout"],
    },
    "dca": {
        title: "DCA",
        description: "A foundational computer diploma covering computer basics, MS Office, internet, typing and basic accounting awareness — a strong starting point for office roles.",
        curriculum: [
            { title: "Computer Fundamentals", topics: ["Hardware, Software & OS Basics", "File Management", "Basic Troubleshooting", "Using Peripherals & Storage"] },
            { title: "MS Office Suite", topics: ["Word, Excel & PowerPoint", "Practical Document Creation", "Office Task Practice", "Basic Formulas & Formatting"] },
            { title: "Internet & Email", topics: ["Browsing & Searching", "Email & Communication Tools", "Online Safety Basics", "Downloading & File Sharing"] },
            { title: "Basic Accounting Awareness", topics: ["Accounting Fundamentals", "Tally Basics Introduction", "Practical Entries", "Invoicing Basics"] },
            { title: "Typing Skills", topics: ["English Typing Practice", "Speed & Accuracy Building", "Document Typing Practice", "Timed Practice Tests"] },
            { title: "Practical Projects", topics: ["Real Office Task Simulation", "Final Assessment Project", "Certificate Preparation", "Resume Basics"] },
        ],
        features: ["All-in-One Foundational Computer Diploma", "Office, Internet, Typing & Accounting Basics", "Practical, Job-Readiness Focused", "Beginner-Friendly Structured Curriculum", "Certificate"],
        roles: ["Computer Operator", "Data Entry Operator", "Office Assistant", "Admin Executive", "Back Office Executive", "Junior Accounts cum Computer Assistant"],
        highlights: ["Strong, Well-Rounded Computer Foundation", "Opens Doors to Office & Admin Roles", "Great Stepping Stone to ADCA", "Practical, Hands-on Teaching Throughout", "Solid, Well-Rounded Computer Foundation", "Great Stepping Stone Toward ADCA"],
    },
    "adca": {
        title: "ADCA",
        description: "A comprehensive computer applications diploma covering advanced MS Office, Tally with GST, typing/DTP basics and an introduction to programming.",
        curriculum: [
            { title: "Computer & OS Fundamentals", topics: ["Hardware/Software Basics", "Windows OS Essentials", "File & Folder Management", "Basic Troubleshooting"] },
            { title: "MS Office Advanced", topics: ["Advanced Word & Excel", "PowerPoint Presentations", "Outlook Essentials", "Mail Merge & Templates"] },
            { title: "Internet & Digital Skills", topics: ["Internet & Email Mastery", "Online Safety", "Basic Digital Tools", "Government Portal Navigation"] },
            { title: "Tally with GST", topics: ["Accounting Fundamentals", "Tally Prime & GST Basics", "Billing & Inventory", "GST Return Filing Practice"] },
            { title: "Typing & DTP Basics", topics: ["English/Hindi Typing", "Basic DTP Concepts", "Document Design Basics", "Speed & Accuracy Practice"] },
            { title: "Introduction to Programming", topics: ["Basic Programming Logic", "HTML Basics", "Database (SQL) Introduction", "Simple Web Page Building"] },
            { title: "Final Projects", topics: ["Combined Skills Project", "Practical Assessment", "Certificate & Portfolio", "Resume Building"] },
        ],
        features: ["Comprehensive Computer Applications Diploma", "Office, Accounting, Typing & Basic Programming", "Practical, Project-Based Structure", "Strong Foundation for Office & IT-Support Roles", "Certificate"],
        roles: ["Computer Operator", "Accounts cum Computer Executive", "Office Administrator", "DTP Operator", "Junior IT Support Executive", "MIS Executive (Trainee)"],
        highlights: ["Well-Rounded, Multi-Skill Computer Diploma", "Office, Accounting & Basic Tech Together", "Great Value for Career-Starters", "Practical, Real-Task Based Learning", "Multi-Skill, Job-Ready Diploma", "Strong Foundation for Office & IT-Support Careers"],
    },
    "adca-plus": {
        title: "ADCA PLUS",
        description: "Everything in ADCA plus advanced Excel automation, web and design basics, AI tools and career-readiness training — our most comprehensive computer diploma.",
        curriculum: [
            { title: "Everything in ADCA", topics: ["MS Office, Tally with GST", "Typing & Internet Skills", "Basic Programming Introduction", "Digital Document Handling"] },
            { title: "Advanced Excel & Automation", topics: ["Advanced Formulas & Power Query", "Macro & VBA Basics", "Dashboard Building", "Pivot Tables & Data Analysis"] },
            { title: "Web & Design Basics", topics: ["HTML, CSS & Basic JavaScript", "Basic Graphic Design (Canva/Photoshop)", "Simple Website Building", "Responsive Design Basics"] },
            { title: "Digital Skills Add-on", topics: ["Digital Marketing Basics", "AI Tools for Productivity", "Social Media Basics for Business", "Basic SEO Awareness"] },
            { title: "Career Readiness", topics: ["Resume Building", "Interview Preparation", "Practical Portfolio Project", "Freelancing Basics"] },
        ],
        features: ["ADCA Curriculum Plus Advanced Modules", "Excel Automation, Web & Design Basics", "AI Tools & Digital Marketing Exposure", "Stronger Job-Readiness & Portfolio Focus", "Certificate"],
        roles: ["Computer Operator (Advanced)", "Executive Assistant", "Junior Web/Design Assistant", "MIS Executive (Trainee)", "Digital Skills Executive", "Freelance Digital Skills Consultant"],
        highlights: ["Most Comprehensive Computer Diploma We Offer", "Office, Accounting, Web & Design Skills", "Includes Career-Readiness Training", "Best Long-Term Value Program", "Includes AI, Web & Design Exposure", "Career-Readiness Training Built In"],
    },
    "o-level": {
        title: "O-LEVEL",
        description: "A NIELIT-aligned, government-recognized IT certification covering IT tools, web designing, programming, databases and structured exam preparation.",
        curriculum: [
            { title: "IT Tools & Business Systems", topics: ["Computer Fundamentals", "MS Office Suite", "Internet & Digital Communication", "Digital Financial Tools"] },
            { title: "Web Designing", topics: ["HTML, CSS & JavaScript", "Responsive Web Design", "Basic Website Hosting", "Web Design Principles"] },
            { title: "Programming & Problem Solving", topics: ["Programming Logic (Python/C)", "Data Types & Control Structures", "Basic Algorithms", "Functions & Modular Programming"] },
            { title: "Database Management", topics: ["DBMS Fundamentals", "SQL Basics", "Database Design Principles", "Normalization Basics"] },
            { title: "IT Applications", topics: ["Introduction to Multimedia", "Cyber Security Awareness", "Emerging Technology Overview", "IT Applications in Governance"] },
            { title: "Practical & Project Work", topics: ["Hands-on Lab Practice", "Project Submission", "O-Level Exam Preparation", "Mock Test Practice"] },
        ],
        features: ["NIELIT-Aligned O-Level Curriculum", "IT Tools, Programming, Web & Databases", "Structured Exam Preparation Included", "Government-Recognized Certification", "Certificate"],
        roles: ["Computer Operator", "Junior Programmer", "Web Designer (Trainee)", "IT Support Executive", "Government/PSU Computer Roles (Eligibility)", "Database/Programming Trainee"],
        highlights: ["Government-Recognized IT Certification (NIELIT)", "Eligibility for Various Govt. IT Positions", "Well-Rounded IT & Programming Foundation", "Structured, Exam-Focused Preparation", "Recognized Across Government & Private Sector", "Well-Rounded IT Foundation with Exam Prep"],
    },
    "indesign": {
        title: "INDESIGN",
        description: "Master the industry-standard Adobe InDesign for print and digital publishing — from typography and layout to brochures, magazines and interactive PDFs.",
        curriculum: [
            { title: "InDesign Fundamentals", topics: ["Interface & Workspace", "Document Setup & Grids", "Working with Frames", "Master Pages Basics"] },
            { title: "Typography & Layout", topics: ["Typography Principles", "Paragraph & Character Styles", "Multi-Page Layouts", "Tables in InDesign"] },
            { title: "Print Design", topics: ["Brochures & Flyers", "Magazine/Newsletter Layouts", "Print-Ready Export Settings", "Bleed, Trim & Colour Basics"] },
            { title: "Digital Publishing", topics: ["Interactive PDFs", "Digital Magazine Basics", "Export for Web & Digital Use", "Hyperlinks & Buttons"] },
            { title: "Real Design Projects", topics: ["Brochure Design Project", "Magazine Spread Project", "Portfolio Compilation", "Client Feedback & Revisions"] },
        ],
        features: ["Industry-Standard Print & Publishing Tool", "Print & Digital Publishing Covered", "Typography & Layout Skills Emphasized", "Real Brochure/Magazine Design Projects", "Certificate"],
        roles: ["Layout/Publication Designer", "DTP Operator (Advanced)", "Print Designer", "Editorial Designer", "Freelance Publication Designer", "Publishing House Design Assistant"],
        highlights: ["Master the Industry-Standard Publishing Software", "Ideal for Print & Editorial Design Careers", "Real, Portfolio-Ready Design Projects", "Covers Both Print and Digital Output", "In-Demand Skill for Print & Publishing Houses", "Strong, Portfolio-Ready Design Projects"],
    },
    "graphic-design": {
        title: "GRAPHIC DESIGN",
        description: "A complete, career-ready graphic design program covering Photoshop, vector illustration, branding and social media design for a professional portfolio.",
        curriculum: [
            { title: "Design Fundamentals", topics: ["Color Theory & Typography", "Composition & Visual Hierarchy", "Design Principles", "Grid Systems Basics"] },
            { title: "Adobe Photoshop", topics: ["Photo Editing & Retouching", "Layers & Compositing", "Digital Art Basics", "Working with Masks & Filters"] },
            { title: "Adobe Illustrator/CorelDRAW", topics: ["Vector Illustration", "Logo & Icon Design", "Print-Ready Artwork", "Working with Paths & Shapes"] },
            { title: "Branding & Identity Design", topics: ["Brand Identity Systems", "Business Card & Stationery Design", "Brand Guideline Basics", "Colour Palette & Font Pairing"] },
            { title: "Digital & Social Media Design", topics: ["Social Media Creatives", "Marketing Collateral Design", "Web Graphics Basics", "Ad Creative Design"] },
            { title: "Portfolio Projects", topics: ["Branding Project", "Social Media Design Set", "Print Collateral Project", "Final Portfolio Compilation"] },
        ],
        features: ["Comprehensive Graphic Design Skillset", "Photo Editing, Vector Design & Branding", "Real Branding & Social Media Projects", "Industry-Standard Software Training", "Strong Design Portfolio", "Certificate"],
        roles: ["Graphic Designer", "Brand Identity Designer", "Visual Designer", "Social Media Designer", "Freelance Graphic Designer", "Print & Packaging Designer"],
        highlights: ["Complete, Career-Ready Graphic Design Training", "Build a Professional, Varied Portfolio", "High Demand Across Every Industry", "Great for Freelance or Agency Careers", "Industry-Standard Software Training Throughout", "Strong Portfolio Ready for Agency or Freelance Work"],
    },
    "spoken-english": {
        title: "Spoken English",
        description: "Build real speaking confidence — not just grammar — through practical conversation, pronunciation, interview preparation and continuous speaking practice.",
        curriculum: [
            { title: "Foundation & Confidence Building", topics: ["Basic Grammar Refresher", "Vocabulary Building", "Overcoming Hesitation to Speak", "Listening Skills Practice"] },
            { title: "Pronunciation & Fluency", topics: ["Pronunciation Practice", "Sentence Construction", "Everyday Conversation Practice", "Common Phrases & Idioms"] },
            { title: "Practical Communication", topics: ["Introducing Yourself Confidently", "Telephone & Email Etiquette", "Group Discussion Practice", "Small Talk & Networking"] },
            { title: "Interview & Professional English", topics: ["Interview Preparation", "Public Speaking Basics", "Presentation Skills", "Resume & Cover Letter Basics"] },
            { title: "Real Practice Sessions", topics: ["Role-Plays & Simulations", "Group Activities", "Mock Interviews", "Continuous Speaking Practice"] },
        ],
        features: ["Focus on Speaking Confidence, Not Just Grammar", "Practical, Everyday Conversation Practice", "Interview & Professional Communication", "Small-Group, Speaking-Focused Sessions", "Certificate"],
        roles: ["Customer Service Executive", "Front Office/Receptionist", "Sales & Marketing Executive", "Call Center Executive", "Any Client-Facing Role", "HR/Front Desk Coordinator"],
        highlights: ["Builds Real Speaking Confidence, Not Just Theory", "Practical for Interviews & Workplace Communication", "Beneficial Across Every Career Path", "Supportive, Practice-Heavy Teaching Method", "Small-Group, Practice-Heavy Sessions", "Useful for Every Career Path and Interview"],
    },
    "android": {
        title: "Android App Development",
        description: "A complete, project-based Android App Development course that takes you from Java fundamentals to publishing real apps on the Google Play Store, covering UI/UX, sensors, GPS, media, and backend integration along the way.",
        curriculum: [
            { title: "Introduction to Android", topics: ["Android SDK & Android Studio setup", "Project structure and basic UI", "Android architecture", "Emulator & Device Testing"] },
            { title: "Java for Android", topics: ["OOP principles", "J2ME basics", "Core Java concepts", "Collections & Exception Handling"] },
            { title: "UI/UX Design", topics: ["Buttons, Text Fields, List Views", "Material Design principles", "Layouts and Views", "RecyclerView & Adapters"] },
            { title: "Activity & Fragment Lifecycle", topics: ["Activity stacks", "Fragment communication", "Intents and navigation", "Lifecycle-Aware Components"] },
            { title: "Advanced Android Features", topics: ["GPS and Location Services", "Working with Sensors (Gyroscope, Accelerometer)", "Media Player and Audio/Video integration", "Sending SMS", "Camera Integration"] },
            { title: "Data Handling", topics: ["Shared Preferences", "Content Providers & JSON parsing", "SQLite database", "Room Database Basics"] },
            { title: "Backend Integration", topics: ["Firebase Authentication & Realtime DB", "Push Notifications (FCM)", "API calls using Retrofit/Volley", "Cloud Storage Basics"] },
            { title: "App Deployment", topics: ["Play Store guidelines", "Publishing apps on Google Play", "Testing & Debugging", "App Signing & Versioning"] },
        ],
        features: ["Learn with hands-on Android app projects", "Strong Java & J2ME foundation", "Covers UI, sensors, GPS, media, and backend", "Full support from experienced mentors", "LMS access with recordings, code, and assignments"],
        roles: ["Android App Developer", "Java Mobile Developer", "Mobile App Tester", "Android UI/UX Designer", "Firebase App Developer", "Freelance Android Developer"],
        highlights: ["Build production-ready Android apps and add them to your portfolio or resume", "Master Android development from Java basics to Play Store deployment, including sensors, GPS, and media", "Perfect for IT/CSE students aiming to break into mobile development with practical knowledge", "Learn from experienced instructors with real industry experience and personal guidance", "Integrate backend systems and publish mobile apps to the Play Store with Firebase", "Strong Portfolio for Mobile Development Job Applications"],
    },
};

/* ============================================================================
   SEO — STRUCTURED DATA (JSON-LD)
   ----------------------------------------------------------------------------
   The org-level schema in <head> already tells Google who UMA is. These two
   functions add the two other schema types that matter most for a course +
   FAQ site and are the ones most likely to earn rich results in search:
     1. Course schema — one entry per course in COURSE_DURATIONS/`courses`,
        so each course can surface as a distinct rich result with its own
        name/description/provider instead of the whole site being one blob.
     2. FAQPage schema — built by reading the FAQ accordion already on the
        page, so it always matches what visitors actually see (no separate
        list to keep in sync). Google can show these as expandable Q&As
        directly in search results, which takes up more space than a normal
        listing and tends to raise click-through rate.
   Both are injected once, on load, as <script type="application/ld+json">
   tags — safe to leave running permanently, and safe to extend (e.g. adding
   AggregateRating once a real review count/average is available) later. */
function injectCourseSchema() {
    const courseList = Object.entries(courses).map(([slug, c]) => ({
        "@type": "Course",
        "name": c.title,
        "description": c.description,
        "provider": {
            "@type": "EducationalOrganization",
            "name": "UMA Learning & Services",
            "sameAs": "https://umalearningservices.com/"
        },
        "hasCourseInstance": {
            "@type": "CourseInstance",
            "courseMode": ["Online", "Offline"],
            "courseWorkload": COURSE_DURATIONS[c.title] || undefined
        }
    }));
    if (!courseList.length) return;
    const script = document.createElement('script');
    script.type = 'application/ld+json';
    script.id = 'courseSchema';
    script.textContent = JSON.stringify(courseList.length === 1 ? courseList[0] : courseList);
    document.head.appendChild(script);
}

function injectFaqSchema() {
    const items = [...document.querySelectorAll('.faq-item')].map(item => {
        const q = item.querySelector('.faq-question')?.textContent?.replace('▾', '').trim();
        const a = item.querySelector('.faq-answer')?.textContent?.trim();
        if (!q || !a) return null;
        return {
            "@type": "Question",
            "name": q,
            "acceptedAnswer": { "@type": "Answer", "text": a }
        };
    }).filter(Boolean);
    if (!items.length) return;
    const script = document.createElement('script');
    script.type = 'application/ld+json';
    script.id = 'faqSchema';
    script.textContent = JSON.stringify({ "@context": "https://schema.org", "@type": "FAQPage", "mainEntity": items });
    document.head.appendChild(script);
}
document.addEventListener('DOMContentLoaded', () => {
    injectCourseSchema();
    injectFaqSchema();
});

function renderCourseCurriculum(courseKey) {
    const data = courses[courseKey];
    if (!data) return '';

    const modulesHtml = data.curriculum.map((m, i) => `
        <details class="curriculum-module"${i === 0 ? ' open' : ''}>
            <summary class="cm-title"><span class="cm-arrow">▶</span>${m.title}</summary>
            <ul class="cm-points">${m.topics.map(t => `<li>${t}</li>`).join('')}</ul>
        </details>
    `).join('');

    const iconList = (items, iconClass) => `<ul class="curriculum-bullets ${iconClass}">${items.map(x => `<li>${x}</li>`).join('')}</ul>`;

    return `
        <div class="curriculum-section">
            <h3 class="curriculum-heading"><span class="ch-icon">📘</span>Course Curriculum</h3>
            <div class="curriculum-modules">${modulesHtml}</div>
        </div>
        <div class="curriculum-section">
            <h3 class="curriculum-heading"><span class="ch-icon">⭐</span>Key Features</h3>
            ${iconList(data.features, 'bullets-check')}
        </div>
        <div class="curriculum-section">
            <h3 class="curriculum-heading"><span class="ch-icon">💼</span>Career Roles</h3>
            ${iconList(data.roles, 'bullets-square')}
        </div>
        <div class="curriculum-section">
            <h3 class="curriculum-heading"><span class="ch-icon">🚀</span>Program Highlights</h3>
            ${iconList(data.highlights, 'bullets-tick')}
        </div>
    `;
}


        let lastPage = 'home';
        let lastServicesView = 'corporate';
        // Scroll offset the visitor was at right before opening a detail
        // page, so the "\u2190 Back" link can put them back in the same spot
        // instead of resetting to the top of the listing page.
        let detailReturnScrollY = null;

        /* ---------- HOME / SERVICES SPLIT VIEW (existing behaviour, kept) ---------- */
        function filterView(targetView) {
            const heroSplit = document.getElementById('heroSplit');
            const mainShowcase = document.getElementById('mainShowcase');

            if (targetView === 'corporate') {
                heroSplit.classList.remove('hide-left');
                heroSplit.classList.add('hide-right');
                mainShowcase.classList.remove('view-academic');
                mainShowcase.classList.add('view-corporate');
            } else if (targetView === 'academic') {
                heroSplit.classList.remove('hide-right');
                heroSplit.classList.add('hide-left');
                mainShowcase.classList.remove('view-corporate');
                mainShowcase.classList.add('view-academic');
            }
        }

        function goServices(targetView, opts) {
            const navView = targetView === 'corporate' ? 'corporate' : 'academic';
            lastServicesView = navView;
            const restoring = !!(opts && opts.restoreScroll);
            showPage('services', navView, { skipScrollTop: restoring });
            filterView(targetView);
            if (restoring) return; // caller (goBackFromDetail) restores the exact scroll offset itself
            const anchor = targetView === 'corporate' ? 'services-hub' : 'academy-hub';
            setTimeout(() => {
                document.getElementById(anchor).scrollIntoView({ behavior: 'smooth' });
            }, 50);
        }

        function showAllViews() {
            const heroSplit = document.getElementById('heroSplit');
            const mainShowcase = document.getElementById('mainShowcase');
            heroSplit.classList.remove('hide-left', 'hide-right');
            mainShowcase.classList.remove('view-corporate', 'view-academic');
            showPage('home');
        }

        /* ---------- SERVICE / COURSE DETAIL PAGE ---------- */
        function openDetail(cardEl) {
            // Remember exactly where the visitor was on the listing page so
            // goBackFromDetail() can put them back in the same spot instead
            // of resetting to the top of the page.
            detailReturnScrollY = window.scrollY || document.documentElement.scrollTop || 0;

            const title = (cardEl.querySelector('.card-title') || {}).textContent?.trim() || 'UMA Service';
            const fullDesc = cardEl.getAttribute('data-full');
            const detailEls = cardEl.querySelectorAll('.card-details');
            let details = Array.from(detailEls).map(d => d.textContent.trim()).filter(Boolean).join(' ');
            if (!details) {
                details = 'Get in touch with our team to learn more about pricing, timelines, and how "' + title + '" can help you. We tailor every engagement to your specific needs.';
            }

            // Educational courses carry a data-course slug (on the inner .card-text
            // element) matching an entry in `courses` (see COURSE CURRICULUM DATA
            // below) — that gives us a clean description + full curriculum.
            // Everything else (corporate/business services) just uses its existing
            // plain description, with no "Topics covered:" splitting.
            const courseKey = cardEl.getAttribute('data-course') ||
                (cardEl.querySelector('[data-course]') || {}).getAttribute?.('data-course') ||
                null;
            const courseData = courseKey ? courses[courseKey] : null;

            const descEl = document.getElementById('detailDesc');
            if (courseData) {
                descEl.innerHTML = `<p>${courseData.description}</p>`;
            } else if (fullDesc) {
                descEl.innerHTML = `<p>${fullDesc}</p>`;
            } else {
                descEl.textContent = details;
            }

            const curriculumEl = document.getElementById('detailCurriculum');
            if (curriculumEl) curriculumEl.innerHTML = courseKey ? renderCourseCurriculum(courseKey) : '';

            const ratingEl = document.getElementById('detailRating');
            if (ratingEl) {
                const ratingValue = COURSE_RATINGS[title] || 4.5;
                ratingEl.innerHTML = courseData
                    ? '<span class="dr-stars">' + renderStars(ratingValue) + '</span><span class="dr-label">Professional Course</span>'
                    : '';
                ratingEl.style.display = courseData ? '' : 'none';
            }

            const isAgency = !!cardEl.closest('.agency-column');
            const segmentHeading = cardEl.closest('.segment-wrapper')?.querySelector('.segment-heading')?.textContent.trim() || (isAgency ? 'Corporate Solutions' : 'Professional Courses');

            // Build the photo gallery from this card's data-images attribute
            const imagesAttr = cardEl.getAttribute('data-images') || '';
            const imageList = imagesAttr.split('|').map(x => x.trim()).filter(Boolean);
            if (!imageList.length) imageList.push(COMING_SOON_IMG);   // no photo listed -> "photo coming soon"
            const carouselEl = document.getElementById('detailImageCarousel');
            const dotsEl = document.getElementById('detailGalleryDots');
            carouselEl.querySelectorAll('img').forEach(img => img.remove());
            dotsEl.innerHTML = '';
            imageList.forEach((src, i) => {
                const img = document.createElement('img');
                img.src = src;
                umaOptimise(img, '(max-width: 900px) 100vw, 640px');
                img.alt = title;
                if (i === 0) img.classList.add('active');
                carouselEl.insertBefore(img, dotsEl);
                const dot = document.createElement('span');
                if (i === 0) dot.classList.add('active');
                dot.addEventListener('click', () => setDetailCarouselIndex(i));
                dotsEl.appendChild(dot);
            });
            const arrowsHidden = imageList.length <= 1;
            carouselEl.querySelectorAll('.detail-carousel-arrow').forEach(btn => btn.hidden = arrowsHidden);

            document.getElementById('detailCategory').textContent = segmentHeading;
            document.getElementById('detailTitle').textContent = title;

            const fee = cardEl.getAttribute('data-fee') || (isAgency ? 'Contact for Service Charge' : 'Contact for Fee');
            const duration = cardEl.getAttribute('data-duration') || 'Flexible (as per batch)';
            const modeAttr = cardEl.getAttribute('data-mode'); // e.g. "Offline,Online"
            const modes = modeAttr ? modeAttr.split(',').map(m => m.trim()).filter(Boolean) : ['Offline', 'Online'];
            document.getElementById('detailFee').textContent = fee;
            document.getElementById('detailDuration').textContent = duration;
            document.getElementById('detailMode').innerHTML = modes.map(m => `<span class="mode-tag">${m}</span>`).join('');

            const badge = document.getElementById('detailBadge');
            badge.textContent = isAgency ? 'UMA Services Studio' : 'UMA Learning Campus';
            badge.style.background = isAgency ? '#0073e6' : '#0c2340';

            const waMsg = encodeURIComponent(`Hi UMA Team, I'm interested in "${title}". Please share more details.`);
            document.getElementById('detailWhatsapp').href = `https://wa.me/${WHATSAPP_NUMBER}?text=${waMsg}`;

            const emailEl = document.getElementById('detailEmail');
            if (emailEl) {
                const emailSubject = encodeURIComponent(`Enquiry: ${title}`);
                const emailBody = encodeURIComponent(`Hi UMA Team,\n\nI'm interested in "${title}". Please share more details on fee, duration, and batch timings.\n\nThanks!`);
                emailEl.href = `mailto:umalearingandservices@gmail.com?subject=${emailSubject}&body=${emailBody}`;
            }

            const enquiryServiceField = document.getElementById('enquiryService');
            if (enquiryServiceField) enquiryServiceField.value = title;
            const enqType = document.getElementById('enqType');
            if (enqType) enqType.value = isAgency ? 'Services Studio' : 'Learning Campus';

            buildDetailSuggestions(cardEl, isAgency);

            showPage('detail');
        }

        /* ---------- "YOU MIGHT ALSO LIKE" SUGGESTIONS ON DETAIL PAGE ---------- */
        function buildDetailSuggestions(cardEl, isAgency) {
            const wrap = document.getElementById('detailSuggestions');
            const grid = document.getElementById('detailSuggestionsGrid');
            const titleEl = document.getElementById('detailSuggestionsTitle');
            if (!wrap || !grid) return;

            grid.innerHTML = '';
            titleEl.textContent = isAgency ? 'More Services You Might Like' : 'More Courses You Might Like';

            const columnSelector = isAgency ? '.agency-column .card' : '.academy-column .card';
            const candidates = Array.from(document.querySelectorAll(columnSelector)).filter(c => c !== cardEl);

            // Shuffle so suggestions vary between visits
            for (let i = candidates.length - 1; i > 0; i--) {
                const j = Math.floor(Math.random() * (i + 1));
                [candidates[i], candidates[j]] = [candidates[j], candidates[i]];
            }

            const picks = candidates.slice(0, 4);
            if (!picks.length) {
                wrap.style.display = 'none';
                return;
            }
            wrap.style.display = '';
            picks.forEach(c => grid.appendChild(c.cloneNode(true)));
        }

        function goBackFromDetail() {
            const restoreY = detailReturnScrollY;
            if ((lastPage || 'services') === 'services') {
                // Returning to Services: restore whichever view (Services Studio /
                // corporate, or Learning Campus / academic) the visitor was on
                // before opening the detail page, instead of snapping to the
                // default view and the very top of the page.
                goServices(lastServicesView, { restoreScroll: restoreY !== null });
            } else {
                showPage(lastPage || 'services', undefined, { skipScrollTop: restoreY !== null });
            }
            if (restoreY !== null) {
                // Wait a tick for the page swap/render above to finish, then
                // jump straight back to the exact spot \u2014 no smooth animation,
                // so it feels like the page never left that position.
                requestAnimationFrame(() => {
                    window.scrollTo({ top: restoreY, behavior: 'auto' });
                });
            }
            detailReturnScrollY = null;
        }

        /* ---------- DETAIL-CARD IMAGE CAROUSEL (click prev/next or a dot) ---------- */
        function setDetailCarouselIndex(index) {
            const carouselEl = document.getElementById('detailImageCarousel');
            const dotsEl = document.getElementById('detailGalleryDots');
            if (!carouselEl) return;
            const imgs = carouselEl.querySelectorAll('img');
            const dots = dotsEl ? dotsEl.querySelectorAll('span') : [];
            if (!imgs.length) return;
            const total = imgs.length;
            const nextIndex = ((index % total) + total) % total; // wrap around both directions
            imgs.forEach((img, i) => img.classList.toggle('active', i === nextIndex));
            dots.forEach((dot, i) => dot.classList.toggle('active', i === nextIndex));
        }

        function detailCarouselNav(direction) {
            const carouselEl = document.getElementById('detailImageCarousel');
            if (!carouselEl) return;
            const imgs = carouselEl.querySelectorAll('img');
            let currentIndex = 0;
            imgs.forEach((img, i) => { if (img.classList.contains('active')) currentIndex = i; });
            setDetailCarouselIndex(currentIndex + direction);
        }

        /* ---------- BLOG READING TIME (SEO/UX — computed from actual word count) ---------- */
        function computeReadTime(text) {
            const words = (text.trim().match(/\S+/g) || []).length;
            const minutes = Math.max(1, Math.round(words / 200));
            return minutes + ' min read';
        }

        function initBlogReadTimes() {
            document.querySelectorAll('.blog-card').forEach(card => {
                const contentEl = card.querySelector('.blog-full-content');
                const readEl = card.querySelector('.bcm-read');
                if (contentEl && readEl) {
                    readEl.textContent = computeReadTime(contentEl.textContent || '');
                }
            });
        }
        document.addEventListener('DOMContentLoaded', initBlogReadTimes);

        function formatBlogDate(iso) {
            if (!iso) return '';
            const d = new Date(iso + 'T00:00:00');
            if (isNaN(d)) return iso;
            return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
        }

        /* Inserts several blank, ready-to-use image slots into the article body,
           spread evenly between paragraphs, so you can just drop your own
           <img src="images/your-photo.jpg"> inside each .blog-image-slot (or
           replace the placeholder <img> src) once you have real photos for
           the post. Combined with the cover photo at the top of the article,
           this gives each post a handful of images rather than just one. */
        function insertBlogImageSlots(containerEl) {
            const paras = containerEl.querySelectorAll('p');
            if (!paras.length) return;

            const makeSlot = (n) => {
                const slot = document.createElement('div');
                slot.className = 'blog-image-slot';
                slot.innerHTML =
                    '<div class="blog-image-slot-inner">' +
                        '<span class="bis-icon" aria-hidden="true"><svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" stroke-width="1.6"><rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="8.5" cy="9.5" r="1.5"/><path d="M21 16l-5.5-5.5L3 20"/></svg></span>' +
                        '<span class="bis-text">Image ' + n + ' — replace this placeholder</span>' +
                        '<span class="bis-hint">Recommended: 1200×675px (16:9)</span>' +
                    '</div>';
                return slot;
            };

            // Spread up to 2 slots evenly across the paragraphs (one right after
            // the opening paragraph, the other roughly in the middle),
            // without inserting more slots than there are gaps between paragraphs.
            const desiredSlots = Math.min(2, paras.length);
            const usedIndices = new Set();
            let slotNum = 0;
            for (let s = 0; s < desiredSlots; s++) {
                let idx = s === 0 ? 0 : Math.round((s * (paras.length - 1)) / desiredSlots);
                while (usedIndices.has(idx) && idx < paras.length - 1) idx++;
                usedIndices.add(idx);
                slotNum++;
                paras[idx].insertAdjacentElement('afterend', makeSlot(slotNum));
            }
        }

        /* ---------- BLOG DETAIL PAGE ---------- */
        function openBlogDetail(cardEl) {
            const category = (cardEl.querySelector('.blog-cat') || {}).textContent?.trim() || 'Blog';
            const title = (cardEl.querySelector('h4') || {}).textContent?.trim() || 'UMA Blog Post';
            const excerpt = (cardEl.querySelector('p') || {}).textContent?.trim() || '';
            const contentEl = cardEl.querySelector('.blog-full-content');
            const contentHtml = contentEl ? contentEl.innerHTML : '';
            const dateIso = cardEl.dataset.date || '';
            const author = cardEl.dataset.author || 'UMA Team';
            const readTime = computeReadTime(contentEl ? contentEl.textContent || '' : '');
            const coverEl = cardEl.querySelector('.blog-card-cover');

            document.getElementById('blogDetailCat').textContent = category;
            document.getElementById('blogDetailTitle').textContent = title;
            document.getElementById('blogDetailContent').innerHTML = contentHtml;
            document.getElementById('blogDetailAuthor').textContent = 'By ' + author;
            document.getElementById('blogDetailDate').textContent = formatBlogDate(dateIso);
            if (dateIso) document.getElementById('blogDetailDate').setAttribute('datetime', dateIso);
            document.getElementById('blogDetailRead').textContent = readTime;
            document.getElementById('blogDetailCrumb').textContent = title;

            const detailCover = document.getElementById('blogDetailCover');
            if (coverEl && detailCover) {
                detailCover.src = coverEl.getAttribute('src');
                detailCover.alt = coverEl.getAttribute('alt') || title;
            }

            if (!cardEl.dataset.noslots) insertBlogImageSlots(document.getElementById('blogDetailContent'));

            updateBlogSeoTags(title, excerpt, category);

            showPage('blogdetail');
        }

        /* Best-effort client-side SEO: updates the document title, meta
           description, Open Graph/Twitter tags and injects Article structured
           data whenever a blog post is opened. Note: since this is a
           single-page app without per-post URLs, this mainly helps engines
           that execute JavaScript (e.g. Googlebot) — for full SEO benefit
           each post would ideally live at its own URL server-side. */
        function updateBlogSeoTags(title, excerpt, category) {
            const fullTitle = title + ' | UMA Learning & Services Blog';
            document.title = fullTitle;

            const desc = excerpt || ('Read this ' + category + ' article from UMA Learning & Services.');
            const descTag = document.querySelector('meta[name="description"]');
            if (descTag) descTag.setAttribute('content', desc);

            const ogTitle = document.getElementById('ogTitle');
            const ogDesc = document.getElementById('ogDescription');
            const twTitle = document.getElementById('twitterTitle');
            const twDesc = document.getElementById('twitterDescription');
            if (ogTitle) ogTitle.setAttribute('content', fullTitle);
            if (ogDesc) ogDesc.setAttribute('content', desc);
            if (twTitle) twTitle.setAttribute('content', fullTitle);
            if (twDesc) twDesc.setAttribute('content', desc);

            let schemaTag = document.getElementById('blogPostSchema');
            if (!schemaTag) {
                schemaTag = document.createElement('script');
                schemaTag.type = 'application/ld+json';
                schemaTag.id = 'blogPostSchema';
                document.head.appendChild(schemaTag);
            }
            schemaTag.textContent = JSON.stringify({
                "@context": "https://schema.org",
                "@type": "BlogPosting",
                "headline": title,
                "description": desc,
                "articleSection": category,
                "author": { "@type": "Organization", "name": "UMA Learning & Services" },
                "publisher": { "@type": "Organization", "name": "UMA Learning & Services" }
            });
        }

        function resetBlogSeoTags() {
            document.title = 'Courses & Business Automation in Jaipur | UMA Learning';
            const desc = 'UMA in Jaipur: professional courses (Advanced Excel, Tally, ADCA, Python, web development) plus business automation, CRM, ERP & website services.';
            const descTag = document.querySelector('meta[name="description"]');
            if (descTag) descTag.setAttribute('content', desc);
            const schemaTag = document.getElementById('blogPostSchema');
            if (schemaTag) schemaTag.remove();
        }

        function goBackFromBlogDetail() {
            resetBlogSeoTags();
            showPage('blogs');
        }

        /* ---------- ENQUIRY FORM (WhatsApp powered — swap for a real backend later) ---------- */
        async function submitEnquiry(e) {
            e.preventDefault();

            const nameEl = document.getElementById('enqName');
            const phoneEl = document.getElementById('enqPhone');
            const nameError = document.getElementById('enqNameError');
            const phoneError = document.getElementById('enqPhoneError');

            const name = nameEl.value.trim();
            const phone = phoneEl.value.trim();
            const email = document.getElementById('enqEmail').value.trim();
            const type = document.getElementById('enqType').value;
            const service = document.getElementById('enquiryService').value.trim();
            const message = document.getElementById('enqMessage').value.trim();

            let valid = true;
            if (!name) {
                nameEl.classList.add('field-error');
                nameError.classList.add('show');
                valid = false;
            } else {
                nameEl.classList.remove('field-error');
                nameError.classList.remove('show');
            }

            // Country-aware phone check (India = exactly 10 digits; elsewhere 5-14 digits,
            // and country code + number can't exceed 15 digits - the international E.164 limit).
            const phoneInfo = getEnquiryPhone();
            const phoneDigits = phoneInfo.national;
            phoneError.textContent = phoneInfo.isIndia
                ? 'Enter a valid 10-digit mobile number.'
                : 'Enter a valid phone number (without the country code).';
            if (!phoneInfo.valid) {
                phoneEl.classList.add('field-error');
                phoneError.classList.add('show');
                valid = false;
            } else {
                phoneEl.classList.remove('field-error');
                phoneError.classList.remove('show');
            }

            if (!valid) {
                (nameError.classList.contains('show') ? nameEl : phoneEl).focus();
                return false;
            }

            // Build the WhatsApp message once and stash it — it's only actually
            // sent if/when the person clicks the separate "Send via WhatsApp
            // instead" link below, not automatically on every submit.
            // India keeps the original 10-digit format; other countries are saved as +<code><number>.
            const phoneToSend = phoneInfo.isIndia ? phoneDigits : phoneInfo.full;
            let text = `Hi UMA Team, I'd like to enquire.\nName: ${name}\nPhone: ${phoneToSend}`;
            if (email) text += `\nEmail: ${email}`;
            text += `\nInterested In: ${type}`;
            if (service) text += `\nService/Course: ${service}`;
            if (message) text += `\nMessage: ${message}`;
            window._lastEnquiryWhatsAppText = text;

            const successMsg = document.getElementById('enquirySuccessMsg');
            const whatsappLinkWrap = document.getElementById('enqWhatsappLinkWrap');
            const uniqueId = generateUniqueId('ENQ');

            // Submit saves quietly into the "Enquiries" tab of the Sheet — no
            // WhatsApp popup on every click. The link below stays available in
            // case the person also wants to message us directly.
            if (typeof sheetBackendReady !== 'undefined' && sheetBackendReady) {
                try {
                    const enqResult = await callSheetBackend({ action: 'enquiry', name, phone: phoneToSend, email, type, service, message, uniqueId });
                    const finalId = (enqResult && enqResult.uniqueId) || uniqueId;
                    successMsg.textContent = `Thanks! We\u2019ve received your enquiry \u2014 your Reference ID is ${finalId}. Our team will reach out soon.`;
                    document.getElementById('enquiryForm').reset();
                    if (isAdminAuthenticated) loadAdminEnquiries();
                } catch (err) {
                    console.error('Saving enquiry to Sheet failed:', err);
                    successMsg.textContent = 'Couldn\u2019t save that automatically \u2014 please use the WhatsApp option below so we don\u2019t miss your enquiry.';
                }
            } else {
                successMsg.textContent = 'Please use the WhatsApp option below to reach our team.';
            }

            successMsg.classList.add('show');
            if (whatsappLinkWrap) whatsappLinkWrap.style.display = 'block';
            setTimeout(() => successMsg.classList.remove('show'), 8000);
            return false;
        }

        function sendEnquiryViaWhatsApp() {
            const text = window._lastEnquiryWhatsAppText;
            if (!text) return;
            window.open(`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(text)}`, '_blank');
        }

        /* ---------- LEGAL MODAL ---------- */
        const legalContent = {
            privacy: {
                title: 'Privacy Policy',
                body: `
                    <p class="legal-updated">Last updated: 01 July 2026</p>
                    <p>This Privacy Policy explains how UMA Learning & Services ("UMA", "we", "us") collects, uses and protects information when you use this website, our enquiry form, or WhatsApp contact, or enrol in our courses / engage our services.</p>

                    <h4>1. Information We Collect</h4>
                    <ul>
                        <li>Name, phone number and email address, when submitted via our enquiry form, newsletter sign-up, or WhatsApp.</li>
                        <li>Course or service interest, and any message or requirement details you choose to share.</li>
                        <li>Basic technical data (such as browser type and pages visited) to help us improve the website.</li>
                    </ul>

                    <h4>2. How We Use Your Information</h4>
                    <ul>
                        <li>To respond to your enquiry and share relevant course, batch or service details.</li>
                        <li>To keep internal records of admissions and client engagements.</li>
                        <li>To send updates about new courses, offers, or services — only if you have opted in via the newsletter or expressed interest.</li>
                        <li>To improve our website, courses and service delivery based on how they are used.</li>
                    </ul>
                    <p>We do <strong>not</strong> sell, rent or trade your personal information to third parties. We may share limited details with trusted partners (e.g. certification bodies) strictly where needed to deliver a service you've requested.</p>

                    <h4>3. WhatsApp & Communication</h4>
                    <p>When you contact us via WhatsApp or our enquiry form, your message and contact details are used only to respond to you and follow up on your enquiry. You can ask us to stop contacting you at any time.</p>

                    <h4>4. Cookies</h4>
                    <p>This website may use basic cookies to remember your preferences and understand site traffic. You can disable cookies in your browser settings, though some features may work less smoothly as a result.</p>

                    <h4>5. Data Security</h4>
                    <p>We take reasonable technical and organisational precautions to keep your information secure and to prevent unauthorised access, alteration or disclosure.</p>

                    <h4>6. Your Rights</h4>
                    <p>You may request a copy of the personal information we hold about you, ask us to correct inaccurate details, or request deletion of your data, by writing to us at <strong>umalearingandservices@gmail.com</strong> (or the contact details on our Contact Us page).</p>

                    <h4>7. Links to Other Websites</h4>
                    <p>Our site may link to third-party websites (such as maps or social pages). We are not responsible for the privacy practices of those external sites.</p>

                    <h4>8. Changes to This Policy</h4>
                    <p>We may update this Privacy Policy from time to time to reflect changes in our practices. Please check this page periodically for updates.</p>
                `
            },
            terms: {
                title: 'Terms & Conditions',
                body: `
                    <p class="legal-updated">Last updated: 01 July 2026</p>
                    <p>These Terms & Conditions govern your use of this website and your enrolment in courses through UMA Learning Campus, or engagement of services through UMA Services Studio (together, "UMA", "we", "us"). By using this site or enquiring with us, you agree to these terms.</p>

                    <h4>1. Course Enrolment (UMA Learning Campus)</h4>
                    <ul>
                        <li>Enrolment is confirmed once fees and required documents are submitted, as agreed with our admissions team.</li>
                        <li>Batch timings, formats (online/offline) and durations shown on the site are indicative and may be adjusted to accommodate demand or unforeseen circumstances; enrolled students will always be informed in advance.</li>
                        <li>Certificates are issued only after satisfying the attendance and evaluation criteria communicated at the start of the course.</li>
                        <li>Job assistance (resume support, interview prep, referrals) is best-effort guidance — it is not a guarantee of employment.</li>
                    </ul>

                    <h4>2. Service Engagements (UMA Services Studio)</h4>
                    <ul>
                        <li>Project scope, timelines and deliverables are agreed with each client before work begins.</li>
                        <li>Where "no advance payment required" is offered, payment is due upon delivery/handover of the agreed service, unless a different arrangement is agreed in writing.</li>
                        <li>Any change in scope requested after work has started may affect timelines and final pricing, and will be discussed with you first.</li>
                        <li>Lifetime free service & support covers reasonable fixes, minor updates and guidance related to the delivered solution; it does not cover a full rebuild or unrelated new development.</li>
                    </ul>

                    <h4>3. Fees, Payments & Refunds</h4>
                    <ul>
                        <li>Course fees and service charges are communicated before enrolment/engagement and are payable as per the agreed schedule.</li>
                        <li>Refund requests must be raised in writing (email or the official enquiry channel) and will be reviewed on a case-by-case basis, depending on course/service stage already delivered.</li>
                        <li>Once a course batch has substantially started, or a service engagement's work has begun, fees already utilised towards delivered sessions/work are generally non-refundable.</li>
                        <li>Online payment gateway integration is coming soon; until then, payments are coordinated directly with our team via approved channels shared on request.</li>
                    </ul>

                    <h4>4. Website Use</h4>
                    <p>Content on this website (text, images, course/service descriptions) belongs to UMA Learning & Services unless otherwise noted, and may not be copied or reused without permission. We aim to keep information accurate, but details like fees, timings or course content may change — always confirm current details with our team before enrolling or engaging a service.</p>

                    <h4>5. Limitation of Liability</h4>
                    <p>While we take care in delivering our courses and services, UMA is not liable for indirect losses arising from delays, third-party tools/integrations we don't control, or circumstances beyond our reasonable control.</p>

                    <h4>6. Governing Law</h4>
                    <p>These terms are governed by the laws of India, and any disputes will be subject to the jurisdiction of the courts in Jaipur, Rajasthan.</p>

                    <h4>7. Contact</h4>
                    <p>Questions about these terms can be sent to <strong>umalearingandservices@gmail.com</strong> or via the Contact Us page.</p>
                `
            }
        };
        function openLegal(key) {
            const data = legalContent[key];
            if (!data) return;
            document.getElementById('legalModalTitle').textContent = data.title;
            document.getElementById('legalModalBody').innerHTML = data.body;
            document.getElementById('legalModal').classList.add('active');
        }
        function closeLegal(e) {
            if (e.target.id === 'legalModal' || e.target.classList.contains('legal-close')) {
                document.getElementById('legalModal').classList.remove('active');
            }
        }

        /* Student Login is implemented once, further down this file, as the
           full Login -> Dashboard -> Certificate demo flow (openStudentLogin,
           closeStudentLogin, closeStudentLoginOnOverlay, studentLoginSubmit,
           studentLogout, viewCertificate). Keeping only one definition here
           avoids the older/newer versions silently overriding each other. */

        /* ---------- FAQ TABS (Education / Service) ---------- */
function switchFaqTab(tab, btnEl){
    document.querySelectorAll('.faq-tab-btn').forEach(b => b.classList.remove('active'));
    btnEl.classList.add('active');

    document.querySelectorAll('.faq-group').forEach(g => g.classList.remove('active'));
    const target = document.getElementById('faq-' + tab);
    if (target) target.classList.add('active');

    // collapse any open FAQ item when switching tabs
    document.querySelectorAll('.faq-item.active').forEach(item => item.classList.remove('active'));
}

        /* ---------- FAQ ACCORDION (with typewriter answer) ---------- */
// Stops any in-progress typing animation on a given answer element
// and, if requested, instantly shows its full text (used when closing / switching).
function stopFaqTyping(ans, showFull) {
    if (!ans) return;
    if (ans._typeTimer) {
        clearInterval(ans._typeTimer);
        ans._typeTimer = null;
    }
    if (showFull && ans.dataset.fullText) {
        ans.textContent = ans.dataset.fullText;
    }
}

function toggleFaq(el){
    const wasOpen = el.classList.contains('active');

    // close every other open item smoothly first
    document.querySelectorAll(".faq-item").forEach(item => {
        if (item !== el && item.classList.contains('active')) {
            const ans = item.querySelector('.faq-answer');
            stopFaqTyping(ans, true);
            if (ans) ans.style.maxHeight = ans.scrollHeight + 'px';
            requestAnimationFrame(() => {
                item.classList.remove("active");
                if (ans) ans.style.maxHeight = '0px';
            });
        }
    });

    const answer = el.querySelector('.faq-answer');
    if (wasOpen) {
        // closing
        stopFaqTyping(answer, true);
        if (answer) answer.style.maxHeight = answer.scrollHeight + 'px';
        requestAnimationFrame(() => {
            el.classList.remove('active');
            if (answer) answer.style.maxHeight = '0px';
        });
    } else {
        // opening — type the answer out letter by letter
        el.classList.add('active');
        if (answer) {
            // cache the original full answer text the first time only
            if (!answer.dataset.fullText) {
                answer.dataset.fullText = answer.textContent.trim();
            }
            const fullText = answer.dataset.fullText;

            stopFaqTyping(answer, false);
            answer.textContent = fullText; // fill in fully first so we can measure real height
            const fullHeight = answer.scrollHeight;
            answer.textContent = ''; // then clear, ready to type

            answer.style.maxHeight = '0px';
            requestAnimationFrame(() => {
                // lock the height to its final size so typing never causes jumpy resizing
                answer.style.maxHeight = fullHeight + 'px';

                let i = 0;
                const typingSpeedMs = 14; // ms per character — tweak for faster/slower typing
                answer._typeTimer = setInterval(() => {
                    i++;
                    answer.textContent = fullText.slice(0, i);
                    if (i >= fullText.length) {
                        clearInterval(answer._typeTimer);
                        answer._typeTimer = null;
                    }
                }, typingSpeedMs);
            });
        }
    }
}

// Recalculate any open FAQ's height if the window is resized (e.g. rotation, zoom)
window.addEventListener('resize', () => {
    document.querySelectorAll('.faq-item.active .faq-answer').forEach(ans => {
        ans.style.maxHeight = ans.scrollHeight + 'px';
    });
});

        /* ---------- PAY NOW (placeholder — connect a real payment gateway later) ---------- */
        function payNowClicked() {
            const title = document.getElementById('detailTitle').textContent || 'this course/service';
            showToast(`Online payment is coming soon for "${title}".\n\nFor now, please use "Enquire on WhatsApp" or "Fill Enquiry Form" and our team will share secure payment options with you.`);
        }

        /* ---------- SITE SEARCH ---------- */
        let searchDebounceTimer = null;
        let searchActiveIndex = -1;
        let searchFilter = 'all'; // 'all' | 'services' | 'courses'

        function setSearchFilter(f) {
            searchFilter = f;
            document.querySelectorAll('.search-filter-btn').forEach(b => b.classList.toggle('active', b.dataset.sf === f));
            performSiteSearch();
            document.getElementById('searchInput').focus();
        }
        function openSearch() {
            searchFilter = 'all';
            document.querySelectorAll('.search-filter-btn').forEach(b => b.classList.toggle('active', b.dataset.sf === 'all'));
            ['sfCountAll','sfCountServices','sfCountCourses'].forEach(id => { const e = document.getElementById(id); if (e) e.textContent = ''; });
            document.getElementById('searchOverlay').classList.add('active');
            const input = document.getElementById('searchInput');
            input.value = '';
            document.getElementById('searchClear').classList.remove('show');
            searchActiveIndex = -1;
            document.getElementById('searchResults').innerHTML = '<p class="search-hint">Start typing to search across all courses and services.<br><span class="search-hint-sub">Tip: try "Excel", "web development", "ERP" or "certification".</span></p>';
            setTimeout(() => input.focus(), 80);
        }
        function closeSearch() {
            document.getElementById('searchOverlay').classList.remove('active');
        }
        function closeSearchOnOverlay(e) {
            if (e.target.id === 'searchOverlay') closeSearch();
        }
        function clearSearchInput() {
            const input = document.getElementById('searchInput');
            input.value = '';
            document.getElementById('searchClear').classList.remove('show');
            input.focus();
            runSiteSearch();
        }
        function escapeHtml(str) {
            return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
        }
        function highlightMatch(text, query) {
            const safe = escapeHtml(text);
            if (!query) return safe;
            const idx = safe.toLowerCase().indexOf(query.toLowerCase());
            if (idx === -1) return safe;
            return safe.slice(0, idx) + '<mark>' + safe.slice(idx, idx + query.length) + '</mark>' + safe.slice(idx + query.length);
        }
        function runSiteSearch() {
            clearTimeout(searchDebounceTimer);
            searchDebounceTimer = setTimeout(performSiteSearch, 120);
        }
        function performSiteSearch() {
            const rawQuery = document.getElementById('searchInput').value.trim();
            const query = rawQuery.toLowerCase();
            const resultsEl = document.getElementById('searchResults');
            const clearBtn = document.getElementById('searchClear');
            clearBtn.classList.toggle('show', rawQuery.length > 0);
            searchActiveIndex = -1;

            if (!query) {
                ['sfCountAll','sfCountServices','sfCountCourses'].forEach(id => { const e = document.getElementById(id); if (e) e.textContent = ''; });
                resultsEl.innerHTML = '<p class="search-hint">Start typing to search across all courses and services.<br><span class="search-hint-sub">Tip: try "Excel", "web development", "ERP" or "certification".</span></p>';
                return;
            }
            const cards = Array.from(document.querySelectorAll('.card'));
            const allMatches = cards.filter(card => {
                const titleEl = card.querySelector('.card-title');
                const detailsEl = card.querySelector('.card-details');
                const fullDesc = card.getAttribute('data-full') || '';
                const text = ((titleEl?.textContent || '') + ' ' + (detailsEl?.textContent || '') + ' ' + fullDesc).toLowerCase();
                return text.includes(query);
            });
            const nServices = allMatches.filter(c => !!c.closest('.agency-column')).length;
            const nCourses = allMatches.length - nServices;
            document.getElementById('sfCountAll').textContent = allMatches.length;
            document.getElementById('sfCountServices').textContent = nServices;
            document.getElementById('sfCountCourses').textContent = nCourses;
            const matches = allMatches.filter(c => {
                const isSvc = !!c.closest('.agency-column');
                return searchFilter === 'all' || (searchFilter === 'services' ? isSvc : !isSvc);
            });
            if (matches.length === 0) {
                const what = searchFilter === 'services' ? 'services' : searchFilter === 'courses' ? 'courses' : 'courses or services';
                let msg = 'No matching ' + what + ' found for "' + escapeHtml(rawQuery) + '". Try a different keyword.';
                if (searchFilter !== 'all' && allMatches.length) msg += ' (' + allMatches.length + ' result' + (allMatches.length === 1 ? '' : 's') + ' in ' + (searchFilter === 'services' ? 'Courses' : 'Services') + ' — switch the tab above.)';
                resultsEl.innerHTML = '<p class="search-empty">' + msg + '</p>';
                return;
            }
            resultsEl.innerHTML = '';
            const countEl = document.createElement('div');
            countEl.className = 'search-result-count';
            countEl.textContent = matches.length + (matches.length === 1 ? ' result' : ' results');
            resultsEl.appendChild(countEl);

            matches.slice(0, 30).forEach((card, i) => {
                const title = card.querySelector('.card-title')?.textContent.trim() || 'UMA Offering';
                let details = card.querySelector('.card-details')?.textContent.trim() || '';
                if (!details) {
                    const full = card.getAttribute('data-full') || '';
                    details = full.length > 110 ? full.slice(0, 110).trim() + '…' : full;
                }
                const thumbSrc = card.querySelector('.card-image')?.getAttribute('src') || '';
                const isAgency = !!card.closest('.agency-column');
                const item = document.createElement('div');
                item.className = 'search-result-item';
                item.setAttribute('data-index', i);
                const titleMatch = title.toLowerCase().includes(query);
                item.innerHTML = `
                    <img class="search-result-thumb" src="${thumbSrc || COMING_SOON_IMG}" alt="" loading="lazy">
                    <div class="search-result-text">
                        <span class="srt">${titleMatch ? highlightMatch(title, rawQuery) : escapeHtml(title)}</span>
                        ${details ? `<span class="srd">${titleMatch ? escapeHtml(details) : highlightMatch(details, rawQuery)}</span>` : ''}
                    </div>
                    <span class="srb ${isAgency ? 'agency' : 'academy'}">${isAgency ? 'Services' : 'Course'}</span>
                `;
                item.onclick = () => { closeSearch(); openDetail(card); };
                resultsEl.appendChild(item);
            });
        }
        function handleSearchKeydown(e) {
            const resultsEl = document.getElementById('searchResults');
            const items = Array.from(resultsEl.querySelectorAll('.search-result-item'));
            if (e.key === 'Escape') {
                closeSearch();
                return;
            }
            if (!items.length) return;
            if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
                e.preventDefault();
                items.forEach(it => it.classList.remove('kb-active'));
                if (e.key === 'ArrowDown') searchActiveIndex = (searchActiveIndex + 1) % items.length;
                else searchActiveIndex = (searchActiveIndex - 1 + items.length) % items.length;
                const active = items[searchActiveIndex];
                active.classList.add('kb-active');
                active.scrollIntoView({ block: 'nearest' });
            } else if (e.key === 'Enter') {
                e.preventDefault();
                const target = searchActiveIndex >= 0 ? items[searchActiveIndex] : items[0];
                target?.click();
            }
        }

        /* ---------- FOOTER NEWSLETTER SUBSCRIBE (placeholder — connect an email/SMS service later) ---------- */
        async function subscribeNewsletter(e) {
            e.preventDefault();
            const emailInput = document.getElementById('subscribeEmail');
            const phoneInput = document.getElementById('subscribePhone');
            const msgEl = document.getElementById('subscribeMsg');
            const email = emailInput.value.trim();
            const phone = phoneInput.value.trim();
            const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
            const phonePattern = /^[0-9+ ]{7,15}$/;

            const emailGiven = email.length > 0;
            const phoneGiven = phone.length > 0;

            if (!emailGiven && !phoneGiven) {
                msgEl.textContent = 'Please enter your email or mobile number.';
                msgEl.style.color = '#ff8080';
                return false;
            }
            if (emailGiven && !emailPattern.test(email)) {
                msgEl.textContent = 'Please enter a valid email address.';
                msgEl.style.color = '#ff8080';
                return false;
            }
            if (phoneGiven && !phonePattern.test(phone)) {
                msgEl.textContent = 'Please enter a valid mobile number.';
                msgEl.style.color = '#ff8080';
                return false;
            }

            const parts = [];
            if (emailGiven) parts.push(email);
            if (phoneGiven) parts.push(phone);

            // Saves into its own "Subscribers" tab in the same Sheet backend
            // (see callSheetBackend / SHEET_API_URL below) — kept separate
            // from the Students and Enquiries tabs so this list stays a
            // clean marketing/updates list. Requires a 'subscribe' action
            // added to Code.gs (see the comment above SHEET_API_URL).
            if (typeof sheetBackendReady !== 'undefined' && sheetBackendReady) {
                try {
                    await callSheetBackend({ action: 'subscribe', email, phone });
                } catch (err) {
                    console.error('Saving subscriber to Sheet failed:', err);
                    // Still show the success message below — we don't want a
                    // backend hiccup to make a genuine subscriber think their
                    // signup was rejected outright.
                }
            }

            msgEl.textContent = `Thanks! ${parts.join(' & ')} added to our updates list.`;
            msgEl.style.color = '#9fd0ff';
            emailInput.value = '';
            phoneInput.value = '';
            return false;
        }

        /* ---------- INIT / REFRESH PERSISTENCE ----------
           Whichever page the visitor is on, refreshing the browser keeps
           them there instead of bouncing back to Home. The current page
           (and, for the Services page, which view — corporate/academic)
           is written into the URL hash whenever it changes, and read back
           on load to restore the same page. Detail/blog-detail pages can't
           be rebuilt from a hash alone (they need the clicked card's data),
           so refreshing from one of those falls back to its parent listing
           page (Services / Blogs) rather than all the way to Home. */
        function persistPageState(name, view) {
            if (name === 'detail' || name === 'blogdetail') return;
            const hash = view ? `${name}:${view}` : name;
            const newHash = '#' + hash;
            try {
                // Push a new history entry when the page actually changed, so the
                // browser's own Back button steps back through the site's pages
                // instead of leaving the site entirely. Avoid pushing a duplicate
                // entry if the hash hasn't changed (e.g. re-showing the same page).
                if (location.hash !== newHash) {
                    history.pushState(null, '', newHash);
                } else {
                    history.replaceState(null, '', newHash);
                }
            } catch (e) {}
        }

        function restorePageFromHash() {
            const raw = (location.hash || '').replace('#', '');
            if (!raw) { showPage('home'); return; }
            const [name, view] = raw.split(':');
            if (name === 'services') {
                // Services is always single-view — default to Services Studio
                // (corporate) if the URL didn't specify corporate/academic.
                goServices(view === 'academic' ? 'academic' : 'corporate');
            } else if (document.getElementById('page-' + name)) {
                showPage(name, view);
            } else {
                showPage('home');
            }
        }

        document.addEventListener('DOMContentLoaded', restorePageFromHash);
        window.addEventListener('hashchange', restorePageFromHash);
        // Browser/hardware Back and Forward buttons trigger this directly.
        window.addEventListener('popstate', restorePageFromHash);


function showPage(name, view, opts) {
    document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
    const target = document.getElementById('page-' + name);
    if (target) target.classList.add('active');
    if (name !== 'detail' && name !== 'blogdetail') lastPage = name;
    if (name !== 'blogdetail' && typeof resetBlogSeoTags === 'function') resetBlogSeoTags();

    setActiveNav(name, view);
    animatePageText(target);
    closeMoreDropdown();
    persistPageState(name, view);
    if (typeof updatePageSeo === 'function') updatePageSeo(name, view);

    // Skipped when returning from the Detail page's "\u2190 Back" link, so the
    // caller (goBackFromDetail) can restore the visitor's exact previous
    // scroll position instead of it being reset to the top here first.
    if (!(opts && opts.skipScrollTop)) {
        window.scrollTo({ top: 0, behavior: 'smooth' });
    }
}

/* ---------- "More ▾ > FAQ" now opens Contact Us and scrolls to its FAQ block ---------- */
function goToContactFAQ() {
    showPage('contact');
    // wait for the page-switch scroll-to-top + render, then scroll to the FAQ block
    setTimeout(() => {
        const faqSection = document.getElementById('faqSection');
        if (faqSection) faqSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 350);
}

/* ---------- GALLERY PAGE: filter tabs + click-to-enlarge lightbox ---------- */
function filterGallery(category, btnEl) {
    document.querySelectorAll('.gallery-filter-btn').forEach(b => b.classList.remove('active'));
    if (btnEl) btnEl.classList.add('active');

    const items = document.querySelectorAll('#galleryGrid .gallery-item');
    let visibleCount = 0;
    items.forEach(item => {
        const show = category === 'all' || item.dataset.category === category;
        item.style.display = show ? '' : 'none';
        if (show) visibleCount++;
    });

    const emptyMsg = document.getElementById('galleryEmptyMsg');
    if (emptyMsg) emptyMsg.style.display = visibleCount === 0 ? 'block' : 'none';
}

function openGalleryLightbox(itemEl) {
    const img = itemEl.querySelector('.gallery-photo');
    const caption = itemEl.querySelector('figcaption');
    const lightbox = document.getElementById('galleryLightbox');
    const lightboxImg = document.getElementById('galleryLightboxImg');
    const lightboxCaption = document.getElementById('galleryLightboxCaption');
    if (!img || !lightbox || !lightboxImg) return;

    lightboxImg.src = img.src;
    lightboxImg.alt = img.alt || '';
    lightboxCaption.textContent = caption ? caption.textContent : '';
    lightbox.classList.remove('logo-mode');
    lightbox.classList.add('open');
    document.body.style.overflow = 'hidden';
}

function openLogoLightbox() {
    const lightbox = document.getElementById('galleryLightbox');
    const lightboxImg = document.getElementById('galleryLightboxImg');
    const lightboxCaption = document.getElementById('galleryLightboxCaption');
    if (!lightbox || !lightboxImg) return;

    lightboxImg.src = 'images/logo.png';
    lightboxImg.alt = 'UMA Learning & Services — full logo';
    if (lightboxCaption) lightboxCaption.textContent = 'UMA Learning & Services';
    lightbox.classList.add('open', 'logo-mode');
    document.body.style.overflow = 'hidden';
}

function closeGalleryLightbox(e) {
    // Ignore clicks on the image itself (so you can't accidentally close by
    // clicking the photo), only close via the backdrop or the close button.
    if (e && e.target && e.target.id === 'galleryLightboxImg') return;
    const lightbox = document.getElementById('galleryLightbox');
    if (!lightbox) return;
    lightbox.classList.remove('open');
    document.body.style.overflow = '';
}

document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeGalleryLightbox();
});

function setActiveNav(name, view) {
    document.querySelectorAll('nav .nl').forEach(el => el.classList.remove('nav-active'));
    let sel;
    if (name === 'services') sel = 'nav .nl[data-page="services"][data-view="' + (view === 'academic' ? 'academic' : 'corporate') + '"]';
    else if (name === 'blogdetail') sel = 'nav .nl[data-page="blogs"]';
    else sel = 'nav .nl[data-page="' + name + '"]';
    const navLink = document.querySelector(sel);
    if (navLink) navLink.classList.add('nav-active');
}

function animatePageText(pageEl) {
    if (!pageEl) return;
    const targets = pageEl.querySelectorAll(
        '.badge, .section-title, .section-subtitle, .detail-title, .detail-desc, .detail-category, h2, h3'
    );
    targets.forEach((el, i) => {
        el.classList.remove('page-anim', 'delay-1', 'delay-2', 'delay-3');
        void el.offsetWidth; // force reflow so animation replays
        el.classList.add('page-anim');
        el.classList.add('delay-' + Math.min((i % 3) + 1, 3));
    });
}

function toggleMoreDropdown(e) {
    if (e) e.stopPropagation();
    const d = document.getElementById('moreDropdown');
    if (d) d.classList.toggle('open');
}
function closeMoreDropdown() {
    const d = document.getElementById('moreDropdown');
    if (d) d.classList.remove('open');
    if (typeof closeNavMenus === 'function') closeNavMenus();
}
document.addEventListener('click', (e) => {
    const dropdown = document.getElementById('moreDropdown');
    if (dropdown && !dropdown.contains(e.target)) dropdown.classList.remove('open');
});

/* ==================== GRACEFUL IMAGE FALLBACKS ====================
   If a photo file is missing (e.g. testimonial/review/student photos not
   yet uploaded to the images/ folder), show a polished branded placeholder
   instead of a broken-image icon. Once the real file is added at the same
   path, it will simply load normally — no code changes needed. */
(function(){
    const FALLBACK_SELECTORS = '.circle-avatar, .testimonial-image, .review-image, .logo-container img, .blog-card-cover, .blog-detail-cover, .gallery-photo';

    function makeFallbackSVG(label){
        const initial = (label || 'U').trim().charAt(0).toUpperCase() || 'U';
        const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200">
            <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stop-color="#0073e6"/><stop offset="100%" stop-color="#0c2340"/>
            </linearGradient></defs>
            <rect width="200" height="200" fill="url(#g)"/>
            <text x="50%" y="54%" font-family="Arial, sans-serif" font-size="86" font-weight="700"
                  fill="#ffffff" text-anchor="middle" dominant-baseline="middle">${initial}</text>
        </svg>`;
        return 'data:image/svg+xml;utf8,' + encodeURIComponent(svg);
    }

    function attachFallback(img){
        if (img.dataset.fallbackBound) return;
        img.dataset.fallbackBound = 'true';
        img.addEventListener('error', function(){
            if (img.dataset.fallbackApplied) return;
            img.dataset.fallbackApplied = 'true';
            img.src = makeFallbackSVG(img.getAttribute('alt'));
            img.classList.add('img-fallback-placeholder');
        });
        // If the browser already failed to load it before this script ran
        if (img.complete && img.naturalWidth === 0 && img.getAttribute('src')) {
            img.dispatchEvent(new Event('error'));
        }
    }

    document.addEventListener('DOMContentLoaded', () => {
        document.querySelectorAll(FALLBACK_SELECTORS).forEach(attachFallback);
    });
})();

function autoScrollTestimonials() {
  const container = document.querySelector('.testimonial-strip');
  if (!container) return;

  let paused = false;
  let resumeTimer = null;
  let slideTimer = null;

  function cardStep() {
    const card = container.querySelector('.testimonial-card');
    return card ? card.getBoundingClientRect().width + 20 : 300;
  }

  function advanceSlide() {
    if (paused) return;
    const maxScroll = container.scrollWidth - container.clientWidth;
    if (maxScroll <= 0) return;
    if (container.scrollLeft >= maxScroll - 5) {
      container.scrollTo({ left: 0, behavior: 'smooth' }); // loop back to the first card
    } else {
      container.scrollBy({ left: cardStep(), behavior: 'smooth' });
    }
  }

  function startAutoplay() {
    clearInterval(slideTimer);
    slideTimer = setInterval(advanceSlide, 5000); // slide to the next testimonial every 5s
  }
  startAutoplay();

  function pauseAutoplay(temporary) {
    paused = true;
    clearTimeout(resumeTimer);
    if (temporary) {
      resumeTimer = setTimeout(() => { paused = false; }, 5000); // resume ~5s after user stops interacting
    }
  }

  // Pause on hover (desktop) so people can actually read a quote
  container.addEventListener('mouseenter', () => pauseAutoplay(false));
  container.addEventListener('mouseleave', () => { paused = false; });

  // ---- Manual drag-to-slide (mouse) ----
  let isDown = false, startX = 0, startScroll = 0;
  container.addEventListener('mousedown', (e) => {
    isDown = true;
    container.classList.add('dragging');
    startX = e.pageX;
    startScroll = container.scrollLeft;
    pauseAutoplay(false);
  });
  window.addEventListener('mouseup', () => {
    isDown = false;
    container.classList.remove('dragging');
    pauseAutoplay(true);
  });
  window.addEventListener('mousemove', (e) => {
    if (!isDown) return;
    e.preventDefault();
    container.scrollLeft = startScroll - (e.pageX - startX);
  });

  // ---- Manual swipe-to-slide (touch) ----
  let touchStartX = 0, touchStartScroll = 0;
  container.addEventListener('touchstart', (e) => {
    touchStartX = e.touches[0].pageX;
    touchStartScroll = container.scrollLeft;
    pauseAutoplay(false);
  }, { passive: true });
  container.addEventListener('touchmove', (e) => {
    const delta = touchStartX - e.touches[0].pageX;
    container.scrollLeft = touchStartScroll + delta;
  }, { passive: true });
  container.addEventListener('touchend', () => pauseAutoplay(true));

  // ---- Arrow buttons ----
  const prevBtn = document.querySelector('.testimonial-arrow.prev');
  const nextBtn = document.querySelector('.testimonial-arrow.next');
  if (prevBtn) prevBtn.addEventListener('click', () => {
    const maxScroll = container.scrollWidth - container.clientWidth;
    if (container.scrollLeft <= 5) {
      container.scrollTo({ left: maxScroll, behavior: 'smooth' }); // loop to the last card
    } else {
      container.scrollBy({ left: -cardStep(), behavior: 'smooth' });
    }
    pauseAutoplay(true);
  });
  if (nextBtn) nextBtn.addEventListener('click', () => {
    const maxScroll = container.scrollWidth - container.clientWidth;
    if (container.scrollLeft >= maxScroll - 5) {
      container.scrollTo({ left: 0, behavior: 'smooth' }); // loop back to the first card
    } else {
      container.scrollBy({ left: cardStep(), behavior: 'smooth' });
    }
    pauseAutoplay(true);
  });
}

// Call this function after DOM loads
document.addEventListener('DOMContentLoaded', () => {
  autoScrollTestimonials();
});

/* ==========================================================
   AUTO-ROTATING HERO IMAGES (left = Corporate, right = Academy)
   Just add/replace file paths in these two arrays with your own
   images placed in the /images folder — the rest is automatic.
   ========================================================== */
const HERO_IMAGES = {
    left: [
        'images/herramientas-de-big-data.jpg',
        'images/corporate-office-team.jpg',
        'images/automation-dashboard.jpg',
        'images/business-consulting.jpg'
    ],
    right: [
        'images/students-learning.jpg',
        'images/classroom-training.jpg',
        'images/skills-workshop.jpg',
        'images/graduation-success.jpg'
    ]
};

function initHeroRotator(sectionId, dotsId, images) {
    const section = document.getElementById(sectionId);
    const dotsWrap = document.getElementById(dotsId);
    // dots wrapper is commented out in index.html; without it the rotator used to crash on load
    if (!section || !dotsWrap || !images.length) return;

    const layers = section.querySelectorAll('.hero-bg-layer');
    let current = 0;

    // build dots
    dotsWrap.innerHTML = '';
    images.forEach((_, i) => {
        const dot = document.createElement('span');
        if (i === 0) dot.classList.add('active');
        dotsWrap.appendChild(dot);
    });

    // preload
    images.forEach(src => { const img = new Image(); img.src = src; });

    setInterval(() => {
        const next = (current + 1) % images.length;
        const activeLayer = section.querySelector('.hero-bg-layer.active');
        const idleLayer = Array.from(layers).find(l => l !== activeLayer);

        idleLayer.style.backgroundImage = `url('${images[next]}')`;
        idleLayer.classList.add('active');
        activeLayer.classList.remove('active');

        dotsWrap.querySelectorAll('span').forEach((d, i) => d.classList.toggle('active', i === next));
        current = next;
    }, 5000);
}

document.addEventListener('DOMContentLoaded', () => {
    initHeroRotator('leftHeroSection', 'leftHeroDots', HERO_IMAGES.left);
    initHeroRotator('rightHeroSection', 'rightHeroDots', HERO_IMAGES.right);
});



function scrollToSectionMiddle(id){
    const el = document.getElementById(id);

    const rect = el.getBoundingClientRect();
    const scrollTop = window.pageYOffset || document.documentElement.scrollTop;

    // middle position of the section
    const middle = scrollTop + rect.top - (window.innerHeight / 2) + (rect.height / 2);

    window.scrollTo({
        top: middle,
        behavior: "smooth"
    });
}


/* showPage is defined once, above — this duplicate definition was silently
   overriding the real one (with nav highlighting + animations) and was also
   looking up raw ids instead of "page-" ids, which is why the FAQ link and
   other nav links were misbehaving. Removed. See goToContactFAQ() below for
   how "FAQ" now correctly opens Contact Us and scrolls to its FAQ section. */
/* =====================================================================
   NEW FEATURES — added per client requests
   ===================================================================== */

/* ---------- Story / testimonial pinned-scroll section ---------- */
function initStoryScroll() {
    const wrapper = document.getElementById('storySection');
    if (!wrapper) return;
    const cards = wrapper.querySelectorAll('.story-card');
    const dotsWrap = document.getElementById('storyDots');
    const count = cards.length;

    dotsWrap.innerHTML = '';
    cards.forEach((_, i) => {
        const dot = document.createElement('span');
        dot.classList.add('story-dot');
        if (i === 0) dot.classList.add('active');
        dotsWrap.appendChild(dot);
    });
    const dots = dotsWrap.querySelectorAll('.story-dot');

    function update() {
        // Pick whichever card's center sits closest to the viewport's center.
        // (Using the wrapper's total scroll distance to derive an index breaks
        // on desktop, where story-left is sticky and the section's scrollable
        // range can be much smaller than the viewport — small mouse-wheel
        // deltas then swing the ratio past several cards at once, so the
        // active card jumps around instead of advancing in order. Measuring
        // each card directly is resolution-independent and always correct,
        // on both mobile and desktop.)
        const viewportCenter = window.innerHeight / 2;
        let closestIndex = 0;
        let closestDistance = Infinity;

        cards.forEach((card, i) => {
            const rect = card.getBoundingClientRect();
            const cardCenter = rect.top + rect.height / 2;
            const distance = Math.abs(cardCenter - viewportCenter);
            if (distance < closestDistance) {
                closestDistance = distance;
                closestIndex = i;
            }
        });

        cards.forEach((card, i) => card.classList.toggle('active', i === closestIndex));
        dots.forEach((dot, i) => dot.classList.toggle('active', i === closestIndex));
    }

    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    update();
}
document.addEventListener('DOMContentLoaded', initStoryScroll);

/* ---------- Generic reusable scroll-pin utility ----------
   Usage: wrap a section in <div class="scroll-pin-wrapper" id="myPin">
   with panels inside carrying class="scroll-pin-panel", then call
   initScrollPin('myPin'). Kept generic/opt-in so it can be applied to
   any future section without hijacking scroll everywhere on the site. */
function initScrollPin(wrapperId) {
    const wrapper = document.getElementById(wrapperId);
    if (!wrapper) return;
    const panels = wrapper.querySelectorAll('.scroll-pin-panel');
    const count = panels.length;
    if (!count) return;

    function update() {
        const rect = wrapper.getBoundingClientRect();
        const wrapperHeight = wrapper.offsetHeight;
        const viewportHeight = window.innerHeight;
        const scrolled = -rect.top;
        const scrollableDistance = wrapperHeight - viewportHeight;
        let progress = scrollableDistance > 0 ? scrolled / scrollableDistance : 0;
        progress = Math.max(0, Math.min(1, progress));
        let index = Math.min(count - 1, Math.max(0, Math.floor(progress * count)));
        panels.forEach((panel, i) => panel.classList.toggle('active', i === index));
    }
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    update();
}

/* ============================================================================
   GOOGLE SHEET BACKEND SETUP — READ THIS FIRST
   ----------------------------------------------------------------------------
   This powers real Student Admissions + Login + Dashboard using your Google
   Sheet as the database:
   https://docs.google.com/spreadsheets/d/1v5YnBFr_EBl7PpnPR6AzFr_2etNFTIcPHWAo71izWkM/edit?gid=0

   A browser can't write to a Google Sheet directly — it needs a small bridge
   script in between. Google Apps Script (free, built into every Sheet) is
   that bridge. Setup takes about 5 minutes:

   1. In that Sheet, put this exact header row in row 1 (tab "Sheet1"):
        A: Mobile | B: Name | C: Email | D: Password | E: Course | F: Progress | G: Status | H: CreatedAt | I: Fee | J: FeePaid | K: Duration | L: DOB | M: UniqueID
      (Columns K: Duration, L: DOB, and M: UniqueID were added for the
      "Course Duration" / "Date of Birth" fields and the new shared reference
      ID scheme — once you share/paste your Code.gs I'll wire them in so
      they're actually read/written, not just sent from the form. For
      UniqueID specifically: the frontend already generates and sends one
      (see generateUniqueId() near the top of this file) as `uniqueId` on
      every register/enquiry call — Code.gs just needs to save whatever
      value arrives in that field into this column, not generate its own,
      so the ID shown on screen matches the ID in the Sheet.)
      (Enquiry form submissions are saved automatically into a second tab
      called "Enquiries" — no setup needed for that one, the backend script
      creates it the first time it's needed. For the new "Pending Enquiries"
      staff tab to work, that tab needs a Status column and a UniqueID column:
        A: Timestamp | B: Name | C: Phone | D: Email | E: Type | F: Service | G: Message | H: Status | I: UniqueID
      and the backend needs two more actions, 'listEnquiries' and
      'updateEnquiry' — same shape as the existing 'list'/'update' actions
      for students, just against the Enquiries tab. I'll add these to your
      Code.gs once you share it, or write a fresh one with all of this
      included if you'd rather I start from scratch.)

   2. Go to Extensions -> Apps Script. Delete any starter code, paste in the
      Code.gs script provided alongside this file (see "admission-sheet-backend.gs"
      in your download), then click Save.

   3. Click Deploy -> New deployment -> gear icon -> "Web app".
        - Execute as: Me
        - Who has access: Anyone
      Click Deploy, authorize the permissions it asks for, then copy the
      "Web app URL" it gives you (ends in /exec).

   4. Paste that URL into SHEET_API_URL below, replacing the placeholder.

   Until you do this, the site automatically falls back to a local demo
   student so Student Login still works for testing (Name: Demo Student /
   Phone: 9999999999).

   Student login model: at admission, the student's Full Name becomes their
   login ID and their Phone Number doubles as their password — there's no
   separate password to set or remember. (Phone numbers are checked for
   uniqueness at registration, so this stays unambiguous even if two
   students happen to share a name.)

   Security note: the phone-as-password value is stored in plain text in the Sheet.
   Staff login is checked on the server (admin-auth.js). Students should be moved to a
   separate password or OTP in the Apps Script backend.
   ============================================================================ */
const SHEET_API_URL = "https://script.google.com/macros/s/AKfycbw9C-UJLLXKdgCCcvBTW1nHr-MKG-9JyJ0oVrXeIL5ftKHgs-tN7-i6r4JtWuJ72qSk/exec";

// Staff login is checked on the server only (see admin-auth.js). No username or password lives in this file.

// Escape any text that came from a form or the Sheet before it goes into innerHTML.
function escHtml(v) {
    return String(v == null ? '' : v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}
// Same, for a value placed inside a quoted JS string in an inline onclick="...('HERE')" attribute.
function escJsArg(v) {
    return escHtml(String(v == null ? '' : v).replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/[\r\n]+/g, ' '));
}

const sheetBackendReady = SHEET_API_URL && SHEET_API_URL !== "PASTE_YOUR_APPS_SCRIPT_WEB_APP_URL_HERE";

// Apps Script Web Apps don't send CORS headers for JSON requests, but a
// text/plain POST body avoids the browser's CORS preflight entirely, which
// is why every call below uses this content-type even though the body is JSON.
async function callSheetBackend(payload) {
    const res = await fetch(SHEET_API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify(payload)
    });
    return res.json();
}

/* ---------- DEMO FALLBACK (used only while the Sheet backend isn't connected) ----------
   No real backend — data lives in this array only, purely so you can test the
   Login -> Dashboard -> Certificate flow before Apps Script is wired up.
   Demo login — Name: Demo Student / Phone (password): 9999999999 */

/* ---------- STUDENT LOGIN OVERLAY ---------- */
function openStudentLogin() {
    document.getElementById('studentLoginOverlay').classList.add('active');
    let saved = localStorage.getItem('umaLoggedInStudent');
    const savedAt = Number(localStorage.getItem('umaLoggedInStudentAt') || 0);
    if (saved && (!savedAt || Date.now() - savedAt > 7 * 24 * 3600 * 1000)) { // sessions last 7 days
        localStorage.removeItem('umaLoggedInStudent'); localStorage.removeItem('umaLoggedInStudentAt'); saved = null;
    }
    if (saved) {
        renderStudentDashboard(JSON.parse(saved));
    } else {
        document.getElementById('slLoginForm').style.display = 'block';
        document.getElementById('slDashboard').classList.remove('show');
    }
}
function closeStudentLogin() {
    document.getElementById('studentLoginOverlay').classList.remove('active');
}
function closeStudentLoginOnOverlay(e) {
    if (e.target.id === 'studentLoginOverlay') closeStudentLogin();
}

async function studentLoginSubmit() {
    const idVal = document.getElementById('slIdentifier').value.trim().toLowerCase();
    const pwVal = document.getElementById('slPassword').value.trim();
    const errorEl = document.getElementById('slError');
    const loadingHint = document.getElementById('slLoadingHint');
    const btn = document.getElementById('slLoginBtn');
    const fail = msg => { errorEl.textContent = msg; errorEl.classList.add('show'); };
    errorEl.classList.remove('show');

    if (!idVal || !pwVal) { fail('Please enter your full name and phone number.'); return; }
    if (!sheetBackendReady) { fail('Login is not available right now. Please contact the centre.'); return; }

    // instant feedback: Apps Script can take a few seconds to answer
    if (btn) { btn.disabled = true; btn.textContent = 'Logging in…'; }
    loadingHint.style.display = 'block';
    let match = null, errMsg = '';
    try {
        const result = await callSheetBackend({ action: 'login', identifier: idVal, password: pwVal });
        if (result && result.success) match = result.student;
        else errMsg = (result && result.error) || '';
    } catch (e) {
        console.error('Sheet backend login failed:', e);
        errMsg = 'Could not reach the server. Please check your internet and try again.';
    }
    loadingHint.style.display = 'none';
    if (btn) { btn.disabled = false; btn.textContent = 'Login'; }

    if (!match) { fail(errMsg || 'Incorrect Name/Phone Number. Please try again.'); return; }
    localStorage.setItem('umaLoggedInStudent', JSON.stringify(match));
    localStorage.setItem('umaLoggedInStudentAt', String(Date.now()));
    renderStudentDashboard(match);
}
// Enter key submits the student login
document.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' && e.target && (e.target.id === 'slIdentifier' || e.target.id === 'slPassword')) {
        e.preventDefault(); studentLoginSubmit();
    }
});

function slShowTab(tab) {
    const forms = { login: 'slLoginForm', verify: 'slVerifyForm', pay: 'slPayForm' };
    const tabs = { login: 'slTabLogin', verify: 'slTabVerify', pay: 'slTabPay' };
    if (!forms[tab]) tab = 'login';
    Object.keys(forms).forEach(k => {
        const f = document.getElementById(forms[k]), t = document.getElementById(tabs[k]);
        if (f) f.style.display = k === tab ? 'block' : 'none';
        if (t) t.classList.toggle('active', k === tab);
    });
    const inp = document.getElementById(tab === 'verify' ? 'slVerifyInput' : tab === 'login' ? 'slIdentifier' : '');
    if (inp) setTimeout(() => inp.focus(), 50);
}

function renderStudentDashboard(student) {
    const tabsEl = document.getElementById('slTabs'), vForm = document.getElementById('slVerifyForm'), pForm = document.getElementById('slPayForm');
    if (tabsEl) tabsEl.style.display = 'none';
    if (vForm) vForm.style.display = 'none';
    if (pForm) pForm.style.display = 'none';
    document.getElementById('slLoginForm').style.display = 'none';
    document.getElementById('slDashboard').classList.add('show');
    document.getElementById('slStudentName').textContent = student.name;
    window._slStudent = student; // kept so the certificate can use father name, DOB, roll no. already sent at login

    const refIdEl = document.getElementById('slStudentRefId');
    if (refIdEl) {
        if (student.uniqueId) {
            refIdEl.textContent = `Your Student Reference ID: ${student.uniqueId}`;
            refIdEl.style.display = 'block';
        } else {
            refIdEl.style.display = 'none';
        }
    }

    const listEl = document.getElementById('slCoursesList');
    listEl.innerHTML = student.courses.map(c => {
        (window._receiptData = window._receiptData || {})[c.rowIndex] = { s: student, c: c };
        const hasFee = typeof c.fee === 'number' && c.fee > 0;
        const due = hasFee ? Math.max(0, (c.fee || 0) - (c.feePaid || 0)) : 0;
        const feeHtml = hasFee ? `
            <div style="display:flex; gap:16px; flex-wrap:wrap; margin:8px 0; font-size:0.8rem; color:#486581;">
                <span>Total Fee: <strong style="color:#0c2340;">₹${c.fee}</strong></span>
                <span>Paid: <strong style="color:#1f7a37;">₹${c.feePaid || 0}</strong></span>
                <span>Due: <strong style="color:${due > 0 ? '#e5484d' : '#1f7a37'};">₹${due}</strong></span>
            </div>` : '';
        const durationText = c.duration || COURSE_DURATIONS[c.name] || '';
        const enrolledDateText = formatDate(c.enrolledDate);
        return `
        <div class="sl-course-card">
            <h4>${escHtml(c.name)}</h4>
            <span class="sl-status-badge ${c.status === 'completed' ? 'completed' : 'progress'}">
                ${c.status === 'completed' ? 'Completed' : 'In Progress'}
            </span>
            ${durationText ? `<span style="font-size:0.78rem; color:#0073e6; font-weight:700; display:block; margin-top:4px;">⏱ Duration: ${durationText}</span>` : ''}
            ${enrolledDateText ? `<span style="font-size:0.78rem; color:#627d98; display:block; margin-top:2px;">📅 Enrolled: ${enrolledDateText}</span>` : ''}
            <div class="sl-progress-bar"><div class="sl-progress-fill" style="width:${c.progress}%;"></div></div>
            <span style="font-size:0.8rem; color:#627d98;">${c.progress}% complete</span>
            ${c.status === 'completed' && gradeDisplayText(c.grade) ? `<span style="font-size:0.8rem; color:#1f7a37; font-weight:700; display:block; margin-top:4px;">🏅 Grade: ${escHtml(gradeDisplayText(c.grade))}</span>` : ''}
            ${feeHtml}
            ${(c.payments && c.payments.length) ? `<details style="margin:6px 0; font-size:0.8rem;"><summary style="cursor:pointer; color:#0073e6; font-weight:700;">🧾 Payment receipts (${c.payments.length})</summary>${c.payments.map((p, i) => `<div style="display:flex; justify-content:space-between; align-items:center; gap:8px; padding:5px 0; border-bottom:1px solid #eef2f6;"><span>${p.timestamp ? formatDate(p.timestamp) : 'Earlier payment'}${p.mode ? ' · ' + escHtml(p.mode) : ''} · <strong>₹${p.amount}</strong></span><button type="button" class="sl-cert-btn" style="padding:2px 10px; font-size:0.72rem;" onclick="openReceipt(${c.rowIndex}, ${i})">View / Share</button></div>`).join('')}</details>` : ''}
            ${c.status === 'completed' ? `<button class="sl-cert-btn" onclick="viewCertificate('${escJsArg(student.name)}', '${escJsArg(c.name)}', '${escJsArg(student.uniqueId || '')}', '${escJsArg(c.rowIndex != null ? c.rowIndex : '')}', '${escJsArg(durationText)}')">View Certificate</button>` : ''}
        </div>
    `;
    }).join('');
}
function studentLogout() {
    localStorage.removeItem('umaLoggedInStudent');
    localStorage.removeItem('umaLoggedInStudentAt');
    document.getElementById('slIdentifier').value = '';
    document.getElementById('slPassword').value = '';
    const tabsEl = document.getElementById('slTabs'); if (tabsEl) tabsEl.style.display = '';
    slShowTab('login');
    document.getElementById('slDashboard').classList.remove('show');
}

/* ---------- NEW ADMISSION / REGISTRATION ----------
   Admissions are staff-only now — this form only opens from inside the
   authenticated Staff Panel (see the "+ New Admission" button in
   adminDashboard). If it's somehow triggered without an admin session
   (isAdminAuthenticated below), it sends the person to Staff Login instead
   of letting them register anyone. */
function openAdmission() {
    if (!isAdminAuthenticated) {
        openAdmin();
        return;
    }
    closeStudentLogin();
    document.getElementById('admissionOverlay').classList.add('active');
    document.getElementById('admissionForm').style.display = 'block';
    document.getElementById('admSuccess').style.display = 'none';
    document.getElementById('admLoadingHint').style.display = 'none';
    document.getElementById('admError').classList.remove('show');
    resetAdmissionForm();
}
function closeAdmission() {
    document.getElementById('admissionOverlay').classList.remove('active');
}
function closeAdmissionOnOverlay(e) {
    if (e.target.id === 'admissionOverlay') closeAdmission();
}

/* Auto-fills the Duration field from COURSE_DURATIONS the moment staff pick
   a course in the New Admission form. Staff can still type over it (e.g. a
   student joining a fast-track or extended batch) — this only sets a
   starting value, it never overwrites something already typed in. */
function autofillAdmissionDuration() {
    const courseEl = document.getElementById('admCourse');
    const durationEl = document.getElementById('admDuration');
    if (!courseEl || !durationEl) return;
    const known = COURSE_DURATIONS[courseEl.value];
    if (known && !durationEl.value.trim()) durationEl.value = known;
}

async function submitAdmission() {
    const name = document.getElementById('admName').value.trim();
    const mobile = document.getElementById('admMobile').value.trim();
    const dob = document.getElementById('admDob').value; // yyyy-mm-dd, or '' if left blank
    const email = document.getElementById('admEmail').value.trim().toLowerCase();
    const fatherEl = document.getElementById('admFather');
    const fatherName = fatherEl ? fatherEl.value.trim() : '';
    const course = document.getElementById('admCourse').value;
    // Password isn't collected separately anymore — the student's phone
    // number doubles as their login password (see the note under the form).
    const password = mobile;
    const feeEl = document.getElementById('admFee');
    const fee = feeEl ? (parseFloat(feeEl.value) || 0) : 0;
    const durationEl = document.getElementById('admDuration');
    const duration = durationEl ? durationEl.value.trim() || (COURSE_DURATIONS[course] || '') : (COURSE_DURATIONS[course] || '');
    const uniqueId = generateUniqueId('STU');
    const errorEl = document.getElementById('admError');
    const loadingHint = document.getElementById('admLoadingHint');

    const mobileValid = /^[0-9]{10}$/.test(mobile);
    if (!name || !mobileValid || !course) {
        errorEl.textContent = 'Please check: full name, a valid 10-digit mobile number, and a selected course.';
        errorEl.classList.add('show');
        return;
    }

    if (!sheetBackendReady) {
        errorEl.textContent = 'The Sheet backend isn\u2019t connected yet \u2014 check the Apps Script Web App URL in script.js.';
        errorEl.classList.add('show');
        return;
    }

    errorEl.classList.remove('show');
    loadingHint.style.display = 'block';
    try {
        const result = await callSheetBackend({ action: 'register', name, mobile, email, fatherName, course, password, fee, duration, dob, uniqueId });
        loadingHint.style.display = 'none';
        if (!result.success) {
            errorEl.textContent = result.error || 'This mobile number may already be registered.';
            errorEl.classList.add('show');
            return;
        }
        // Prefer the ID the backend actually stored (result.uniqueId) in case
        // Code.gs ever generates its own instead of echoing this one back —
        // falls back to the client-generated one so it still shows something
        // even before that backend action exists.
        const finalId = result.uniqueId || uniqueId;
        const admSuccessEl = document.getElementById('admSuccess');
        if (admSuccessEl) {
            admSuccessEl.innerHTML = `✅ Admission received! Student Reference ID: <strong>${finalId}</strong>${result.rollNo ? ` · Roll No: <strong>${result.rollNo}</strong>` : ''}${result.certNo ? ` · Certificate No: <strong>${result.certNo}</strong>` : ''} — save it for any queries.`;
            admSuccessEl.style.display = 'block';
        }
        // The form used to get hidden here and replaced with just the
        // success message — meaning staff had to close this panel and click
        // "+ New Admission" again for every single student. Now it just
        // clears itself and stays open/ready for the next one instead.
        resetAdmissionForm();
        if (isAdminAuthenticated) loadAdminStudents();
    } catch (e) {
        console.error('Admission save failed:', e);
        loadingHint.style.display = 'none';
        errorEl.textContent = 'Something went wrong saving this admission. Please try again.';
        errorEl.classList.add('show');
    }
}

/* Clears every admission field so the form is ready for the next student
   without closing/reopening the panel. Called after a successful submit,
   and also from openAdmission() so reopening the panel never shows a stale
   previous entry. */
function resetAdmissionForm() {
    ['admName', 'admMobile', 'admFather', 'admDob', 'admEmail', 'admFee', 'admDuration'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.value = '';
    });
    const courseEl = document.getElementById('admCourse');
    if (courseEl) courseEl.selectedIndex = 0;
}

/* ---------- STAFF / ADMIN PANEL ----------
   Lets staff mark a student's course progress and completion status, which is
   what makes "View Certificate" appear on the student's dashboard.
   See the security note in GOOGLE SHEET BACKEND SETUP above — this password
   only hides the panel from casual visitors, it is not real authentication. */
let isAdminAuthenticated = false;
let adminStudentsLoaded = false;
let adminEnquiriesLoaded = false;
let adminInvoicesLoaded = false;

function openAdmin() {
    document.getElementById('adminOverlay').classList.add('active');
    if (isAdminAuthenticated) {
        document.getElementById('adminLoginForm').style.display = 'none';
        document.getElementById('adminDashboard').classList.add('show');
        switchAdminTab('students');
        // Load enquiries eagerly too (not just on tab click) so the pending-
        // count badge on the Enquiries tab button is accurate even before
        // it's clicked — but only if we don't already have it cached from
        // earlier in this session, so reopening the panel stays instant.
        if (!adminEnquiriesLoaded) loadAdminEnquiries();
    } else {
        document.getElementById('adminLoginForm').style.display = 'block';
        document.getElementById('adminDashboard').classList.remove('show');
        document.getElementById('adminError').classList.remove('show');
    }
}
function closeAdmin() {
    document.getElementById('adminOverlay').classList.remove('active');
}
function closeAdminOnOverlay(e) {
    if (e.target.id === 'adminOverlay') closeAdmin();
}
function adminLoginSubmit() {
    // Real staff login is handled on the server by admin-auth.js. If that file did not load,
    // never log anyone in from here.
    const errorEl = document.getElementById('adminError');
    errorEl.textContent = 'Staff login is unavailable right now. Please refresh the page and try again.';
    errorEl.classList.add('show');
}
function adminLogout() {
    isAdminAuthenticated = false;
    document.getElementById('adminUsername').value = '';
    document.getElementById('adminPassword').value = '';
    closeAdmin();
    document.getElementById('adminLoginForm').style.display = 'block';
    document.getElementById('adminDashboard').classList.remove('show');
}

let adminCertMap = {};
async function loadAdminStudents() {
    adminStudentsLoaded = true;
    const listEl = document.getElementById('adminStudentsList');
    const emptyHint = document.getElementById('adminEmptyHint');
    if (!sheetBackendReady) {
        adminStudentsLoaded = false; // backend wasn't ready — allow retrying later
        listEl.innerHTML = '';
        emptyHint.style.display = 'block';
        emptyHint.textContent = 'The Sheet backend isn\u2019t connected yet \u2014 see the GOOGLE SHEET BACKEND SETUP note at the top of script.js.';
        return;
    }
    listEl.innerHTML = '<p class="sl-hint">Loading students…</p>';
    try {
        const result = await callSheetBackend({ action: 'list' });
        if (!result.success || !result.students || result.students.length === 0) {
            listEl.innerHTML = '';
            emptyHint.style.display = 'block';
            emptyHint.textContent = !result.success ? ('Could not load students: ' + (result.error || 'unknown error')) : 'No students registered yet \u2014 once someone submits the Admission form, they\u2019ll appear here.';
            return;
        }
        emptyHint.style.display = 'none';

        // Flatten every (student, course) pair into its own row so a single
        // student with one completed + one in-progress course shows up in
        // BOTH buckets below, instead of the whole student card being forced
        // into just one group. Each row still carries the student's date
        // (from their uniqueId) so both buckets can sort newest -> oldest.
        const rows = [];
        result.students.forEach(s => {
            (s.courses || []).forEach(c => {
                rows.push({ student: s, course: c, ts: dateFromUniqueId(s.uniqueId) });
            });
        });
        rows.sort((a, b) => b.ts - a.ts);

        const renderRow = r => {
            const s = r.student, c = r.course;
            const admissionDateText = formatDate(s.admissionDate) || formatDate(dateFromUniqueId(s.uniqueId) || null);
            const enrolledDateText = formatDate(c.enrolledDate);
            const dobText = formatDate(s.dob); // was showing the raw ISO string before (e.g. 2000-04-04T18:30:00.000Z)
            const balance = Math.max(0, (c.fee || 0) - (c.feePaid || 0));
            (window._receiptData = window._receiptData || {})[c.rowIndex] = { s: s, c: c };
            const payments = c.payments || [];
            const paymentsHtml = payments.length
                ? `<div class="payment-history">
                        ${payments.map((p, i) => `
                            <div class="payment-history-row">
                                <span>${p.timestamp ? formatDate(p.timestamp) : 'Earlier payment'}${p.mode ? ' · ' + escHtml(p.mode) : ''}</span>
                                <span>₹${p.amount} <button type="button" class="sl-cert-btn" style="padding:2px 8px; font-size:0.7rem; margin-left:6px;" onclick="openReceipt(${c.rowIndex}, ${i})">🧾 Receipt</button></span>
                            </div>`).join('')}
                   </div>`
                : `<p class="sl-hint" style="margin:6px 0;">No payments received yet.</p>`;
            return `
                <div class="sl-course-card admin-student-row">
                    <h4>${escHtml(s.name)} <span style="font-weight:400; color:#627d98; font-size:0.82rem;">(${escHtml(s.mobile)}${s.email ? ' · ' + escHtml(s.email) : ''}${dobText ? ' · DOB: ' + dobText : ''})</span></h4>
                    ${s.uniqueId ? `<span class="admin-ref-id">ID: ${escHtml(s.uniqueId)}</span>` : ''}
                    ${admissionDateText ? `<span style="font-size:0.75rem; color:#627d98; display:block; margin-top:2px;">📅 First Admission: ${admissionDateText}</span>` : ''}
                    <div style="margin:10px 0; padding:10px; background:#fff; border:1px solid #e4e7eb; border-radius:6px;">
                        <strong style="font-size:0.88rem; color:#0c2340;">${escHtml(c.name)}</strong>
                        <span style="font-size:0.75rem; color:#0073e6; font-weight:700; margin-left:8px;">⏱ ${c.duration || COURSE_DURATIONS[c.name] || 'Not set'}</span>
                        ${enrolledDateText ? `<span style="font-size:0.75rem; color:#627d98; margin-left:8px;">📅 Enrolled: ${enrolledDateText}</span>` : ''}<br>
                        <label style="font-size:0.75rem;">Progress %</label>
                        <input type="number" min="0" max="100" value="${c.progress}" id="prog-row-${c.rowIndex}" style="width:70px; margin-left:6px; padding:4px 6px;">
                        <label style="font-size:0.75rem; margin-left:10px;">Status</label>
                        <select id="status-row-${c.rowIndex}" style="margin-left:6px; padding:4px 6px;">
                            <option value="progress" ${c.status !== 'completed' ? 'selected' : ''}>In Progress</option>
                            <option value="completed" ${c.status === 'completed' ? 'selected' : ''}>Completed</option>
                        </select>
                        <br>
                        <label style="font-size:0.75rem; margin-top:6px; display:inline-block;">Total Fee ₹</label>
                        <input type="number" min="0" value="${c.fee || 0}" id="fee-row-${c.rowIndex}" style="width:90px; margin-left:6px; padding:4px 6px;">
                        <br>
                        <label style="font-size:0.75rem; margin-top:6px; display:inline-block;">Certificate No.</label>
                        <input type="text" maxlength="40" id="cert-row-${c.rowIndex}" value="${escHtml(c.certNo || ('UMA-' + String(c.rowIndex).padStart(5, '0')))}" style="width:150px; margin-left:6px; padding:4px 6px;" title="Used when status is Completed. Default = sheet row number; type your own number if you prefer.">
                        <span style="font-size:0.7rem; color:#8798ab;">(auto-generated; you can change it)</span>
                        <br>
                        <label style="font-size:0.75rem; margin-top:6px; display:inline-block;">Grade</label>
                        <select id="grade-row-${c.rowIndex}" style="margin-left:6px; padding:4px 6px;" title="Pick the grade after you have taken the exam. It is printed on the certificate with its percentage range.">
                            <option value="">— Not graded —</option>
                            ${GRADE_SCALE.map(x => `<option value="${x.grade}" ${String(c.grade || '') === x.grade ? 'selected' : ''}>${x.grade} (${gradeRangeText(x)}) ${x.label}</option>`).join('')}
                        </select>
                        ${(c.rollNo || c.regdNo) ? `<span style="font-size:0.72rem; color:#486581; display:block; margin-top:4px;">${c.rollNo ? 'Roll No: <strong>' + escHtml(c.rollNo) + '</strong>' : ''}${c.rollNo && c.regdNo ? ' · ' : ''}${c.regdNo ? 'Regd. No: <strong>' + escHtml(c.regdNo) + '</strong>' : ''}${s.fatherName ? ' · Father: <strong>' + s.fatherName + '</strong>' : ''}</span>` : ''}
                        <br>
                        <button class="sl-cert-btn" style="margin-top:6px;" onclick="saveAdminCourseRow(${c.rowIndex})">Save Progress / Status / Fee</button>
                        ${c.status === 'completed' ? `<button class="sl-cert-btn" style="margin-top:6px; margin-left:6px;" onclick="viewCertificate('${escJsArg(s.name)}', '${escJsArg(c.name)}', '${escJsArg(s.uniqueId || '')}', '${escJsArg(c.rowIndex)}', '${escJsArg(c.duration || COURSE_DURATIONS[c.name] || '')}', '${escJsArg(s.mobile || '')}')">🎓 View / Share Certificate</button>` : ''}

                        <div style="margin-top:12px; padding-top:10px; border-top:1px dashed #d3e0ec;">
                            <div style="display:flex; gap:16px; flex-wrap:wrap; margin-bottom:6px; font-size:0.82rem; color:#486581;">
                                <span>Received: <strong style="color:#1f7a37;">₹${c.feePaid || 0}</strong></span>
                                <span>Balance: <strong style="color:${balance > 0 ? '#e5484d' : '#1f7a37'};">₹${balance}</strong></span>
                            </div>
                            <label style="font-size:0.75rem; color:#627d98; display:block;">Payment History</label>
                            ${paymentsHtml}
                            <label style="font-size:0.75rem;">Add Payment ₹</label>
                            <input type="number" min="0" placeholder="e.g. 25000" id="newpay-row-${c.rowIndex}" style="width:110px; margin-left:6px; padding:4px 6px;">
                            <select id="paymode-row-${c.rowIndex}" style="margin-left:6px; padding:4px 6px;" title="How the student paid (printed on the receipt)"><option>Cash</option><option>UPI</option><option>Bank Transfer</option><option>Card</option><option>Cheque</option><option>Other</option></select>
                            <button class="sl-cert-btn" style="margin-top:6px; margin-left:8px;" onclick="addStudentPayment(${c.rowIndex})">+ Add Payment</button>
                        </div>
                    </div>
                </div>
            `;
        };

        const progressRows = rows.filter(r => r.course.status !== 'completed');
        const completedRows = rows.filter(r => r.course.status === 'completed');

        const section = (label, icon, list) => `
            <div class="admin-status-section">
                <h4 class="admin-status-heading">${icon} ${label} <span class="admin-tab-count" style="display:inline-flex;">${list.length}</span></h4>
                ${list.length
                    ? list.map(renderRow).join('')
                    : `<p class="sl-hint">Nothing here right now.</p>`}
            </div>
        `;

        listEl.innerHTML = section('In Progress', '🟡', progressRows) + section('Completed', '✅', completedRows);
    } catch (e) {
        console.error('Loading admin student list failed:', e);
        adminStudentsLoaded = false; // allow retry on next tab click / refresh
        listEl.innerHTML = '<p class="sl-hint">Could not load students — check the Apps Script Web App URL in script.js and that it\u2019s deployed with "Anyone" access.</p>';
    }
}

async function saveAdminCourseRow(rowIndex) {
    const progress = parseInt(document.getElementById(`prog-row-${rowIndex}`).value, 10) || 0;
    const status = document.getElementById(`status-row-${rowIndex}`).value;
    const feeEl = document.getElementById(`fee-row-${rowIndex}`);
    const fee = feeEl ? (parseFloat(feeEl.value) || 0) : 0;
    try {
        // Fee paid-so-far is no longer sent here — it's tracked as its own
        // payment ledger now (see addStudentPayment below), so this call
        // only ever touches Progress / Status / the Total Fee target.
        const result = await callSheetBackend({ action: 'update', rowIndex, progress, status, fee });
        if (result.success) {
            const certEl = document.getElementById(`cert-row-${rowIndex}`);
            if (status === 'completed' && certEl && certEl.value.trim()) {
                try {
                    const cr = await callSheetBackend({ action: 'setCertificate', rowIndex, certNo: certEl.value.trim() });
                    if (cr && cr.success === false && cr.error && !/Unknown action/i.test(cr.error)) showToast(cr.error);
                } catch (e) { /* certificate add-on not installed yet — row-number default still works */ }
            }
            const gEl = document.getElementById(`grade-row-${rowIndex}`);
            if (gEl) {
                try {
                    const gr = await callSheetBackend({ action: 'setGrade', rowIndex, grade: gEl.value });
                    if (gr && gr.success === false) showToast(/Unknown action/i.test(gr.error || '') ? 'Grade not saved: add setGrade to Code.gs (see instructions).' : (gr.error || 'Grade could not be saved.'));
                } catch (e) { showToast('Grade could not be saved — check your connection.'); }
            }
            loadAdminStudents();
        } else {
            showToast('Could not save — please try again.');
        }
    } catch (e) {
        console.error('Saving student update failed:', e);
        showToast('Could not save — check the Apps Script Web App URL in script.js is correct and deployed.');
    }
}

/* Records a single fee payment with today's date, on top of whatever has
   already been paid — instead of overwriting one "total paid" number. Lets
   staff enter each installment (e.g. 25000, then 32000, then 2000) as its
   own dated line, and the student's total received / balance due is always
   the sum of all of them. */
async function addStudentPayment(rowIndex) {
    const amountEl = document.getElementById(`newpay-row-${rowIndex}`);
    const amount = amountEl ? (parseFloat(amountEl.value) || 0) : 0;
    if (amount <= 0) {
        showToast('Enter an amount greater than 0.');
        return;
    }
    try {
        const modeEl = document.getElementById(`paymode-row-${rowIndex}`);
        const result = await callSheetBackend({ action: 'addStudentPayment', rowIndex, amount, mode: modeEl ? modeEl.value : '' });
        if (result.success) {
            await loadAdminStudents();
            const dd = window._receiptData && window._receiptData[rowIndex];     // show the receipt of the payment just saved
            if (dd && dd.c.payments && dd.c.payments.length) openReceipt(rowIndex, dd.c.payments.length - 1);
        } else {
            showToast(result.error || 'Could not save — please try again.');
        }
    } catch (e) {
        console.error('Adding student payment failed:', e);
        showToast('Could not save — check the Apps Script Web App URL in script.js is correct and deployed.');
    }
}

/* ---------- PAYMENT RECEIPT: view, print / save as PDF, share on WhatsApp ---------- */
function rupeesInWords(amount) {
    const ones = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
    const tens = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];
    const two = n => n < 20 ? ones[n] : tens[Math.floor(n / 10)] + (n % 10 ? ' ' + ones[n % 10] : '');
    const three = n => (n >= 100 ? ones[Math.floor(n / 100)] + ' Hundred' + (n % 100 ? ' ' : '') : '') + (n % 100 ? two(n % 100) : '');
    const toWords = n => {
        if (n === 0) return 'Zero';
        const parts = [], cr = Math.floor(n / 10000000), lk = Math.floor(n % 10000000 / 100000), th = Math.floor(n % 100000 / 1000), rest = n % 1000;
        if (cr) parts.push(three(cr) + ' Crore');
        if (lk) parts.push(two(lk) + ' Lakh');
        if (th) parts.push(two(th) + ' Thousand');
        if (rest) parts.push(three(rest));
        return parts.join(' ');
    };
    const a = Math.round((Number(amount) || 0) * 100), rupees = Math.floor(a / 100), paise = a % 100;
    return 'Rupees ' + toWords(rupees) + (paise ? ' and ' + two(paise) + ' Paise' : '') + ' Only';
}

function buildReceipt(rowIndex, payIndex) {
    const d = window._receiptData && window._receiptData[rowIndex];
    if (!d || !d.c || !d.c.payments || !d.c.payments[payIndex]) return null;
    const s = d.s, c = d.c, p = c.payments[payIndex];
    let upTo = 0;
    for (let k = 0; k <= payIndex; k++) upTo += Number(c.payments[k].amount) || 0;
    const fee = Number(c.fee) || 0, amount = Number(p.amount) || 0;
    const money = n => '\u20B9' + (Number(n) || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 });
    return {
        no: p.receiptNo || ('UMA-R' + rowIndex + '-' + (payIndex + 1)),
        date: p.timestamp ? formatDate(p.timestamp) : 'Earlier payment',
        name: s.name || '', uid: s.uniqueId || '', mobile: s.mobile || '',
        course: c.name || '', duration: c.duration || (typeof COURSE_DURATIONS !== 'undefined' ? COURSE_DURATIONS[c.name] : '') || '',
        mode: p.mode || '', amount: amount, amountText: money(amount), words: rupeesInWords(amount),
        fee: fee, feeText: fee ? money(fee) : '', paidText: money(upTo), balance: fee ? Math.max(0, fee - upTo) : null,
        balanceText: fee ? money(Math.max(0, fee - upTo)) : ''
    };
}

/* The logo file is the same one used on the website: images/logo.png. A full address is used so it also prints correctly. */
function receiptLogoUrl() {
    try { return new URL('images/logo.png', document.baseURI).href; } catch (e) { return 'images/logo.png'; }
}

function receiptCardHtml(r) {
    const row = (a, b) => b ? `<tr><td style="padding:5px 0; color:#627d98; width:42%;">${a}</td><td style="padding:5px 0; font-weight:600; color:#0c2340;">${escHtml(b)}</td></tr>` : '';
    return `<div style="border:2px solid #0c2340; border-radius:10px; padding:18px 20px; font-family:Arial,Helvetica,sans-serif; background:#fff; color:#102a43;">
        <div style="text-align:center; border-bottom:2px solid #0073e6; padding-bottom:10px; margin-bottom:12px;">
            <img src="${receiptLogoUrl()}" alt="UMA Learning &amp; Services" onerror="this.style.display='none'" style="display:block; margin:0 auto 6px; max-height:64px; max-width:200px; width:auto; height:auto;">
            <div style="font-size:1.25rem; font-weight:800; color:#0c2340;">UMA Learning &amp; Services</div>
            <div style="font-size:0.78rem; color:#627d98;">Jaipur &middot; umalearningservices.com</div>
            <div style="display:inline-block; margin-top:8px; background:#0c2340; color:#fff; padding:3px 16px; border-radius:999px; font-size:0.8rem; font-weight:700; letter-spacing:.06em;">FEE RECEIPT</div>
        </div>
        <table style="width:100%; border-collapse:collapse; font-size:0.9rem;">
            ${row('Receipt No.', r.no)}${row('Date', r.date)}${row('Received from', r.name)}${row('Student ID', r.uid)}${row('Mobile', r.mobile)}${row('Course', r.course)}${row('Duration', r.duration)}${row('Payment mode', r.mode)}
        </table>
        <div style="margin:14px 0; padding:12px; background:#f2f8ff; border-radius:8px; text-align:center;">
            <div style="font-size:0.78rem; color:#627d98;">Amount received</div>
            <div style="font-size:1.7rem; font-weight:800; color:#1f7a37;">${escHtml(r.amountText)}</div>
            <div style="font-size:0.78rem; color:#486581;">${escHtml(r.words)}</div>
        </div>
        <table style="width:100%; border-collapse:collapse; font-size:0.88rem;">
            ${row('Total course fee', r.feeText)}${row('Total paid till this receipt', r.paidText)}${row('Balance due', r.balanceText)}
        </table>
        <p style="margin:14px 0 0; font-size:0.72rem; color:#829ab1; text-align:center;">This is a computer-generated receipt.<br>Thank you for learning with UMA Learning &amp; Services.</p>
    </div>`;
}

function receiptText(r) {
    return '*Fee Receipt - UMA Learning & Services*\n' +
        'Receipt No: ' + r.no + '\nDate: ' + r.date + '\nStudent: ' + r.name + (r.uid ? ' (' + r.uid + ')' : '') + '\nCourse: ' + r.course + '\n' +
        'Amount received: ' + r.amountText + (r.mode ? ' (' + r.mode + ')' : '') + '\n' + r.words + '\n' +
        'Total paid: ' + r.paidText + (r.balanceText ? '\nBalance due: ' + r.balanceText : '') + '\n\nThank you! \u2013 UMA Learning & Services';
}

function closeReceipt() {
    const o = document.getElementById('receiptOverlay');
    if (o) o.remove();
    document.removeEventListener('keydown', _receiptKey);
}
function _receiptKey(e) { if (e.key === 'Escape') closeReceipt(); }

function printReceipt(html, title) {
    const old = document.getElementById('receiptPrintFrame');
    if (old) old.remove();
    const f = document.createElement('iframe');
    f.id = 'receiptPrintFrame';
    f.style.cssText = 'position:fixed; right:0; bottom:0; width:0; height:0; border:0; visibility:hidden;';
    document.body.appendChild(f);
    const doc = f.contentWindow.document;
    doc.open();
    doc.write('<!doctype html><html><head><meta charset="utf-8"><title>' + escHtml(title) + '</title><style>@page{size:A5 portrait;margin:10mm}body{margin:0;padding:6px;font-family:Arial,Helvetica,sans-serif}</style></head><body>' + html + '</body></html>');
    doc.close();
    const before = document.title;
    document.title = title;
    setTimeout(() => {
        try { f.contentWindow.focus(); f.contentWindow.print(); } catch (e) { window.print(); }
        setTimeout(() => { document.title = before; }, 1500);
    }, 250);
}

function openReceipt(rowIndex, payIndex) {
    const r = buildReceipt(rowIndex, payIndex);
    if (!r) { showToast('Receipt not available. Please refresh and try again.'); return; }
    closeReceipt();
    const isStaff = !!(window.UMA_STAFF && UMA_STAFF.token);
    let to = isStaff ? String(r.mobile || '').replace(/\D/g, '') : '';
    if (to.length === 10) to = '91' + to;
    const o = document.createElement('div');
    o.id = 'receiptOverlay';
    o.style.cssText = 'position:fixed; inset:0; z-index:100000; background:rgba(12,35,64,.65); display:flex; align-items:flex-start; justify-content:center; overflow:auto; padding:18px 12px;';
    o.innerHTML = `<div style="background:#fff; border-radius:14px; width:100%; max-width:470px; padding:14px; box-shadow:0 20px 60px rgba(0,0,0,.4);">
        <div id="receiptCard">${receiptCardHtml(r)}</div>
        <div style="display:flex; gap:8px; flex-wrap:wrap; margin-top:12px;">
            <button type="button" class="sl-cert-btn" id="rcPrint" style="flex:1; min-width:140px;">🖨 Print / Save PDF</button>
            <button type="button" class="sl-cert-btn" id="rcWa" style="flex:1; min-width:140px;">📲 Share on WhatsApp</button>
            <button type="button" class="sl-cert-btn" id="rcCopy" style="flex:1; min-width:140px;">🔗 Copy Details</button>
            <button type="button" class="sl-logout-btn" id="rcClose" style="flex:1; min-width:100px; width:auto;">Close</button>
        </div>
        <p class="sl-hint" style="margin:8px 0 0; font-size:0.74rem;">To send the PDF: tap Print / Save PDF, choose “Save as PDF”, then attach the file in WhatsApp or email.</p>
    </div>`;
    document.body.appendChild(o);
    o.addEventListener('click', e => { if (e.target === o) closeReceipt(); });
    document.addEventListener('keydown', _receiptKey);
    document.getElementById('rcClose').onclick = closeReceipt;
    document.getElementById('rcPrint').onclick = () => printReceipt(receiptCardHtml(r), 'Receipt ' + r.no + ' - ' + (r.name || 'UMA'));
    document.getElementById('rcWa').onclick = () => window.open('https://wa.me/' + to + '?text=' + encodeURIComponent(receiptText(r)), '_blank', 'noopener');
    document.getElementById('rcCopy').onclick = () => {
        const t = receiptText(r).replace(/\*/g, '');
        const done = () => showToast('Receipt details copied');
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(done, () => window.prompt('Copy this text:', t));
        else window.prompt('Copy this text:', t);
    };
}

/* ---------- STAFF PANEL TABS (Registered Students / Pending Enquiries) ---------- */
function switchAdminTab(tab) {
    const tabs = {
        students:  { btn: 'adminTabBtnStudents',  panel: 'adminPanelStudents' },
        enquiries: { btn: 'adminTabBtnEnquiries', panel: 'adminPanelEnquiries' },
        invoices:  { btn: 'adminTabBtnInvoices',   panel: 'adminPanelInvoices' }
    };
    Object.keys(tabs).forEach(key => {
        const btnEl = document.getElementById(tabs[key].btn);
        const panelEl = document.getElementById(tabs[key].panel);
        if (!btnEl || !panelEl) return;
        const active = key === tab;
        btnEl.classList.toggle('active', active);
        panelEl.style.display = active ? '' : 'none';
    });
    // Only hit the network the FIRST time a tab is opened in this session —
    // switching back to a tab you already loaded just re-shows what's
    // already in the DOM instantly, instead of re-fetching from the Sheet
    // every click (that round trip to Apps Script is what made tabs feel
    // like they "weren't opening" — it's not broken, it was just re-loading
    // every time). Each panel has its own 🔄 Refresh button for when you
    // actually want the latest data.
    if (tab === 'students' && !adminStudentsLoaded) loadAdminStudents();
    if (tab === 'enquiries' && !adminEnquiriesLoaded) loadAdminEnquiries();
    if (tab === 'invoices' && !adminInvoicesLoaded) loadAdminInvoices();
}

/* Pulls every row from the "Enquiries" tab and shows the ones still marked
   Pending first, newest submission first — Contacted/Closed ones stay
   visible further down so staff have a full history, not just an inbox
   that vanishes once handled. Needs 'listEnquiries' + 'updateEnquiry'
   actions in Code.gs — see the GOOGLE SHEET BACKEND SETUP note above. */
/* ---------- ENQUIRY PIPELINE ----------
   Pending -> Contacted -> Demo Booked -> Demo Done -> Admitted, or Lost (with a reason).
   Old rows marked "Closed" still show. The strip on top shows how many enquiries are at each step,
   the admission rate, and how many follow-ups are due today. Click a step to filter the list. */
const ENQ_STATUSES = ['Pending', 'Contacted', 'Demo Booked', 'Demo Done', 'Admitted', 'Lost'];
const ENQ_LOST_REASONS = ['Fee too high', 'Not interested', 'Joined elsewhere', 'No response', 'Other'];
let _enqAll = [], _enqFilter = 'all';

function enqIsActive(st) { return st !== 'Admitted' && st !== 'Lost' && st !== 'Closed'; }
function enqToday() { return new Date().toLocaleDateString('en-CA'); } // yyyy-mm-dd in local time
function enqWaLink(phone) {
    const d = String(phone || '').replace(/\D/g, '');
    return d ? 'https://wa.me/' + (d.length === 10 ? '91' + d : d) : '';
}

function renderAdminEnquiries() {
    const listEl = document.getElementById('adminEnquiriesList');
    const countBadge = document.getElementById('adminEnquiryCount');
    if (!listEl) return;
    const today = enqToday();
    const all = _enqAll.map(en => Object.assign({}, en, { _st: en.status || 'Pending' }));
    const counts = {};
    all.forEach(en => { counts[en._st] = (counts[en._st] || 0) + 1; });
    const dueCount = all.filter(en => enqIsActive(en._st) && en.followUp && en.followUp <= today).length;
    const admitted = counts['Admitted'] || 0;
    const rate = all.length ? Math.round(admitted * 100 / all.length) : 0;

    if (countBadge) {
        const n = (counts['Pending'] || 0);
        countBadge.style.display = n > 0 ? 'inline-flex' : 'none';
        countBadge.textContent = n;
    }

    const steps = ENQ_STATUSES.concat(counts['Closed'] ? ['Closed'] : []);
    const chip = (key, label, n) => `<button type="button" class="enq-chip ${_enqFilter === key ? 'active' : ''}" data-enq-filter="${key}">${label} <b>${n}</b></button>`;
    const summary = `
        <div class="enq-summary">
            <div class="enq-kpis">
                <span>Total: <b>${all.length}</b></span>
                <span>Admitted: <b>${admitted}</b></span>
                <span>Admission rate: <b>${rate}%</b></span>
                <span class="${dueCount ? 'enq-due' : ''}">Follow-ups due: <b>${dueCount}</b></span>
            </div>
            <div class="enq-chips">
                ${chip('all', 'All', all.length)}
                ${dueCount ? chip('due', 'Follow-up due', dueCount) : ''}
                ${steps.map(st => chip(st, escHtml(st), counts[st] || 0)).join('')}
            </div>
        </div>`;

    let rows = all;
    if (_enqFilter === 'due') rows = all.filter(en => enqIsActive(en._st) && en.followUp && en.followUp <= today);
    else if (_enqFilter !== 'all') rows = all.filter(en => en._st === _enqFilter);

    // follow-ups due first, then Pending, then other open ones, finished ones (Admitted / Lost / Closed) last; newest first inside each group
    const rank = en => {
        if (!enqIsActive(en._st)) return 3;
        if (en.followUp && en.followUp <= today) return 0;
        return en._st === 'Pending' ? 1 : 2;
    };
    rows = rows.slice().sort((x, y) => rank(x) - rank(y) || new Date(y.timestamp || 0) - new Date(x.timestamp || 0));

    const cards = rows.map(en => {
        const statusVal = en._st;
        const whenText = en.timestamp ? new Date(en.timestamp).toLocaleString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '';
        const options = ENQ_STATUSES.concat(statusVal === 'Closed' ? ['Closed'] : []);
        const wa = enqWaLink(en.phone), telDigits = String(en.phone || '').replace(/[^\d+]/g, '');
        const overdue = enqIsActive(statusVal) && en.followUp && en.followUp <= today;
        return `
            <div class="sl-course-card admin-enquiry-card status-${escHtml(String(statusVal).toLowerCase().replace(/[^a-z]/g, ''))}">
                <h4>${escHtml(en.name || 'Unnamed')} <span style="font-weight:400; color:#627d98; font-size:0.82rem;">(${escHtml(en.phone || '')}${en.email ? ' · ' + escHtml(en.email) : ''})</span></h4>
                ${en.uniqueId ? `<span class="admin-ref-id">ID: ${escHtml(en.uniqueId)}</span>` : ''}
                ${whenText ? `<span style="font-size:0.75rem; color:#627d98;">${whenText}</span><br>` : ''}
                ${en.type ? `<span style="font-size:0.78rem; color:#0073e6; font-weight:700;">${escHtml(en.type)}</span>` : ''}
                ${en.service ? `<span style="font-size:0.78rem; color:#486581;"> · ${escHtml(en.service)}</span>` : ''}
                ${en.message ? `<p style="font-size:0.82rem; color:#334e68; margin:6px 0;">${escHtml(en.message)}</p>` : ''}
                <div class="enq-contact">
                    ${telDigits ? `<a class="enq-contact-btn" href="tel:${escHtml(telDigits)}">📞 Call</a>` : ''}
                    ${wa ? `<a class="enq-contact-btn wa" href="${wa}" target="_blank" rel="noopener">💬 WhatsApp</a>` : ''}
                </div>
                <div class="enq-edit">
                    <label>Status</label>
                    <select id="enq-status-row-${en.rowIndex}" data-enq-status="${en.rowIndex}">
                        ${options.map(o => `<option value="${escHtml(o)}" ${statusVal === o ? 'selected' : ''}>${escHtml(o)}</option>`).join('')}
                    </select>
                    <span id="enq-lost-wrap-${en.rowIndex}" style="${statusVal === 'Lost' ? '' : 'display:none;'}">
                        <label>Reason</label>
                        <select id="enq-lost-row-${en.rowIndex}">
                            <option value="">Select…</option>
                            ${ENQ_LOST_REASONS.map(o => `<option value="${escHtml(o)}" ${en.lostReason === o ? 'selected' : ''}>${escHtml(o)}</option>`).join('')}
                        </select>
                    </span>
                    <label>Follow-up</label>
                    <input type="date" id="enq-follow-row-${en.rowIndex}" value="${escHtml(en.followUp || '')}">
                    ${overdue ? '<span class="enq-overdue">Due</span>' : ''}
                    <button class="sl-cert-btn" style="margin-left:8px;" onclick="saveAdminEnquiryStatus(${en.rowIndex})">Save</button>
                </div>
            </div>`;
    }).join('');

    listEl.innerHTML = summary + (cards || '<p class="sl-hint">No enquiries in this step.</p>');
}

// filter chips + "Lost" reason picker (no inline handlers: the Staff Panel safely strips those)
document.addEventListener('click', e => {
    const chip = e.target.closest && e.target.closest('[data-enq-filter]');
    if (chip) { _enqFilter = chip.getAttribute('data-enq-filter'); renderAdminEnquiries(); }
});
document.addEventListener('change', e => {
    const sel = e.target;
    if (!sel || !sel.getAttribute || sel.getAttribute('data-enq-status') === null) return;
    const wrap = document.getElementById('enq-lost-wrap-' + sel.getAttribute('data-enq-status'));
    if (wrap) wrap.style.display = sel.value === 'Lost' ? '' : 'none';
});

/* Pulls every row from the "Enquiries" tab and draws the pipeline. Needs 'listEnquiries' + 'updateEnquiry' in Code.gs. */
async function loadAdminEnquiries() {
    const listEl = document.getElementById('adminEnquiriesList');
    const emptyHint = document.getElementById('adminEnquiriesEmptyHint');
    const countBadge = document.getElementById('adminEnquiryCount');
    if (!listEl) return;
    adminEnquiriesLoaded = true;

    if (!sheetBackendReady) {
        adminEnquiriesLoaded = false;
        listEl.innerHTML = '';
        emptyHint.style.display = 'block';
        emptyHint.textContent = 'The Sheet backend isn\u2019t connected yet \u2014 see the GOOGLE SHEET BACKEND SETUP note at the top of script.js.';
        return;
    }

    listEl.innerHTML = '<p class="sl-hint">Loading enquiries…</p>';
    try {
        const result = await callSheetBackend({ action: 'listEnquiries' });
        if (!result.success || !result.enquiries || result.enquiries.length === 0) {
            listEl.innerHTML = '';
            emptyHint.style.display = 'block';
            emptyHint.textContent = result.success
                ? 'No enquiries yet — they\u2019ll show up here as soon as someone submits the enquiry form.'
                : ('Could not load enquiries: ' + (result.error || 'unknown error'));
            if (countBadge) countBadge.style.display = 'none';
            return;
        }
        emptyHint.style.display = 'none';
        _enqAll = result.enquiries;
        renderAdminEnquiries();
    } catch (e) {
        console.error('Loading admin enquiry list failed:', e);
        adminEnquiriesLoaded = false;
        listEl.innerHTML = '<p class="sl-hint">Could not load enquiries — check the Apps Script Web App URL in script.js and that it\u2019s deployed with "Anyone" access.</p>';
    }
}

async function saveAdminEnquiryStatus(rowIndex) {
    const statusEl = document.getElementById(`enq-status-row-${rowIndex}`);
    const status = statusEl ? statusEl.value : 'Pending';
    const lostEl = document.getElementById(`enq-lost-row-${rowIndex}`);
    const followEl = document.getElementById(`enq-follow-row-${rowIndex}`);
    const lostReason = status === 'Lost' && lostEl ? lostEl.value : '';
    const followUp = followEl ? followEl.value : '';
    if (status === 'Lost' && !lostReason) { showToast('Please pick why this enquiry was lost.'); return; }
    try {
        const result = await callSheetBackend({ action: 'updateEnquiry', rowIndex, status, lostReason, followUp });
        if (result.success) {
            loadAdminEnquiries();
        } else {
            showToast(result.error || 'Could not save — please try again.');
        }
    } catch (e) {
        console.error('Saving enquiry status failed:', e);
        showToast('Could not save — check the Apps Script Web App URL in script.js is correct and deployed.');
    }
}

/* ---------- SERVICES / INVOICES ----------
   Staff Panel's 3rd tab — lets staff bill a Services Studio client (or a
   course fee outside the student flow) and track how much of it has been
   paid. Needs three new actions in Code.gs: 'createInvoice', 'listInvoices',
   'updateInvoicePayment'. See the companion "invoice-backend-addon.gs" file
   for ready-to-paste handlers + the new "Invoices" Sheet tab layout. Until
   those exist in Code.gs, this tab will show a friendly error instead of
   breaking anything else on the site. */
let adminInvoicesCache = [];

function openInvoiceForm() {
    const form = document.getElementById('invoiceCreateForm');
    if (form) form.style.display = 'block';
}
function closeInvoiceForm() {
    const form = document.getElementById('invoiceCreateForm');
    if (form) form.style.display = 'none';
    ['invClientName', 'invPhone', 'invAddress', 'invEmail', 'invService', 'invAmount', 'invDiscount', 'invTax', 'invAdvance', 'invMode', 'invRef', 'invNotes'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.value = '';
    });
}

async function submitInvoice() {
    const clientName = document.getElementById('invClientName').value.trim();
    const phone = document.getElementById('invPhone').value.trim();
    const email = document.getElementById('invEmail').value.trim();
    const address = ((document.getElementById('invAddress') || {}).value || '').trim();
    const service = document.getElementById('invService').value.trim();
    const amount = parseFloat(document.getElementById('invAmount').value) || 0;
    const amountPaid = parseFloat(document.getElementById('invAdvance').value) || 0;
    const discount = parseFloat((document.getElementById('invDiscount') || {}).value) || 0;
    const taxPercent = parseFloat((document.getElementById('invTax') || {}).value) || 0;
    const payMode = (document.getElementById('invMode') || {}).value || '';
    const payRef = ((document.getElementById('invRef') || {}).value || '').trim();
    const notes = document.getElementById('invNotes').value.trim();
    const errorEl = document.getElementById('invoiceFormError');

    if (!clientName || !phone || !service || amount <= 0) {
        if (errorEl) { errorEl.textContent = 'Client name, phone, service/project and a fee amount above ₹0 are required.'; errorEl.classList.add('show'); }
        return;
    }
    if (errorEl) errorEl.classList.remove('show');

    const uniqueId = generateUniqueId('INV');
    try {
        const result = await callSheetBackend({ action: 'createInvoice', clientName, phone, address, email, service, amount, discount, taxPercent, amountPaid, payMode, payRef, notes, uniqueId });
        if (result.success) {
            closeInvoiceForm();
            loadAdminInvoices();
        } else {
            if (errorEl) { errorEl.textContent = result.error || 'Could not save the invoice — your Code.gs may not have the \u2018createInvoice\u2019 action yet.'; errorEl.classList.add('show'); }
        }
    } catch (e) {
        console.error('Creating invoice failed:', e);
        if (errorEl) { errorEl.textContent = 'Could not reach the backend — check the Apps Script Web App URL.'; errorEl.classList.add('show'); }
    }
}

async function loadAdminInvoices() {
    const listEl = document.getElementById('adminInvoicesList');
    const emptyHint = document.getElementById('adminInvoicesEmptyHint');
    if (!listEl) return;
    adminInvoicesLoaded = true;

    if (!sheetBackendReady) {
        adminInvoicesLoaded = false;
        listEl.innerHTML = '';
        emptyHint.style.display = 'block';
        emptyHint.textContent = 'The Sheet backend isn\u2019t connected yet \u2014 see the GOOGLE SHEET BACKEND SETUP note at the top of script.js.';
        return;
    }

    listEl.innerHTML = '<p class="sl-hint">Loading invoices…</p>';
    try {
        const result = await callSheetBackend({ action: 'listInvoices' });
        if (!result.success || !result.invoices || result.invoices.length === 0) {
            listEl.innerHTML = '';
            emptyHint.style.display = 'block';
            emptyHint.textContent = result.success
                ? 'No invoices yet — use "+ New Invoice" above to bill a client.'
                : ('Could not load invoices: ' + (result.error || 'unknown error'));
            return;
        }
        emptyHint.style.display = 'none';

        // Newest first, using the date embedded in each INV-... id.
        adminInvoicesCache = [...result.invoices].sort((a, b) => dateFromUniqueId(b.uniqueId) - dateFromUniqueId(a.uniqueId));

        listEl.innerHTML = adminInvoicesCache.map(inv => {
            const balance = Math.max(0, (inv.amount || 0) - (inv.amountPaid || 0));
            const statusLabel = balance <= 0 ? 'Paid' : (inv.amountPaid > 0 ? 'Partial' : 'Unpaid');
            const statusClass = balance <= 0 ? 'paid' : (inv.amountPaid > 0 ? 'partial' : 'unpaid');
            const payments = inv.payments || [];
            // Every payment this client has made, its own row with its own
            // date — instead of one lump "Amount Paid" number that hides
            // when/how many installments made it up.
            const paymentsHtml = payments.length
                ? `<div class="payment-history">
                        ${payments.map(p => `
                            <div class="payment-history-row">
                                <span>${p.timestamp ? formatDate(p.timestamp) : 'Earlier payment'}${p.mode ? ' · ' + p.mode : ''}${p.ref ? ' · ' + p.ref : ''}</span>
                                <span>₹${p.amount}</span>
                            </div>`).join('')}
                   </div>`
                : `<p class="sl-hint" style="margin:6px 0;">No payments received yet.</p>`;
            return `
                <div class="sl-course-card admin-invoice-card">
                    <h4>${inv.partyCode ? escHtml(inv.partyCode) + ' UmaLearningandservices \uD83E\uDD1D ' : ''}${inv.clientName} <span style="font-weight:400; color:#627d98; font-size:0.82rem;">(${inv.phone}${inv.email ? ' · ' + inv.email : ''})</span></h4>
                    ${inv.address ? `<span style="font-size:0.78rem; color:#627d98; display:block;">📍 ${escHtml(inv.address)}</span>` : ''}
                    ${inv.invoiceNo ? `<span class="admin-ref-id">Invoice No: ${inv.invoiceNo}</span>` : (inv.uniqueId ? `<span class="admin-ref-id">ID: ${inv.uniqueId}</span>` : '')}
                    <span class="invoice-status-badge ${statusClass}">${statusLabel}</span>
                    ${formatDate(inv.timestamp) ? `<span style="font-size:0.75rem; color:#627d98; display:block; margin-top:2px;">📅 Service Date: ${formatDate(inv.timestamp)}</span>` : ''}
                    <p style="font-size:0.85rem; color:#334e68; margin:6px 0;"><strong>${inv.service}</strong>${inv.notes ? ' — ' + inv.notes : ''}</p>
                    <div style="display:flex; gap:16px; flex-wrap:wrap; margin:8px 0; font-size:0.82rem; color:#486581;">
                        ${(inv.discount || inv.tax) ? `<span>Fee: ₹${inv.subtotal}${inv.discount ? ' − ₹' + inv.discount + ' discount' : ''}${inv.tax ? ' + ₹' + inv.tax + ' tax (' + inv.taxPercent + '%)' : ''}</span>` : ''}
                        <span>Total: <strong style="color:#0c2340;">₹${inv.amount}</strong></span>
                        <span>Received: <strong style="color:#1f7a37;">₹${inv.amountPaid || 0}</strong></span>
                        <span>Balance: <strong style="color:${balance > 0 ? '#e5484d' : '#1f7a37'};">₹${balance}</strong></span>
                    </div>
                    <label style="font-size:0.75rem; color:#627d98; display:block;">Payment History</label>
                    ${paymentsHtml}
                    <label style="font-size:0.75rem;">Add Payment ₹</label>
                    <input type="number" min="0" placeholder="e.g. 25000" id="inv-newpay-row-${inv.rowIndex}" style="width:110px; margin-left:6px; padding:4px 6px;">
                    <select id="inv-paymode-row-${inv.rowIndex}" style="margin-left:6px; padding:4px 6px;"><option value="">Mode</option><option>Cash</option><option>UPI</option><option>Bank Transfer</option><option>Card</option><option>Cheque</option><option>Other</option></select>
                    <input type="text" maxlength="60" placeholder="Reference no. (optional)" id="inv-payref-row-${inv.rowIndex}" style="width:150px; margin-left:6px; padding:4px 6px;">
                    <button class="sl-cert-btn" style="margin-top:6px; margin-left:8px;" onclick="addInvoicePayment(${inv.rowIndex})">+ Add Payment</button>
                    <button class="sl-cert-btn" style="margin-top:6px; margin-left:8px; background:#0c2340;" onclick="downloadInvoicePDF(${inv.rowIndex})">🧾 View / Download Invoice</button>
                </div>
            `;
        }).join('');
    } catch (e) {
        console.error('Loading admin invoice list failed:', e);
        adminInvoicesLoaded = false;
        listEl.innerHTML = '<p class="sl-hint">Could not load invoices — check the Apps Script Web App URL in script.js and that it\u2019s deployed with "Anyone" access.</p>';
    }
}

async function addInvoicePayment(rowIndex) {
    const amountEl = document.getElementById(`inv-newpay-row-${rowIndex}`);
    const amount = amountEl ? (parseFloat(amountEl.value) || 0) : 0;
    if (amount <= 0) {
        showToast('Enter an amount greater than 0.');
        return;
    }
    try {
        const modeEl = document.getElementById(`inv-paymode-row-${rowIndex}`), refEl = document.getElementById(`inv-payref-row-${rowIndex}`);
        const result = await callSheetBackend({ action: 'addInvoicePayment', rowIndex, amount, mode: modeEl ? modeEl.value : '', ref: refEl ? refEl.value.trim() : '' });
        if (result.success) {
            loadAdminInvoices();
        } else {
            showToast(result.error || 'Could not save — please try again.');
        }
    } catch (e) {
        console.error('Adding invoice payment failed:', e);
        showToast('Could not save — check the Apps Script Web App URL in script.js is correct and deployed.');
    }
}

/* Opens the printable invoice overlay (same "hide everything except the
   printable area, then window.print()" pattern as the student certificate)
   so staff can hand the client a clean PDF via the browser's Save as PDF. */
function downloadInvoicePDF(rowIndex) {
    const inv = adminInvoicesCache.find(i => i.rowIndex === rowIndex);
    if (!inv) return;
    const money = n => '₹' + (Number(n) || 0).toLocaleString('en-IN', { minimumFractionDigits: (Number(n) % 1 ? 2 : 0), maximumFractionDigits: 2 });
    const total = Number(inv.amount) || 0, paid = Number(inv.amountPaid) || 0;
    const subtotal = inv.subtotal != null ? Number(inv.subtotal) : total;
    const discount = Number(inv.discount) || 0, tax = Number(inv.tax) || 0;
    const balance = Math.max(0, total - paid);
    const $ = id => document.getElementById(id);

    $('invPdfClientName').textContent = (inv.partyCode ? inv.partyCode + ' UmaLearningandservices \uD83E\uDD1D ' : '') + inv.clientName;
    if ($('invPdfAddress')) { $('invPdfAddress').textContent = inv.address || ''; $('invPdfAddress').style.display = inv.address ? '' : 'none'; }
    $('invPdfContact').textContent = `${inv.phone}${inv.email ? ' · ' + inv.email : ''}`;
    $('invPdfService').textContent = inv.service + (inv.notes ? ' — ' + inv.notes : '');
    $('invPdfRate').textContent = money(subtotal);
    $('invPdfAmount').textContent = money(subtotal);
    $('invPdfSubtotal').textContent = money(subtotal);
    $('invPdfDiscountRow').style.display = discount ? '' : 'none';
    $('invPdfDiscount').textContent = '− ' + money(discount);
    $('invPdfTaxRow').style.display = tax ? '' : 'none';
    $('invPdfTaxLabel').textContent = 'Tax' + (inv.taxPercent ? ' (' + inv.taxPercent + '%)' : '');
    $('invPdfTax').textContent = money(tax);
    $('invPdfTotal').textContent = money(total);
    $('invPdfPaid').textContent = money(paid);
    $('invPdfBalance').textContent = money(balance);
    $('invPdfWords').textContent = amountInWords(total);
    $('invPdfId').textContent = inv.invoiceNo || inv.uniqueId || '—';
    $('invPdfDate').textContent = formatDate(inv.timestamp) || formatDate(dateFromUniqueId(inv.uniqueId)) || formatDate(Date.now());
    const refShow = !!(inv.invoiceNo && inv.uniqueId);
    $('invPdfRefLabel').style.display = refShow ? '' : 'none';
    $('invPdfRefId').style.display = refShow ? '' : 'none';
    $('invPdfRefId').textContent = refShow ? inv.uniqueId : '';
    const st = $('invPdfStatus');
    st.textContent = balance <= 0 ? 'PAID' : (paid > 0 ? 'PARTLY PAID' : 'UNPAID');
    st.className = 'inv2-status ' + (balance <= 0 ? 'paid' : (paid > 0 ? 'partial' : 'unpaid'));
    $('invPdfTitle').textContent = discount || tax ? 'TAX INVOICE' : 'INVOICE';

    const payments = inv.payments || [];
    $('invPdfPaymentsBody').innerHTML = payments.length
        ? payments.map(p => `
            <tr>
                <td>${p.timestamp ? formatDate(p.timestamp) : 'Earlier payment'}</td>
                <td>${p.mode || '—'}</td>
                <td>${p.ref || '—'}</td>
                <td class="r">${money(p.amount)}</td>
            </tr>`).join('')
        : `<tr><td colspan="4" style="color:#8798ab;">No payments received yet</td></tr>`;

    document.getElementById('invoiceOverlay').classList.add('active');
}

/* 123456 -> "Rupees One Lakh Twenty Three Thousand Four Hundred Fifty Six Only"  (Indian numbering) */
function amountInWords(amount) {
    const ones = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
    const tens = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];
    const two = n => n < 20 ? ones[n] : tens[Math.floor(n / 10)] + (n % 10 ? ' ' + ones[n % 10] : '');
    const three = n => (n >= 100 ? ones[Math.floor(n / 100)] + ' Hundred' + (n % 100 ? ' ' : '') : '') + (n % 100 ? two(n % 100) : '');
    const rupees = Math.floor(Math.abs(amount)), paise = Math.round((Math.abs(amount) - rupees) * 100);
    if (rupees === 0 && paise === 0) return 'Zero Rupees Only';
    const parts = [];
    const crore = Math.floor(rupees / 10000000), lakh = Math.floor(rupees / 100000) % 100,
          thousand = Math.floor(rupees / 1000) % 100, rest = rupees % 1000;
    if (crore) parts.push(three(crore) + ' Crore');
    if (lakh) parts.push(two(lakh) + ' Lakh');
    if (thousand) parts.push(two(thousand) + ' Thousand');
    if (rest) parts.push(three(rest));
    let out = 'Rupees ' + (parts.join(' ') || 'Zero');
    if (paise) out += ' and ' + two(paise) + ' Paise';
    return out + ' Only';
}
function closeInvoiceOverlay() {
    document.getElementById('invoiceOverlay').classList.remove('active');
}
function closeInvoiceOnOverlay(event) {
    if (event.target.id === 'invoiceOverlay') closeInvoiceOverlay();
}
function downloadInvoiceAsPdf() {
    // Marks THIS overlay (and only this one) as the thing to print — see the
    // CSS comment on .print-target for why ".active" alone isn't enough
    // (the Admin/Student panel underneath can also be "active" at the same
    // time, since it stays open behind this one).
    document.getElementById('invoiceOverlay').classList.add('print-target');
    document.body.classList.add('printing-certificate');
    window.print();
}

/* ---------- GRADE SCALE ----------
   You take the exam yourself and pick the grade by hand in the Staff Panel.
   EDIT THIS LIST to change grades, labels or percentage ranges - the Staff Panel dropdown,
   the certificate and the grading key printed on it all follow it automatically. */
const GRADE_SCALE = [
    { grade: 'A+', min: 90, max: 100, label: 'Outstanding' },
    { grade: 'A',  min: 80, max: 89,  label: 'Excellent' },
    { grade: 'B+', min: 70, max: 79,  label: 'Very Good' },
    { grade: 'B',  min: 60, max: 69,  label: 'Good' },
    { grade: 'C',  min: 50, max: 59,  label: 'Satisfactory' },
    { grade: 'D',  min: 40, max: 49,  label: 'Pass' }
];
function gradeEntry(g) { return GRADE_SCALE.find(x => x.grade === String(g || '').trim()) || null; }
function gradeRangeText(x) { return x.min + '\u2013' + x.max + '%'; }
function gradeDisplayText(g) {
    const x = gradeEntry(g);
    return x ? x.grade + ' (' + gradeRangeText(x) + ') \u00b7 ' + x.label : '';
}
function gradeKeyText() { return 'Grading: ' + GRADE_SCALE.map(x => x.grade + ' ' + gradeRangeText(x)).join('  \u2022  '); }

/* ---------- CERTIFICATE ---------- */
/* studentRefId = the student's own uniqueId (e.g. STU-20260811-A1B2, see
   generateUniqueId() near the top of this file); courseRowIndex = that
   course's row number in the Sheet (c.rowIndex), which is unique per
   student+course enrollment even if the same student later re-enrolls in
   the same course. Together they make a certificate ID that is STABLE —
   it will be the exact same ID every time this same course is opened,
   today, next year, whenever — instead of being re-derived from "today's
   date" (the old behaviour), which silently produced a DIFFERENT ID every
   time a student re-opened their own certificate. A stable ID is what
   makes a certificate ID actually useful for verification. */
function viewCertificate(studentName, courseName, studentRefId, courseRowIndex, durationText, studentMobile) {
    window._certShare = { mobile: String(studentMobile || '') }; // set when staff opens it, so WhatsApp goes straight to the student
    document.getElementById('certStudentName').textContent = studentName;
    document.getElementById('certCourseName').textContent = courseName;
    const dur = durationText || (typeof COURSE_DURATIONS !== 'undefined' ? COURSE_DURATIONS[courseName] : '') || '';
    document.getElementById('certDurationLine').textContent = dur ? 'Course Duration: ' + dur : '';
    const todayText = new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'long', year: 'numeric' });
    document.getElementById('certDate').textContent = todayText;

    // Certificate number = the sheet ROW number (e.g. row 123 -> UMA-00123), unless staff typed their own
    // number in the Staff Panel — the sheet's saved number is fetched just below and replaces this one.
    const st = window._slStudent || {};
    const co = (st.courses || []).find(c => courseRowIndex !== '' && courseRowIndex != null && String(c.rowIndex) === String(courseRowIndex))
        || (st.courses || []).find(c => c.name === courseName) || {};
    const rowNo = parseInt(courseRowIndex || co.rowIndex, 10);
    // details the login response already carries (used first, so the certificate is never blank)
    const localDetails = {
        fatherName: co.fatherName || st.fatherName || '', dob: co.dob || st.dob || '',
        regdNo: co.regdNo || st.regdNo || '', rollNo: co.rollNo || st.rollNo || '', duration: co.duration || '', grade: co.grade || ''
    };
    let certNo;
    if (rowNo > 0) {
        certNo = 'UMA-' + String(rowNo).padStart(5, '0');
    } else {
        // demo student (no sheet) — stable made-up number so the preview still works
        const raw = ((studentRefId || studentName) + '|' + courseName).toUpperCase();
        let hash = 0;
        for (let i = 0; i < raw.length; i++) { hash = (hash * 31 + raw.charCodeAt(i)) >>> 0; }
        certNo = 'UMA-' + hash.toString(36).toUpperCase().slice(0, 8);
    }
    document.getElementById('certId').textContent = certNo;
    renderCertificateQr(certNo);
    fillCertificateDetails(localDetails);

    if (typeof sheetBackendReady !== 'undefined' && sheetBackendReady && rowNo > 0) {
        const fetchCert = () => callSheetBackend({ action: 'getCertificate', rowIndex: rowNo, uniqueId: studentRefId || '' });
        fetchCert().catch(() => new Promise(res => setTimeout(res, 1500)).then(fetchCert)) // one retry on a weak connection
            .then(r => {
                if (!r || !r.success) { console.warn('getCertificate failed:', r && r.error); return; }
                const have = ['fatherName', 'dob', 'regdNo', 'rollNo'].filter(k => r[k]);
                if (!have.length && !localDetails.fatherName && !localDetails.dob) console.warn('getCertificate returned no father name / DOB / roll no. - the backend must send fatherName, dob, regdNo, rollNo.', Object.keys(r));
                if (r.certNo) {
                    document.getElementById('certId').textContent = r.certNo;
                    renderCertificateQr(r.certNo);
                }
                if (r.date) document.getElementById('certDate').textContent = r.date;
                const merged = Object.assign({}, localDetails);
                ['fatherName', 'dob', 'regdNo', 'rollNo', 'duration', 'grade'].forEach(k => { if (r[k]) merged[k] = r[k]; });
                fillCertificateDetails(merged);
            })
            .catch(() => { /* keep the details already shown */ });
    }

    document.getElementById('certificateOverlay').classList.add('active');
    launchConfettiBurst();
}

/* Lightweight confetti burst — pure canvas, no external library, plays once
   for ~2.2s across the full screen when a certificate is unlocked. */
function launchConfettiBurst() {
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const canvas = document.createElement('canvas');
    canvas.id = 'confettiCanvas';
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    document.body.appendChild(canvas);
    const ctx = canvas.getContext('2d');

    const colors = ['#ffc400', '#0073e6', '#1f7a37', '#e5484d', '#0c2340'];
    const pieces = Array.from({ length: 90 }, () => ({
        x: Math.random() * canvas.width,
        y: -20 - Math.random() * canvas.height * 0.4,
        w: 6 + Math.random() * 5,
        h: 6 + Math.random() * 5,
        color: colors[Math.floor(Math.random() * colors.length)],
        speedY: 2 + Math.random() * 3,
        speedX: -1.5 + Math.random() * 3,
        rotation: Math.random() * 360,
        rotationSpeed: -6 + Math.random() * 12
    }));

    const startTime = performance.now();
    const durationMs = 2200;

    function frame(now) {
        const elapsed = now - startTime;
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        pieces.forEach(p => {
            p.x += p.speedX;
            p.y += p.speedY;
            p.rotation += p.rotationSpeed;
            ctx.save();
            ctx.translate(p.x, p.y);
            ctx.rotate((p.rotation * Math.PI) / 180);
            ctx.fillStyle = p.color;
            ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
            ctx.restore();
        });
        if (elapsed < durationMs) {
            requestAnimationFrame(frame);
        } else {
            canvas.remove();
        }
    }
    requestAnimationFrame(frame);
}
function closeCertificate() {
    document.getElementById('certificateOverlay').classList.remove('active');
    const canvas = document.getElementById('confettiCanvas');
    if (canvas) canvas.remove();
}
function closeCertificateOnOverlay(e) {
    if (e.target.id === 'certificateOverlay') closeCertificate();
}
let _titleBeforePrint = null;
/* Staff / student: send the certificate verification link (and a congratulation text) on WhatsApp or copy it.
   The PDF itself: Download Certificate > Save as PDF, then attach that file in WhatsApp / email. */
function shareCertificate(mode) {
    const g = id => ((document.getElementById(id) || {}).textContent || '').trim();
    const no = g('certId'), name = g('certStudentName'), course = g('certCourseName');
    const link = 'https://umalearningservices.com/?verify=' + encodeURIComponent(no);
    const text = 'Congratulations ' + name + '! \uD83C\uDF93 You have successfully completed ' + course + ' at UMA Learning & Services.\nCertificate No: ' + no + '\nVerify your certificate: ' + link;
    if (mode === 'whatsapp') {
        let to = String((window._certShare && window._certShare.mobile) || '').replace(/\D/g, '');
        if (to.length === 10) to = '91' + to;
        window.open('https://wa.me/' + to + '?text=' + encodeURIComponent(text), '_blank', 'noopener');
        return;
    }
    const done = () => { if (typeof showToast === 'function') showToast('Certificate link copied'); else alert('Certificate link copied'); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, () => window.prompt('Copy this text:', text));
    else window.prompt('Copy this text:', text);
}

function downloadCertificate() {
    // Marks THIS overlay (and only this one) as the thing to print: the Student Login dashboard stays open
    // underneath, so ".active" alone cannot tell which overlay to print (see the CSS comment on .print-target).
    document.getElementById('certificateOverlay').classList.add('print-target');
    document.body.classList.add('printing-certificate');
    // One A4 landscape page with no browser margins. Done here (not only in CSS) because some browsers ignore
    // named @page rules, which pushed the certificate onto 2-3 pages.
    let st = document.getElementById('printPageStyle');
    if (!st) { st = document.createElement('style'); st.id = 'printPageStyle'; document.head.appendChild(st); }
    st.textContent = '@page{size:A4 landscape;margin:0}';
    // Safety net: if long names / many details ever make the certificate taller than one page, shrink its text
    // a little at a time until it fits (the page itself is never allowed to split into two).
    try {
        const frame = document.querySelector('#certificateOverlay .cert2-frame'), body = document.querySelector('#certificateOverlay .cert2-body');
        if (frame && body) {
            body.style.zoom = '';
            let z = 1, guard = 0;
            document.body.offsetHeight; // force layout in print-sized state
            while (frame.scrollHeight > frame.clientHeight + 1 && guard++ < 14) { z -= 0.05; body.style.zoom = z.toFixed(2); }
        }
    } catch (e) { /* printing still works without the safety net */ }
    // "Save as PDF" uses the page title as the file name
    const nm = document.getElementById('certStudentName');
    _titleBeforePrint = document.title;
    document.title = 'Certificate - ' + ((nm && nm.textContent.trim()) || 'UMA Learning & Services');
    window.print();
}
window.addEventListener('afterprint', () => {
    document.body.classList.remove('printing-certificate');
    document.getElementById('certificateOverlay').classList.remove('print-target');
    document.getElementById('invoiceOverlay').classList.remove('print-target');
    const st = document.getElementById('printPageStyle'); if (st) st.textContent = '';
    if (_titleBeforePrint !== null) { document.title = _titleBeforePrint; _titleBeforePrint = null; }
});


const myBtn = document.getElementById("myBtn");

let lastScrollTopForBtn = document.documentElement.scrollTop;

window.addEventListener("scroll", () => {
    const scrollTop = document.documentElement.scrollTop;

    // Only reveal the button while the visitor is scrolling UP (even a slow,
    // small upward movement counts) and they're far enough down the page.
    // Scrolling DOWN always hides it, no matter how far down they are.
    const isScrollingUp = scrollTop < lastScrollTopForBtn;

    if (scrollTop > 300 && isScrollingUp) {
        myBtn.style.display = "flex";
    } else {
        myBtn.style.display = "none";
    }

    lastScrollTopForBtn = scrollTop <= 0 ? 0 : scrollTop;
});

/* Gentle scroll-to-top: speed scales with distance (about 1.2s to 2.8s) and eases in/out,
   so it never whips past the page. Touching/scrolling stops it. Edit the two numbers to tune. */
function slowScrollToTop() {
    const start = window.scrollY || document.documentElement.scrollTop || 0;
    if (start <= 0) return;
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) { window.scrollTo(0, 0); return; }
    const duration = Math.min(2800, Math.max(1200, start * 0.35));
    const t0 = performance.now();
    let stopped = false;
    const stop = () => { stopped = true; };
    ['wheel', 'touchstart', 'keydown', 'mousedown'].forEach(ev => window.addEventListener(ev, stop, { once: true, passive: true }));
    const ease = p => p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
    (function step(now) {
        if (stopped) return;
        const p = Math.min(1, (now - t0) / duration);
        window.scrollTo({ top: start * (1 - ease(p)), behavior: 'instant' });
        if (p < 1) requestAnimationFrame(step);
    })(t0);
}

myBtn.onclick = () => {
    launchRocket();
    slowScrollToTop();
};

function launchRocket() {
    if (myBtn.classList.contains('launching')) return; // don't stack launches
    const rect = myBtn.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;

    myBtn.classList.add('launching');
    setTimeout(() => myBtn.classList.remove('launching'), 900);

    // Spawn a short-lived trail of glowing sparks behind the rocket
    const sparkCount = 12;
    for (let i = 0; i < sparkCount; i++) {
        const spark = document.createElement('span');
        spark.className = 'rocket-spark';
        spark.style.left = (cx - 3 + (Math.random() * 14 - 7)) + 'px';
        spark.style.top = (cy - 3 + (Math.random() * 10)) + 'px';
        spark.style.setProperty('--sx', (Math.random() * 50 - 10) + 'px');
        spark.style.animationDelay = (i * 45) + 'ms';
        document.body.appendChild(spark);
        setTimeout(() => spark.remove(), 1000 + i * 45);
    }
}




(function(){

    const progress = document.getElementById("scroll-progress");

    function updateProgress(){

        const scrollTop = window.scrollY || document.documentElement.scrollTop;

        const maxScroll =
            document.documentElement.scrollHeight -
            window.innerHeight;

        const percent = maxScroll > 0
            ? (scrollTop / maxScroll) * 100
            : 0;

        progress.style.width = percent + "%";
    }

    window.addEventListener("scroll", updateProgress);
    window.addEventListener("resize", updateProgress);

    updateProgress();

})();


/* ==================== LIVE COUNTERS ====================
   Counts up (numbers + a drawing ring) each time the strip scrolls into view, then holds the final value.
   Scroll away and come back and it plays again. No endless looping. Final numbers are already in the HTML. */
(function(){
    const section = document.getElementById('liveCounters');
    if (!section) return;
    const items = Array.prototype.slice.call(section.querySelectorAll('.counter-item'));
    const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce || !('IntersectionObserver' in window)) return;   // keep the final numbers as they are
    const RING = 176, DURATION = 2600;
    let run = 0, shown = false;

    function play() {
        const id = ++run; shown = true;
        section.classList.add('in-view');
        items.forEach(function (it, i) {
            const num = it.querySelector('.counter-num'), ring = it.querySelector('.ring-fg');
            const target = parseFloat(num.getAttribute('data-target')) || 0, fill = parseFloat(it.getAttribute('data-fill') || '1');
            const t0 = performance.now() + i * 120;
            it.classList.remove('done');
            (function tick(now) {
                if (id !== run) return;                       // cancelled (scrolled away)
                const p = Math.min(Math.max((now - t0) / DURATION, 0), 1), eased = 1 - Math.pow(1 - p, 2);
                num.textContent = Math.round(eased * target);
                ring.style.strokeDashoffset = RING * (1 - eased * fill);
                if (p < 1) requestAnimationFrame(tick); else it.classList.add('done');
            })(performance.now());
        });
    }
    function reset() {
        run++; shown = false;
        section.classList.remove('in-view');
        items.forEach(function (it) {
            it.classList.remove('done');
            it.querySelector('.counter-num').textContent = '0';
            it.querySelector('.ring-fg').style.strokeDashoffset = RING;
        });
    }
    section.classList.add('js-ready');
    reset();
    new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
            if (en.intersectionRatio >= 0.3 && !shown) play();
            else if (en.intersectionRatio === 0 && shown) reset();
        });
    }, { threshold: [0, 0.3] }).observe(section);
})();




function liveSearch(value) {
    value = value.toLowerCase();

    document.querySelectorAll(".card").forEach(card => {
        const text = card.innerText.toLowerCase();

        if (text.includes(value)) {
            card.style.display = "";
        } else {
            card.style.display = "none";
        }
    });
}

/* ---------- ENQUIRY FORM polish: loading state + clear errors while typing ---------- */
(function () {
    var form = document.getElementById("enquiryForm");
    if (!form) return;

    /* Spinner on the Submit button while the enquiry is being saved */
    var original = window.submitEnquiry;
    if (typeof original === "function") {
        window.submitEnquiry = async function (e) {
            var btn = form.querySelector(".enq-submit");
            if (btn) { btn.classList.add("is-loading"); btn.disabled = true; }
            try {
                return await original.call(this, e);
            } finally {
                if (btn) { btn.classList.remove("is-loading"); btn.disabled = false; }
            }
        };
    }

    /* Remove the red error state as soon as the visitor starts fixing a field */
    [["enqName", "enqNameError"], ["enqPhone", "enqPhoneError"]].forEach(function (pair) {
        var input = document.getElementById(pair[0]);
        var msg = document.getElementById(pair[1]);
        if (!input) return;
        input.addEventListener("input", function () {
            input.classList.remove("field-error");
            if (msg) msg.classList.remove("show");
        });
    });

    /* Phone: country picker + digits only (see initEnquiryCountry below) */
})();


/* ==========================================================
   SITE IMPROVEMENTS (added)
   1) showToast()      - non-blocking message, replaces alert()
   2) updatePageSeo()  - page title / description / OG tags per page
   3) keyboard access  - clickable cards, FAQ rows, logo etc.
   ========================================================== */

/* 1) Toast ------------------------------------------------ */
function showToast(message, type) {
    if (!type) type = /could not|enter an amount|error|failed|invalid/i.test(String(message)) ? 'error' : 'info';
    let wrap = document.getElementById('toastWrap');
    if (!wrap) {
        wrap = document.createElement('div');
        wrap.id = 'toastWrap';
        wrap.setAttribute('role', 'status');
        wrap.setAttribute('aria-live', 'polite');
        document.body.appendChild(wrap);
    }
    const t = document.createElement('div');
    t.className = 'site-toast site-toast-' + type;
    t.textContent = String(message);
    const close = document.createElement('button');
    close.type = 'button';
    close.className = 'site-toast-close';
    close.setAttribute('aria-label', 'Dismiss message');
    close.textContent = '\u00d7';
    const remove = () => { t.classList.add('out'); setTimeout(() => t.remove(), 250); };
    close.addEventListener('click', remove);
    t.appendChild(close);
    wrap.appendChild(t);
    setTimeout(remove, type === 'error' ? 7000 : 9000);
}

/* 2) Per-page SEO ---------------------------------------- */
const PAGE_SEO = {
    home:     null, // keeps the defaults from index.html
    about:    ['About Our Organization | UMA Learning & Services', 'Vision, mission, policies, organization chart and the admission, fee and record systems of UMA Learning & Services, Jaipur.'],
    services: {
        corporate: ['Business Automation, CRM & Web Solutions | UMA Services Studio', 'Business automation, CRM and web solutions from UMA Services Studio, Jaipur.'],
        academic:  ['Professional Courses | UMA Learning Campus', 'Certified professional courses with practical training and real projects at UMA Learning Campus, Jaipur.']
    },
    whyus:    ['Why Choose UMA Learning & Services', 'See what sets UMA Learning & Services apart: practical training, expert trainers and dependable support.'],
    team:     ['Our Team | UMA Learning & Services', 'Meet the trainers and professionals behind UMA Learning & Services.'],
    contact:  ['Contact & Enquiry | UMA Learning & Services', 'Send a quick enquiry or contact UMA Learning & Services, Jaipur, by phone, email or WhatsApp.'],
    reviews:  ['Student & Client Testimonials | UMA Learning & Services', 'Read what students and clients say about UMA Learning & Services.'],
    branches: ['Our Branches | UMA Learning & Services', 'Find UMA Learning & Services branches and how to reach them.'],
    blogs:    ['Blog | UMA Learning & Services', 'Career, skills and business guides from UMA Learning & Services.'],
    gallery:  ['Gallery | UMA Learning & Services', 'Photos from classes, events and the UMA Learning & Services campus.']
};
function updatePageSeo(name, view) {
    if (name === 'detail' || name === 'blogdetail' || name === 'home') return; // home/blog posts handled elsewhere
    let entry = PAGE_SEO[name];
    if (name === 'services') entry = PAGE_SEO.services[view === 'academic' ? 'academic' : 'corporate'];
    if (!entry) return;
    const title = entry[0], desc = entry[1];
    document.title = title;
    const set = (sel, val) => { const el = document.querySelector(sel); if (el) el.setAttribute('content', val); };
    set('meta[name="description"]', desc);
    set('#ogTitle', title);        set('#twitterTitle', title);
    set('#ogDescription', desc);   set('#twitterDescription', desc);
}

/* 3) Keyboard access for click-only elements ------------- */
(function () {
    const SEL = '.card[onclick], .faq-item[onclick], .blog-card[onclick], .gallery-item[onclick], ' +
                '.logo-container[onclick], .nav-search[onclick], .search-clear[onclick], .search-close[onclick], ' +
                'a[onclick]:not([href])';
    function enhance(root) {
        (root || document).querySelectorAll(SEL).forEach(el => {
            if (!el.hasAttribute('role'))     el.setAttribute('role', 'button');
            if (!el.hasAttribute('tabindex')) el.setAttribute('tabindex', '0');
        });
    }
    document.addEventListener('DOMContentLoaded', () => {
        enhance(document);
        let queued = false;
        new MutationObserver(() => {
            if (queued) return; queued = true;
            requestAnimationFrame(() => { queued = false; enhance(document); });
        }).observe(document.body, { childList: true, subtree: true });
    });
    // Enter / Space activates them, like a real button
    document.addEventListener('keydown', e => {
        if (e.key !== 'Enter' && e.key !== ' ') return;
        const el = e.target;
        if (!el || el.getAttribute('role') !== 'button' || !el.hasAttribute('onclick') || el.hasAttribute('onkeydown')) return;
        e.preventDefault();
        el.click();
    });
})();


/* ==========================================================
   ENQUIRY FORM - COUNTRY CODE PICKER (international numbers)
   ========================================================== */
function flagFromIso(iso) {
    // Regional-indicator letters -> flag emoji (Windows shows the 2 letters instead)
    return String.fromCodePoint.apply(null, iso.toUpperCase().split('').map(function (c) { return 127397 + c.charCodeAt(0); }));
}

function getEnquiryPhone() {
    const sel = document.getElementById('enqCountry');
    const input = document.getElementById('enqPhone');
    const cc = sel ? sel.value : '91';
    const isIndia = cc === '91';
    let national = (input ? input.value : '').replace(/\D/g, '');
    if (!isIndia) national = national.replace(/^0+/, '');          // drop local trunk "0" (e.g. UK 07...)
    const valid = isIndia
        ? national.length === 10
        : (national.length >= 5 && national.length <= 14 && (cc.length + national.length) <= 15);
    return { cc: cc, isIndia: isIndia, national: national, full: '+' + cc + national, valid: valid };
}

(function initEnquiryCountry() {
    function init() {
        const sel = document.getElementById('enqCountry');
        const input = document.getElementById('enqPhone');
        const flagEl = document.getElementById('enqCcFlag');
        const codeEl = document.getElementById('enqCcCode');
        if (!sel || !input) return;

        const dialCodes = Array.prototype.map.call(sel.options, function (o) { return o.value; })
            .filter(function (v, i, a) { return a.indexOf(v) === i; })
            .sort(function (a, b) { return b.length - a.length; });   // longest first for +971 vs +9

        function sync() {
            const opt = sel.options[sel.selectedIndex];
            if (flagEl) flagEl.textContent = flagFromIso(opt.getAttribute('data-iso') || 'IN');
            if (codeEl) codeEl.textContent = '+' + sel.value;
            const india = sel.value === '91';
            input.placeholder = india ? '10-digit mobile number' : 'Phone number';
            input.maxLength = 20;   // real limit is enforced below (allows a pasted "+91 ..." number)
            input.value = input.value.replace(/\D/g, '').slice(0, india ? 10 : 15);
        }

        input.addEventListener('input', function () {
            let v = input.value;
            // Pasted/typed international format, e.g. +44 7911 123456 -> pick the country automatically
            if (/^\s*\+/.test(v)) {
                const digits = v.replace(/\D/g, '');
                const hit = dialCodes.filter(function (c) { return digits.indexOf(c) === 0; })[0];
                if (hit) {
                    sel.value = hit;
                    sync();
                    input.value = digits.slice(hit.length).slice(0, hit === '91' ? 10 : 15);
                    return;
                }
                // still typing the code (e.g. "+9", "+97") - keep the plus so it isn't lost
                input.value = '+' + digits.slice(0, 15);
                return;
            }
            const india = sel.value === '91';
            input.value = v.replace(/\D/g, '').slice(0, india ? 10 : 15);
        });

        sel.addEventListener('change', function () {
            sync();
            input.classList.remove('field-error');
            const msg = document.getElementById('enqPhoneError');
            if (msg) msg.classList.remove('show');
        });

        const form = document.getElementById('enquiryForm');
        if (form) form.addEventListener('reset', function () { setTimeout(sync, 0); });
        sync();
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();


/* ==========================================================
   "PHOTO COMING SOON" FALLBACK - courses & services
   Any course/service image that is missing or fails to load
   (cards, detail gallery, search thumbnails) is swapped for
   COMING_SOON_IMG. If that file is missing too, a built-in
   placeholder is drawn so the box is never left empty.
   ========================================================== */
(function comingSoonFallback() {
    const SEL = '.card[data-images] img, #detailImageCarousel img, .search-result-thumb';

    function builtInPlaceholder() {
        const svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 600">' +
            '<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#eaf3ff"/><stop offset="1" stop-color="#d3e5fb"/></linearGradient></defs>' +
            '<rect width="800" height="600" fill="url(#g)"/>' +
            '<rect x="300" y="190" width="200" height="140" rx="16" fill="none" stroke="#0073e6" stroke-width="10"/>' +
            '<circle cx="400" cy="260" r="34" fill="none" stroke="#0073e6" stroke-width="10"/>' +
            '<text x="400" y="410" font-family="Arial,sans-serif" font-size="44" font-weight="700" fill="#0c2340" text-anchor="middle">Photo coming soon</text>' +
            '</svg>';
        return 'data:image/svg+xml;utf8,' + encodeURIComponent(svg);
    }

    function swap(img) {
        if (!img || img.tagName !== 'IMG' || !img.matches(SEL)) return;
        if (img.dataset.csLevel === '2') return;                       // already on the last-resort placeholder
        if (img.getAttribute('srcset') && img.dataset.csTried !== '1') {   // optimised WebP missing? retry the original JPEG/PNG first
            img.dataset.csTried = '1';
            img.removeAttribute('srcset');
            img.src = img.getAttribute('src');
            return;
        }
        // 2nd photo of a card's hover-flip: just hide it, so the card never flashes "coming soon"
        const car = img.closest('.card-image-carousel');
        if (car && img !== car.querySelector('img')) { img.style.display = 'none'; return; }
        if (img.dataset.csLevel === '1') {                              // the coming-soon file itself is missing
            img.dataset.csLevel = '2';
            img.src = builtInPlaceholder();
            return;
        }
        img.dataset.csLevel = '1';
        img.removeAttribute('srcset');
        img.removeAttribute('loading');                                 // load it right away
        img.src = COMING_SOON_IMG;
        img.classList.add('img-coming-soon');
    }

    // Fires for images that fail now or later (lazy-loaded, created by JS, detail gallery...)
    document.addEventListener('error', function (e) { swap(e.target); }, true);

    // Catches images that had already failed before this script ran
    function sweep() {
        document.querySelectorAll(SEL).forEach(function (img) {
            if (img.complete && img.naturalWidth === 0 && img.getAttribute('src') && !img.dataset.csLevel) swap(img);
        });
    }
    document.addEventListener('DOMContentLoaded', sweep);
    window.addEventListener('load', sweep);
})();

/* About page: smooth-scroll to a section */
function orgScroll(id){var el=document.getElementById(id);if(el)el.scrollIntoView({behavior:'smooth',block:'start'});}

/* Reviews: add a round initial avatar before each reviewer name (also for reviews added later via the content manager) */
function addReviewAvatars() {
    document.querySelectorAll('.review-card .review-author').forEach(function (a) {
        if (a.querySelector('.ra-avatar')) return;
        var n = a.querySelector('.ra-name');
        var name = n ? n.textContent.trim() : '';
        if (!name) return;
        var av = document.createElement('span');
        av.className = 'ra-avatar';
        av.setAttribute('aria-hidden', 'true');
        av.textContent = (name.replace(/[^\p{L}\p{N}\s]/gu, '').trim().charAt(0) || '?').toUpperCase();
        a.insertBefore(av, a.firstChild);
    });
}
document.addEventListener('DOMContentLoaded', addReviewAvatars);
document.addEventListener('cms-rendered', addReviewAvatars);
addReviewAvatars();

/* Blogs page: category filter chips built from the posts that exist (works for posts added later too) */
function buildBlogFilters() {
    var grid = document.querySelector('#page-blogs .blogs-grid');
    if (!grid) return;
    var cards = Array.prototype.slice.call(grid.querySelectorAll('.blog-card'));
    var cats = [];
    cards.forEach(function (c) {
        var el = c.querySelector('.blog-cat');
        var t = el ? el.textContent.trim() : '';
        if (t && cats.indexOf(t) < 0) cats.push(t);
    });
    var bar = document.getElementById('blogFilterBar');
    if (!bar) {
        bar = document.createElement('div');
        bar.id = 'blogFilterBar';
        bar.className = 'blog-filter-bar';
        bar.setAttribute('role', 'tablist');
        bar.setAttribute('aria-label', 'Filter blog posts');
        grid.parentNode.insertBefore(bar, grid);
    }
    var current = bar.getAttribute('data-current') || 'all';
    if (current !== 'all' && cats.indexOf(current) < 0) current = 'all';
    bar.innerHTML = '';
    ['all'].concat(cats).forEach(function (cat) {
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'blog-filter-btn' + (cat === current ? ' active' : '');
        b.textContent = cat === 'all' ? 'All Posts' : cat;
        b.onclick = function () { bar.setAttribute('data-current', cat); buildBlogFilters(); };
        bar.appendChild(b);
    });
    cards.forEach(function (c) {
        var el = c.querySelector('.blog-cat');
        var t = el ? el.textContent.trim() : '';
        c.classList.toggle('is-hidden', current !== 'all' && t !== current);
    });
}
document.addEventListener('DOMContentLoaded', buildBlogFilters);
document.addEventListener('cms-rendered', buildBlogFilters);
buildBlogFilters();


/* QR code on the certificate. It carries a link to the site with the certificate details,
   so anyone can scan it with a phone camera. (Bundled library: qrcode.js — works offline.) */
function renderCertificateQr(certNo) {
    const box = document.getElementById('certQr');
    if (!box) return;
    box.innerHTML = '';
    if (typeof qrcode !== 'function') return;
    const url = 'https://umalearningservices.com/?verify=' + encodeURIComponent(certNo);
    try {
        const qr = qrcode(0, 'M');
        qr.addData(url, 'Byte');
        qr.make();
        box.innerHTML = qr.createSvgTag({ cellSize: 4, margin: 0, scalable: true });
    } catch (e) { console.warn('QR generation failed', e); }
}


/* ---------- Certificate verification (QR scan or manual) ---------- */
function closeCertVerify() { document.getElementById('verifyOverlay').classList.remove('active'); }
function closeVerifyOnOverlay(e) { if (e.target.id === 'verifyOverlay') closeCertVerify(); }
function verifyEsc(t) { return String(t == null ? '' : t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }

function slVerifySubmit() {
    const v = (document.getElementById('slVerifyInput').value || '').trim();
    if (!v) { document.getElementById('slVerifyResult').innerHTML = '<div class="verify-result verify-bad"><div class="verify-icon">!</div><p>Please enter the certificate number.</p></div>'; return; }
    return openCertVerify(v);
}
document.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' && e.target && e.target.id === 'slVerifyInput') { e.preventDefault(); slVerifySubmit(); }
});

/* Certificate verification now lives inside the Student Login popup (Verify Certificate tab).
   A scanned QR code (?verify=NUMBER) opens that tab and runs the check automatically. */
async function openCertVerify(certNo) {
    certNo = String(certNo || '').trim().slice(0, 40);
    // show the popup on the Verify tab (unless a student is already logged in on this device)
    document.getElementById('studentLoginOverlay').classList.add('active');
    const dash = document.getElementById('slDashboard');
    if (dash && dash.classList.contains('show')) {
        const saved = localStorage.getItem('umaLoggedInStudent'); if (saved) studentLogout();   // QR scan: leave the dashboard, show verification
    }
    const tabsEl = document.getElementById('slTabs'); if (tabsEl) tabsEl.style.display = '';
    slShowTab('verify');
    const inp = document.getElementById('slVerifyInput'); if (inp) inp.value = certNo;
    const body = document.getElementById('slVerifyResult'), btn = document.getElementById('slVerifyBtn');
    if (!body) return;
    if (btn) { btn.disabled = true; btn.textContent = 'Checking…'; }
    body.innerHTML = '<div class="verify-loading"><span class="verify-spinner"></span>Checking certificate ' + verifyEsc(certNo) + '…</div>';
    const done = () => { if (btn) { btn.disabled = false; btn.textContent = 'Verify'; } };
    if (typeof sheetBackendReady === 'undefined' || !sheetBackendReady) {
        body.innerHTML = '<div class="verify-result verify-bad"><div class="verify-icon">!</div><h3>Verification unavailable</h3><p>The verification service is not connected right now. Please contact UMA Learning &amp; Services.</p></div>';
        return done();
    }
    try {
        const r = await callSheetBackend({ action: 'verifyCertificate', certNo });
        if (r && r.success && r.found) {
            body.innerHTML = `
              <div class="verify-result verify-ok">
                <div class="verify-icon">✓</div>
                <h3>Certificate Verified</h3>
                <p class="verify-sub">This certificate was issued by UMA Learning &amp; Services.</p>
                <dl class="verify-details">
                  <dt>Certificate No.</dt><dd>${verifyEsc(r.certNo)}</dd>
                  ${r.regdNo ? `<dt>Regd. No.</dt><dd>${verifyEsc(r.regdNo)}</dd>` : ''}
                  ${r.rollNo ? `<dt>Roll No.</dt><dd>${verifyEsc(r.rollNo)}</dd>` : ''}
                  <dt>Student Name</dt><dd>${verifyEsc(r.name)}</dd>
                  <dt>Course</dt><dd>${verifyEsc(r.course)}</dd>
                  ${r.duration ? `<dt>Duration</dt><dd>${verifyEsc(r.duration)}</dd>` : ''}
                  ${gradeEntry(r.grade) ? `<dt>Grade</dt><dd>${verifyEsc(gradeDisplayText(r.grade))}</dd>` : ''}
                  ${r.date ? `<dt>Date of Completion</dt><dd>${verifyEsc(r.date)}</dd>` : ''}
                  <dt>Status</dt><dd class="verify-status">Completed</dd>
                </dl>
              </div>`;
        } else if (r && r.success) {
            body.innerHTML = '<div class="verify-result verify-bad"><div class="verify-icon">✕</div><h3>Certificate Not Found</h3><p>No completed course matches certificate number <strong>' + verifyEsc(certNo) + '</strong>. Please check the number or contact UMA Learning &amp; Services.</p></div>';
        } else {
            body.innerHTML = '<div class="verify-result verify-bad"><div class="verify-icon">!</div><h3>Could not verify</h3><p>' + verifyEsc((r && r.error) || 'Verification is not available right now. Please try again later.') + '</p></div>';
        }
    } catch (e) {
        body.innerHTML = '<div class="verify-result verify-bad"><div class="verify-icon">!</div><h3>Could not verify</h3><p>Please check your internet connection and try again.</p></div>';
    }
    done();
}
/* Opens automatically when a certificate QR code is scanned:  yoursite.com/?verify=UMA-00123 */
(function () {
    function check() {
        let v = '';
        try { v = new URLSearchParams(location.search).get('verify') || ''; } catch (e) {}
        if (!v) return;
        try { history.replaceState(null, '', location.pathname + location.hash); } catch (e) {}
        openCertVerify(v);
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', check); else check();
})();

/* ---------- Hidden quick access to the Staff Login (nothing visible on the public site) ----------
   1) Keyboard:  Alt + Shift + S
   2) Tap/click the "© 2026" line in the footer 5 times quickly
   3) Address bar:  yoursite.com/#staff   (already worked)
   Staff login itself is still checked on the server — this only opens the login box. */
(function () {
    document.addEventListener('keydown', function (e) {
        if (e.altKey && e.shiftKey && (e.key === 'S' || e.key === 's')) {
            e.preventDefault();
            if (typeof openAdmin === 'function') openAdmin();
        }
    });
    var taps = 0, timer = null;
    document.addEventListener('click', function (e) {
        var t = e.target.closest && e.target.closest('.bottom-copyright');
        if (!t) return;
        taps++;
        clearTimeout(timer);
        timer = setTimeout(function () { taps = 0; }, 1800);
        if (taps >= 5) { taps = 0; if (typeof openAdmin === 'function') openAdmin(); }
    });
})();


/* Father's name, date of birth, Regd. No. and Roll No. on the certificate — each line only shows if the sheet has it.
   (The mobile number is never printed.) */
function fillCertificateDetails(r) {
    const fmtDob = v => { if (!v) return ''; const d = new Date(v); return isNaN(d) ? String(v) : d.toLocaleDateString('en-IN', { day: '2-digit', month: 'long', year: 'numeric' }); };
    const set = (id, val) => {
        const el = document.getElementById(id), wrap = document.getElementById(id + 'Wrap');
        if (el) el.textContent = val || '';
        if (wrap) wrap.style.display = val ? '' : 'none';
    };
    set('certFather', r.fatherName);
    set('certDob', fmtDob(r.dob));
    set('certRegd', r.regdNo);
    set('certRoll', r.rollNo);
    const gx = gradeEntry(r.grade);
    set('certGrade', gx ? gx.grade + ' (' + gradeRangeText(gx) + ')' : (r.grade || ''));
    const gk = document.getElementById('certGradeKey');
    if (gk) { gk.textContent = (gx || r.grade) ? gradeKeyText() : ''; gk.style.display = (gx || r.grade) ? '' : 'none'; }
    const box = document.getElementById('certDetails');
    if (box) box.style.display = (r.fatherName || r.dob || r.regdNo || r.rollNo || r.grade) ? '' : 'none';
    if (r.duration) {
        const d = document.getElementById('certDurationLine');
        if (d && !d.textContent) d.textContent = 'Course Duration: ' + r.duration;
    }
}

/* Reviews page: stays tidy with many reviews — search box, count, long quotes clamp with "Read more",
   and only 6 cards at first with a "Show more reviews" button. Also runs for reviews added by the content manager. */
(function () {
    var PAGE = 6, LONG = 230, shown = PAGE, query = '';
    function enhance() {
        var grid = document.querySelector('.reviews-grid');
        if (!grid) return;
        var bar = grid.querySelector('.rv-toolbar');
        if (!bar) {
            bar = document.createElement('div');
            bar.className = 'rv-toolbar';
            bar.innerHTML = '<input type="search" class="rv-search" placeholder="Search reviews by name, course or word…" aria-label="Search reviews"><span class="rv-count" aria-live="polite"></span>';
            grid.insertBefore(bar, grid.firstChild);
            bar.querySelector('.rv-search').addEventListener('input', function (e) {
                query = e.target.value.trim().toLowerCase(); shown = PAGE; apply();
            });
        }
        var more = grid.querySelector('.rv-showmore');
        if (!more) {
            more = document.createElement('div');
            more.className = 'rv-showmore';
            more.innerHTML = '<button type="button" class="rv-more-btn">Show more reviews</button>';
            grid.appendChild(more);
            more.querySelector('button').addEventListener('click', function () { shown += PAGE; apply(); });
        } else if (more !== grid.lastElementChild) { grid.appendChild(more); }
        grid.querySelectorAll('.review-card').forEach(function (c) {
            var q = c.querySelector('p.quote');
            if (!q || c.dataset.rvDone) return;
            c.dataset.rvDone = '1';
            if (q.textContent.length > LONG) {
                q.classList.add('rv-clamp');
                var b = document.createElement('button');
                b.type = 'button'; b.className = 'rv-toggle'; b.textContent = 'Read more';
                b.addEventListener('click', function () {
                    var open = q.classList.toggle('rv-open');
                    q.classList.toggle('rv-clamp', !open);
                    b.textContent = open ? 'Show less' : 'Read more';
                });
                q.insertAdjacentElement('afterend', b);
            }
        });
        apply();
    }
    function apply() {
        var grid = document.querySelector('.reviews-grid');
        if (!grid) return;
        var cards = Array.prototype.slice.call(grid.querySelectorAll('.review-card'));
        var matches = 0, visible = 0;
        cards.forEach(function (c) {
            var ok = !query || c.textContent.toLowerCase().indexOf(query) !== -1;
            var show = false;
            if (ok) { matches++; if (matches <= shown) { show = true; visible++; } }
            c.classList.toggle('rv-hide', !show);
        });
        var cnt = grid.querySelector('.rv-count');
        if (cnt) cnt.textContent = matches ? '' : 'No reviews match your search';
        var more = grid.querySelector('.rv-showmore');
        if (more) more.style.display = matches > visible ? '' : 'none';
    }
    document.addEventListener('DOMContentLoaded', enhance);
    document.addEventListener('cms-rendered', function () { setTimeout(enhance, 0); });
})();
/* Reviews: photo on a review card (class "review-photo", or the side photo of an image card).
   Hover zooms it slightly, click/tap/Enter opens it full size; click anywhere, X or Esc closes. */
(function () {
    var box;
    function build() {
        box = document.createElement('div');
        box.className = 'rv-lightbox';
        box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-label', 'Review photo');
        box.innerHTML = '<button type="button" class="rv-lb-close" aria-label="Close">&times;</button><figure><img alt=""><figcaption></figcaption></figure>';
        box.addEventListener('click', close);
        document.body.appendChild(box);
    }
   function open(img) {
        if (!box) build();
        var card = img.closest('.review-card'), n = card && card.querySelector('.ra-name');
        box.querySelector('img').src = img.currentSrc || img.src;
        box.querySelector('img').alt = img.alt || '';
        box.querySelector('figcaption').textContent = (n && n.textContent.trim()) || img.alt || '';
        box.classList.add('open');
        document.documentElement.classList.add('rv-lb-lock');
    }
    function close() {
        if (!box) return;
        box.classList.remove('open');
        document.documentElement.classList.remove('rv-lb-lock');
    }
    function target(e) { return e.target.closest && e.target.closest('.review-photo, .review-card-image .review-image'); }
    document.addEventListener('click', function (e) { var t = target(e); if (t) open(t); });
    document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape') close();
        else if (e.key === 'Enter' && document.activeElement && document.activeElement.matches && document.activeElement.matches('.review-photo, .review-card-image .review-image')) open(document.activeElement);
    });
    function prep() {
        document.querySelectorAll('.review-photo, .review-card-image .review-image').forEach(function (i) {
            i.tabIndex = 0; i.setAttribute('role', 'button');
            if (!i.title) i.title = 'Click to view photo';
        });
    }
    document.addEventListener('DOMContentLoaded', prep);
    document.addEventListener('cms-rendered', function () { setTimeout(prep, 0); });
})();
;
/* ############ safe-render.js (merged) ############ */
/* safe-render.js - loads right after script.js.
   Staff Panel lists show text that visitors typed into public forms (enquiry and admission).
   This cleans any HTML written into the Staff Panel / invoice screens / student course list,
   so a malicious name or message can never run code in a staff member's browser.
   The site's own buttons (save, add payment, view certificate) keep working. */
(function () {
    'use strict';
    var desc = Object.getOwnPropertyDescriptor(Element.prototype, 'innerHTML');
    if (!desc || !desc.set) return;

    var BAD_TAGS = 'script,iframe,frame,frameset,object,embed,applet,link,meta,base,style,foreignobject,animate,set,animatetransform,form';
    var FN = 'addInvoicePayment|addStudentPayment|downloadInvoicePDF|saveAdminCourseRow|saveAdminEnquiryStatus|viewCertificate|openReceipt';
    var ARG = "(?:\\d+|'(?:[^'\\\\]|\\\\.)*')";
    var HANDLER = new RegExp('^\\s*(?:' + FN + ')\\(\\s*(?:' + ARG + '(?:\\s*,\\s*' + ARG + ')*)?\\s*\\)\\s*;?\\s*$');
    var URL_ATTRS = /^(href|src|xlink:href|action|formaction|data|poster|srcset)$/i;
    var SAFE_URL = /^\s*(https?:|mailto:|tel:|#|\/|\.\/|\.\.\/|images\/)/i;

    function protectedTarget(el) {
        return el.id === 'slCoursesList' || !!(el.closest && el.closest('#adminOverlay, #invoiceOverlay'));
    }

    function clean(html) {
        var t = document.createElement('template'); // inert: nothing loads or runs inside it
        t.innerHTML = html;
        var bad = t.content.querySelectorAll(BAD_TAGS);
        for (var i = 0; i < bad.length; i++) bad[i].remove();
        var all = t.content.querySelectorAll('*');
        for (var j = 0; j < all.length; j++) {
            var el = all[j], attrs = Array.prototype.slice.call(el.attributes);
            for (var k = 0; k < attrs.length; k++) {
                var n = attrs[k].name, v = attrs[k].value;
                if (/^on/i.test(n)) { if (!HANDLER.test(v)) el.removeAttribute(n); }
                else if (URL_ATTRS.test(n)) { if (!SAFE_URL.test(v) && v.trim() !== '') el.removeAttribute(n); }
                else if (n.toLowerCase() === 'style' && /expression\s*\(|url\s*\(|@import|behavior\s*:/i.test(v)) el.removeAttribute(n);
            }
        }
        return t.innerHTML;
    }

    Object.defineProperty(Element.prototype, 'innerHTML', {
        configurable: true, enumerable: desc.enumerable, get: desc.get,
        set: function (v) {
            if (typeof v === 'string' && v && protectedTarget(this)) v = clean(v);
            desc.set.call(this, v);
        }
    });
    window.__umaCleanHtml = clean; // for testing
})();

;
/* ############ seo-addon.js (merged) ############ */
/* seo-addon.js — runs after script.js. Reads the live page, so when the client
   adds or removes a course, the SEO data updates itself. */
(function () {
    'use strict';
    var ORG = 'UMA Learning & Services', SITE = 'https://umalearningservices.com/';

    function fillAlts() { // empty alt="" on cards -> use the card's own title
        document.querySelectorAll('.card img[alt=""]').forEach(function (img) {
            var t = img.closest('.card').querySelector('.card-title');
            if (t) img.alt = t.textContent.trim();
        });
    }
    function courseSchema() {
        var old = document.getElementById('courseListSchema'); if (old) old.remove();
        var items = [];
        document.querySelectorAll('#academy-hub .card').forEach(function (card) {
            var title = card.querySelector('.card-title'); if (!title) return;
            items.push({ '@type': 'ListItem', position: items.length + 1, item: {
                '@type': 'Course', name: title.textContent.trim(),
                description: (card.getAttribute('data-full') || '').replace(/\s+/g, ' ').trim().slice(0, 300),
                provider: { '@type': 'EducationalOrganization', name: ORG, sameAs: SITE } } });
        });
        if (!items.length) return;
        var s = document.createElement('script'); s.type = 'application/ld+json'; s.id = 'courseListSchema';
        s.textContent = JSON.stringify({ '@context': 'https://schema.org', '@type': 'ItemList',
            name: 'Professional Courses at ' + ORG, itemListElement: items });
        document.head.appendChild(s);
    }
    function run() { fillAlts(); courseSchema(); }
    run();
    document.addEventListener('cms-rendered', run); // after client-added cards load
})();

;
/* ############ admin-auth.js (merged) ############ */
/* admin-auth.js — server-side staff login (Apps Script). Loads after script.js, before content-manager.js.
   Username/password live ONLY in Apps Script > Project Settings > Script properties
   (STAFF_USERNAME, STAFF_PASSWORD). See staff-auth-backend.gs. */
(function () {
    'use strict';
    var S = window.UMA_STAFF = { token: '' }; // session token, memory only (logs out on refresh)
    function $(id) { return document.getElementById(id); }

    function showErr(msg) {
        var er = $('adminError');
        if (!er) return;
        er.textContent = msg;
        er.classList.add('show');
        er.style.display = 'block';
    }
    function clearErr() {
        var er = $('adminError');
        if (er) { er.classList.remove('show'); er.style.display = ''; }
    }

    function post(p) {
        return fetch(SHEET_API_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(p) })
            .then(function (r) { return r.text(); })
            .then(function (t) {
                try { return JSON.parse(t); }
                catch (e) { return { success: false, error: 'Server returned an error page instead of data. Open your Apps Script /exec link in a browser and read the message shown there (syntax error, authorization required, or a sheet error).' }; }
            });
    }

    // Attach the session token to every backend call; handle expired sessions
    var origCall = window.callSheetBackend;
    if (typeof origCall === 'function') {
        window.callSheetBackend = function (p) {
            if (!S.token) return origCall(p); // public visitors: behave exactly as before
            p.token = S.token;
            // Staff session: never throw. Always hand back {success:false, error} so the panel can show the real reason.
            return origCall(p).then(function (r) {
                if (r && r.success === false && /Not authorized|Unauthorized/i.test(r.error || '')) expire();
                return r;
            }).catch(function (e) {
                var m = String((e && e.message) || e);
                return { success: false, error: /Failed to fetch|NetworkError|Load failed/i.test(m)
                    ? 'Could not reach the server. Check your internet connection.'
                    : 'Server error: Apps Script returned an error page. It cannot open your Google Sheet. Open Apps Script, run setupSheets once, approve permissions, check SPREADSHEET_ID, then Deploy > New version. Executions shows the exact error.' };
            });
        };
    }
    function expire() {
        S.token = '';
        try { window.adminLogout(); window.openAdmin(); } catch (e) {}
        showErr('Session expired — please log in again.');
    }

    window.adminLoginSubmit = function () {
        clearErr();
        var user = $('adminUsername').value.trim(), pw = $('adminPassword').value;
        if (!user || !pw) { showErr('Please enter username and password.'); return; }
        if (typeof sheetBackendReady !== 'undefined' && !sheetBackendReady) { showErr('Backend is not connected (SHEET_API_URL missing).'); return; }
        var btn = document.querySelector('#adminLoginForm button'); if (btn) { btn.disabled = true; btn.textContent = 'Logging in…'; }
        post({ action: 'staffLogin', username: user, password: pw })
            .then(function (r) {
                if (btn) { btn.disabled = false; btn.textContent = 'Login'; }
                if (!r.success || !r.token) { showErr(r.error || 'Incorrect username or password.'); return; }
                S.token = r.token; window.isAdminAuthenticated = true;
                try { isAdminAuthenticated = true; } catch (e) {}
                $('adminPassword').value = '';
                $('adminLoginForm').style.display = 'none';
                $('adminDashboard').classList.add('show');
                switchAdminTab('students');
                // Load everything in parallel right after login so every tab is already filled when opened
                try { loadAdminEnquiries(); } catch (e) {}
                try { loadAdminInvoices(); } catch (e) {}
            })
            .catch(function () { if (btn) { btn.disabled = false; btn.textContent = 'Login'; } showErr('Could not reach the server. Check internet and try again.'); });
    };

    // Enter key submits the login form
    document.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' && e.target && (e.target.id === 'adminPassword' || e.target.id === 'adminUsername')) {
            e.preventDefault(); window.adminLoginSubmit();
        }
    });

    // Invoice "Service / Project": suggest every service and course shown on the site (staff can still type anything)
    var origOpenInv = window.openInvoiceForm;
    window.openInvoiceForm = function () {
        if (typeof origOpenInv === 'function') origOpenInv();
        var dl = $('invServiceList'); if (!dl) return;
        var seen = {}; dl.innerHTML = '';
        document.querySelectorAll('#services-hub .card-title, #academy-hub .card-title').forEach(function (t) {
            var v = t.textContent.trim();
            if (!v || seen[v]) return; seen[v] = 1;
            var o = document.createElement('option'); o.value = v; dl.appendChild(o);
        });
    };

    var origLogout = window.adminLogout;
    window.adminLogout = function () {
        if (S.token) { post({ action: 'staffLogout', token: S.token }); S.token = ''; }
        if (typeof origLogout === 'function') origLogout();
    };

    // Hidden entry: yoursite.com/#staff  (also Alt+Shift+S, or tap the © line 5 times)
    function hashOpen() {
        if (location.hash !== '#staff') return;
        try { history.replaceState(null, '', location.pathname + location.search); } catch (e) {}
        if (typeof window.openAdmin === 'function') window.openAdmin();
    }
    window.addEventListener('hashchange', hashOpen);
    setTimeout(hashOpen, 300);
})();

;
/* ############ content-manager.js (merged) ############ */
/* content-manager.js — lets the client add/remove Blog posts, Gallery photos
   and Reviews from the existing Staff Panel ("Site Content" tab).
   Data lives in a "SiteContent" sheet via Code.gs (see content-backend-addon.gs).
   Public visitors only READ; adding/removing needs the Admin Key, which is
   stored in Apps Script (never in this file). */
(function () {
    'use strict';
    var ready = typeof sheetBackendReady !== 'undefined' && sheetBackendReady;
    var HINTS = {
        blog:    { title: 'Blog title', cat: 'Category', list: ['Career', 'Automation', 'Learning Tips', 'Placement'], text: 'Article text (blank line = new paragraph)' },
        gallery: { title: 'Photo caption', cat: 'Category (pick one)', list: ['classroom', 'birthday', 'festival', 'celebration', 'Clients'], text: '' },
        review:  { title: 'Name', cat: 'Role', list: ['Learner', 'Client', 'Business Owner'], text: 'Testimonial text' },
        course:  { title: 'Course name', cat: 'Section (pick from suggestions)', list: null, text: 'Full description (what is covered, who it is for)' },
        service: { title: 'Service name', cat: 'Section (pick from suggestions)', list: null, text: 'Full description (what you deliver, who it is for)' }
    };
    function hubOf(type) { return type === 'course' ? '#academy-hub' : '#services-hub'; }
    function sectionGrid(type, name) {
        var hs = document.querySelectorAll(hubOf(type) + ' .segment-heading');
        for (var i = 0; i < hs.length; i++) {
            var w = hs[i].closest('.segment-wrapper'), g = w && w.querySelector('.items-grid');
            if (g && hs[i].textContent.trim() === name) return g;
        }
        return null;
    }
    function sectionNames(type) {
        return Array.prototype.map.call(document.querySelectorAll(hubOf(type) + ' .segment-heading'), function (h) {
            var w = h.closest('.segment-wrapper'); return w && w.querySelector('.items-grid') ? h.textContent.trim() : null;
        }).filter(Boolean);
    }

    function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
    function img(u) { // https or local images/ only; converts Google Drive share links
        u = (u || '').trim();
        var m = u.match(/drive\.google\.com\/file\/d\/([\w-]+)/);
        if (m) return 'https://drive.google.com/thumbnail?id=' + m[1] + '&sz=w1200';
        return /^(https:\/\/|images\/)/.test(u) ? u : '';
    }

    // Own fetch wrapper so we can tell WHY a call failed (not JSON = Apps Script error page)
    function call(p) {
        if (window.UMA_STAFF && UMA_STAFF.token) p.token = UMA_STAFF.token;
        return fetch(SHEET_API_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(p) })
            .then(function (res) { return res.text(); })
            .then(function (txt) { try { return JSON.parse(txt); } catch (e) { throw new Error('NOTJSON'); } });
    }
    function explain(e) {
        var m = String((e && e.message) || e);
        if (m === 'NOTJSON') return 'Apps Script cannot open your Google Sheet (it sent an error page). In Apps Script: run setupSheets once and approve permissions, check SPREADSHEET_ID at the top of Code.gs, then Deploy > Manage deployments > Edit > New version > Deploy. Executions shows the exact error.';
        if (/Failed to fetch|NetworkError|Load failed/i.test(m)) return 'Could not reach your Apps Script URL. Make sure the deployment access is set to "Anyone" and that you redeployed.';
        return m;
    }

    /* ---------- PUBLIC SIDE: render items into the existing grids ---------- */
    function build(it) {
        var src = img(it.image), n;
        if (it.type === 'blog') {
            var paras = String(it.body || '').split(/\n\s*\n/).filter(Boolean);
            n = el('article', 'blog-card');
            n.setAttribute('onclick', 'openBlogDetail(this)');
            n.setAttribute('role', 'button'); n.tabIndex = 0;
            n.dataset.date = it.date; n.dataset.author = it.author || 'UMA Team';
            if (src) { var c = el('img', 'blog-card-cover'); c.src = src; umaOptimise(c, '(max-width: 700px) 100vw, 400px'); c.alt = it.title; c.loading = 'lazy'; n.appendChild(c); }
            n.appendChild(el('span', 'blog-cat', it.category || 'Update'));
            n.appendChild(el('h4', null, it.title));
            n.appendChild(el('p', null, (paras[0] || '').slice(0, 170)));
            var meta = el('div', 'blog-card-meta');
            var d = new Date(it.date);
            meta.appendChild(el('span', 'bcm-date', isNaN(d) ? '' : d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })));
            meta.appendChild(el('span', 'bcm-dot', '•'));
            meta.appendChild(el('span', 'bcm-read', Math.max(1, Math.round(String(it.body).split(/\s+/).length / 200)) + ' min read'));
            n.appendChild(meta);
            n.appendChild(el('span', 'blog-read-more', 'Read More →'));
            var full = el('div', 'blog-full-content'); full.hidden = true;
            paras.forEach(function (p) { full.appendChild(el('p', null, p)); });
            n.appendChild(full);
            return [n, '.blogs-grid'];
        }
        if (it.type === 'course' || it.type === 'service') {
            var g0 = sectionGrid(it.type, it.category); if (!g0) return null;
            var ref = g0.querySelector('.card'), cls = ref ? (ref.className.match(/cat-[\w-]+/) || [''])[0] : '';
            var pic = src || 'images/logo.png';
            n = el('div', 'card ' + cls);
            n.setAttribute('onclick', 'openDetail(this)'); n.setAttribute('role', 'button'); n.tabIndex = 0;
            n.setAttribute('data-images', pic);
            n.setAttribute('data-full', String(it.body).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'));
            var car = el('div', 'card-image-carousel');
            ['ci-1', 'ci-2'].forEach(function (c) { var im = el('img', 'card-image ' + c); im.src = pic; umaOptimise(im, '(max-width: 600px) 100vw, 400px'); im.alt = it.title; im.loading = 'lazy'; car.appendChild(im); });
            n.appendChild(car);
            var tx = el('div', 'card-text');
            tx.appendChild(el('span', 'card-title', it.title)); tx.appendChild(el('span', 'card-details', it.author || ''));
            n.appendChild(tx);
            return [n, g0, true];
        }
        if (it.type === 'gallery' && src) {
            n = el('figure', 'gallery-item');
            n.dataset.category = it.category || 'celebration';
            n.setAttribute('onclick', 'openGalleryLightbox(this)');
            var g = el('img', 'gallery-photo'); g.src = src; umaOptimise(g, '(max-width: 700px) 100vw, 480px'); g.alt = it.title; g.loading = 'lazy';
            n.appendChild(g); n.appendChild(el('figcaption', null, it.title));
            return [n, '#galleryGrid'];
        }
        if (it.type === 'review') {
            n = el('div', 'review-card');
            if (src) { var rp = el('img', 'review-photo'); rp.src = src; rp.alt = it.title || 'Review photo'; rp.loading = 'lazy'; n.appendChild(rp); }
            var rt = Math.max(1, Math.min(5, parseInt(it.rating, 10) || 5)); n.appendChild(el('div', 'review-stars', '★★★★★'.slice(0, rt) + '☆☆☆☆☆'.slice(0, 5 - rt)));
            n.appendChild(el('p', 'quote', '"' + it.body + '"'));
            var a = el('div', 'review-author');
            a.appendChild(el('span', 'ra-name', it.title));
            a.appendChild(el('span', 'ra-course', it.category || ''));
            n.appendChild(a);
            return [n, '.reviews-grid'];
        }
        return null;
    }
    function renderPublic(items) {
        document.querySelectorAll('[data-cms-id]').forEach(function (x) { x.remove(); });
        window.__cmsRendered = true;
        setTimeout(function () { document.dispatchEvent(new Event('cms-rendered')); }, 0);
        items.slice().reverse().forEach(function (it) { // server sends newest first
            var r = build(it); if (!r) return;
            var grid = typeof r[1] === 'string' ? document.querySelector(r[1]) : r[1]; if (!grid) return;
            r[0].dataset.cmsId = it.id;
            if (r[2]) grid.appendChild(r[0]); else grid.insertBefore(r[0], grid.firstChild);
        });
    }
    function fetchContent(strict) { // public site stays silent if backend is down; staff tab shows the reason
        if (!ready) return Promise.resolve([]);
        return call({ action: 'listContent' })
            .then(function (r) { if (r && r.success) return r.items || []; if (strict) throw new Error((r && r.error) || 'Backend does not know "listContent" yet — add the hook and redeploy.'); return []; })
            .catch(function (e) { if (strict) throw e; return []; });
    }
    /* Speed: the last list of reviews/blogs is kept in the visitor's browser, so it shows INSTANTLY on the next visit;
       the fresh list is fetched in the background and replaces it only if something changed. */
    (function () {
        var CK = 'umaContentCacheV1', cached = null;
        try { var j = JSON.parse(localStorage.getItem(CK) || 'null'); if (j && j.items) cached = j.items; } catch (e) {}
        if (cached) renderPublic(cached);
        if (!ready) { if (!cached) renderPublic([]); return; }
        call({ action: 'listContent' }).then(function (r) {
            if (r && r.success) {
                var items = r.items || [];
                if (!cached || JSON.stringify(items) !== JSON.stringify(cached)) renderPublic(items);
                try { localStorage.setItem(CK, JSON.stringify({ items: items, t: Date.now() })); } catch (e) {}
            } else if (!cached) renderPublic([]);
        }).catch(function () { if (!cached) renderPublic([]); });
    })();

    /* ---------- STAFF SIDE: "Site Content" tab ---------- */
    var bar = document.querySelector('.admin-tabs'), host = document.getElementById('adminPanelInvoices');
    if (!bar || !host) return;

    var btn = el('button', 'admin-tab-btn', 'Site Content');
    btn.type = 'button'; btn.id = 'adminTabBtnContent';
    btn.setAttribute('onclick', "switchAdminTab('content')");
    bar.appendChild(btn);

    var panel = el('div', 'admin-tab-panel'); panel.id = 'adminPanelContent'; panel.style.display = 'none';
    panel.innerHTML =
        '<div id="cmPending" style="background:#fff8e6;border:1px solid #f5d27a;border-radius:8px;padding:14px 16px;margin-bottom:16px;">' +
        '<strong style="color:#0c2340;">\u2B50 Visitor reviews waiting for approval</strong><div id="cmPendList" style="margin-top:8px;"></div></div>' +
        '<p class="sl-hint">Add or remove Blog posts, Gallery photos and Testimonials. Changes go live for all visitors within seconds.</p>' +
        '<div class="student-login-form" style="background:#f5f8fb;border:1px solid #e4e7eb;border-radius:8px;padding:16px;margin-bottom:16px;">' +
        '<label for="cmType">What do you want to add?</label><select id="cmType"><option value="blog">Blog post</option><option value="gallery">Gallery photo</option><option value="review">Testimonial</option><option value="course">Course</option><option value="service">Service</option></select>' +
        '<label for="cmTitle" id="cmTitleL"></label><input type="text" id="cmTitle" maxlength="120">' +
        '<label for="cmCat" id="cmCatL"></label><input type="text" id="cmCat" list="cmCatList" maxlength="40"><datalist id="cmCatList"></datalist>' +
        '<label for="cmImg">Image link (https:// or Google Drive share link)</label><input type="text" id="cmImg" placeholder="Required for gallery, optional for blog">' +
        '<label for="cmBody" id="cmBodyL"></label><textarea id="cmBody" rows="5" maxlength="6000"></textarea>' +
        '<label for="cmAuthor" id="cmAuthorL">Author</label><input type="text" id="cmAuthor" value="UMA Team" maxlength="60">' +
        '<p class="sl-error" id="cmErr"></p><p class="sl-hint" id="cmMsg"></p>' +
        '<button type="button" id="cmAdd">Add to website</button></div>' +
        '<div class="admin-panel-toolbar"><button type="button" class="admin-refresh-btn" id="cmRefresh">🔄 Refresh list</button></div>' +
        '<div class="sl-courses-list" id="cmList"></div>';
    host.parentNode.insertBefore(panel, host.nextSibling);

    function $(id) { return document.getElementById(id); }
    function syncForm() {
        var h = HINTS[$('cmType').value];
        $('cmTitleL').textContent = h.title; $('cmCatL').textContent = h.cat;
        $('cmBodyL').textContent = h.text; $('cmBody').style.display = $('cmBodyL').style.display = h.text ? '' : 'none';
        var t = $('cmType').value, card = t === 'course' || t === 'service';
        $('cmAuthor').style.display = $('cmAuthorL').style.display = (t === 'blog' || card) ? '' : 'none';
        $('cmAuthorL').textContent = card ? 'Short line shown on the card' : 'Author';
        $('cmAuthor').value = t === 'blog' ? 'UMA Team' : '';
        $('cmCatList').innerHTML = ''; (h.list || sectionNames(t)).forEach(function (v) { var o = el('option'); o.value = v; $('cmCatList').appendChild(o); });
    }
    $('cmType').addEventListener('change', syncForm); syncForm();

    function say(msg, bad) { $('cmErr').textContent = bad ? msg : ''; $('cmErr').style.display = bad ? 'block' : 'none'; $('cmMsg').textContent = bad ? '' : msg; }
    function drawList(items) {
        var box = $('cmList'); box.innerHTML = '';
        if (!items.length) { box.appendChild(el('p', 'sl-hint', 'Nothing added yet.')); return; }
        items.forEach(function (it) {
            var row = el('div'); row.style.cssText = 'display:flex;gap:10px;align-items:center;justify-content:space-between;padding:10px 0;border-bottom:1px solid #e4e7eb;';
            row.appendChild(el('span', null, '[' + it.type + '] ' + it.title));
            var rm = el('button', 'sl-logout-btn', 'Remove'); rm.type = 'button'; rm.style.width = 'auto';
            rm.onclick = function () {
                if (!confirm('Remove "' + it.title + '" from the website?')) return;
                call({ action: 'deleteContent', id: it.id }).then(function (r) {
                    if (!r.success) return say(r.error || 'Could not remove.', true);
                    say('Removed.'); reload();
                });
            };
            row.appendChild(rm); box.appendChild(row);
        });
    }
    function stars(n) { return '\u2605\u2605\u2605\u2605\u2605'.slice(0, n) + '\u2606\u2606\u2606\u2606\u2606'.slice(0, 5 - n); }
    function setReview(id, status, label) {
        return call({ action: 'setReviewStatus', id: id, status: status, label: label }).then(function (r) {
            if (!r.success) return say(r.error || 'Could not update the review.', true);
            say(status === 'Approved' ? 'Review approved. It is now live on the Testimonials page.' : 'Review hidden.');
            reload();
        }).catch(function (e) { say(explain(e), true); });
    }
    function loadPending() {
        if (!ready || !(window.UMA_STAFF && UMA_STAFF.token)) return Promise.resolve();
        return call({ action: 'listReviews' }).then(function (r) {
            var box = $('cmPendList'), list = (r && r.success && r.reviews) || [];
            btn.textContent = 'Site Content' + (list.length ? ' (' + list.length + ')' : '');
            if (!box) return;
            box.innerHTML = '';
            if (!r || !r.success) { // do not say "No reviews waiting" when the backend actually failed
                var bad = el('p', 'sl-hint', 'Could not load reviews: ' + ((r && r.error) || 'no answer from the server') + (/unknown|invalid|not supported/i.test((r && r.error) || '') ? ' (Code.gs needs the review actions and a New version deployment.)' : ''));
                bad.style.color = '#c0262d'; box.appendChild(bad); return;
            }
            if (!list.length) { box.appendChild(el('p', 'sl-hint', 'No reviews waiting.')); return; }
            list.forEach(function (rv) {
                var row = el('div'); row.style.cssText = 'padding:10px 0;border-top:1px solid #f0e2b6;';
                var head = el('div', null, rv.name + '  \u2022  visitor chose: ' + rv.role + '  ' + stars(rv.rating)); head.style.cssText = 'font-weight:700;color:#0c2340;';
                var txt = el('p', null, rv.text); txt.style.cssText = 'margin:4px 0 8px;white-space:pre-wrap;color:#334e68;';
                var lab = el('input'); lab.type = 'text'; lab.maxLength = 80; lab.value = rv.label || ''; lab.placeholder = 'Show under the name as, e.g. MIS Batch 2026 (STU-20261012-AB12)  or  Parent of Vinod (MIS)';
                lab.style.cssText = 'width:100%;margin:0 0 8px;padding:9px 10px;border:1px solid #bcccdc;border-radius:8px;font:inherit;box-sizing:border-box;';
                var ok = el('button', 'sl-cert-btn', 'Approve'); ok.type = 'button';
                var no = el('button', 'sl-logout-btn', 'Hide'); no.type = 'button'; no.style.cssText = 'width:auto;margin-left:8px;';
                ok.onclick = function () { ok.disabled = no.disabled = true; setReview(rv.id, 'Approved', lab.value.trim() || rv.role); };
                no.onclick = function () { if (confirm('Hide this review?')) { ok.disabled = no.disabled = true; setReview(rv.id, 'Hidden'); } };
                row.appendChild(head); row.appendChild(txt); row.appendChild(lab); row.appendChild(ok); row.appendChild(no); box.appendChild(row);
            });
        }).catch(function (e) { var box = $('cmPendList'); if (box) { box.innerHTML = ''; var p = el('p', 'sl-hint', 'Could not load reviews: ' + explain(e)); p.style.color = '#c0262d'; box.appendChild(p); } });
    }
    function reload() { loadPending(); return fetchContent(true).then(function (items) { renderPublic(items); drawList(items); }).catch(function (e) { $('cmList').innerHTML = ''; say(explain(e), true); }); }
    $('cmRefresh').onclick = reload;


        // .ub-head small::before{content:"";display:inline-block;width:7px;height:7px;border-radius:50%;background:#32c9a8;margin-right:5px}



    $('cmAdd').onclick = function () {
        var type = $('cmType').value, item = {
            type: type, title: $('cmTitle').value.trim(), category: $('cmCat').value.trim(),
            image: $('cmImg').value.trim(), body: $('cmBody').value.trim(), author: $('cmAuthor').value.trim()
        };
        if (!ready) return say('Backend not connected yet.', true);
        if (!(window.UMA_STAFF && UMA_STAFF.token)) return say('Please log in again.', true);
        if (!item.title) return say('Please add a title / name.', true);
        if (type === 'gallery' && !img(item.image)) return say('Gallery needs a valid image link.', true);
        if (type !== 'gallery' && !item.body) return say('Please add the text.', true);
        if (type === 'course' || type === 'service') {
            if (sectionNames(type).indexOf(item.category) < 0) return say('Section must exactly match one from the suggestions.', true);
            if (!item.author) return say('Please add the short line shown on the card.', true);
        }
        if (item.image && !img(item.image)) return say('Image link must start with https:// (or be a Google Drive share link).', true);
        item.image = img(item.image);
        $('cmAdd').disabled = true; say('Saving…');
        call({ action: 'addContent', item: item }).then(function (r) {
            $('cmAdd').disabled = false;
            if (!r.success) return say(r.error || 'Could not save.', true);
            ['cmTitle', 'cmCat', 'cmImg', 'cmBody'].forEach(function (i) { $(i).value = ''; });
            say('Added! It is now live on the website.'); reload();
        }).catch(function (e) { $('cmAdd').disabled = false; say(explain(e), true); });
    };

    // Hook into the existing tab switcher
    var orig = window.switchAdminTab;
    window.switchAdminTab = function (tab) {
        if (tab !== 'content') { panel.style.display = 'none'; btn.classList.remove('active'); loadPending(); return orig(tab); }
        document.querySelectorAll('.admin-tab-panel').forEach(function (p) { p.style.display = 'none'; });
        document.querySelectorAll('.admin-tab-btn').forEach(function (b) { b.classList.remove('active'); });
        panel.style.display = ''; btn.classList.add('active'); reload();
    };
})();


/* ==================== HEADER MENU + FOOTER LINKS ====================
   Courses / Services / Blog / Enquire Now ... are real links (href="/courses/" etc.) so Google can follow them.
   For visitors, a normal click is caught here and opens the matching section of this page instantly.
   Ctrl/Cmd-click, middle-click and "open in new tab" still use the real address. */
function closeNavMenus() {
    document.querySelectorAll('.nav-item.open').forEach(function (n) {
        n.classList.remove('open');
        const c = n.querySelector('.nl-caret'); if (c) c.setAttribute('aria-expanded', 'false');
    });
    const nv = document.querySelector('header nav');
    if (nv) nv.classList.remove('nav-open');
    const bg = document.getElementById('navBurger');
    if (bg) { bg.setAttribute('aria-expanded', 'false'); bg.setAttribute('aria-label', 'Open menu'); }
}
function toggleNavDrawer(e) {
    if (e) e.stopPropagation();
    const nv = document.querySelector('header nav'), bg = document.getElementById('navBurger');
    if (!nv) return;
    const open = !nv.classList.contains('nav-open');
    nv.classList.toggle('nav-open', open);
    if (bg) { bg.setAttribute('aria-expanded', String(open)); bg.setAttribute('aria-label', open ? 'Close menu' : 'Open menu'); }
}
function umaScrollToCategory(id) {
    if (!id) return;
    setTimeout(function () {
        const el = document.getElementById(id);
        if (el) { try { el.scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (err) { el.scrollIntoView(); } }
    }, 450);
}
function umaRoute(go, cat) {
    switch (go) {
        case 'home':     showAllViews(); break;
        case 'courses':  goServices('academic');  umaScrollToCategory(cat); break;
        case 'services': goServices('corporate'); umaScrollToCategory(cat); break;
        case 'whyus':    showPage('whyus'); break;
        case 'blogs':    showPage('blogs'); break;
        case 'contact':  showPage('contact'); break;
        case 'about':    showPage('about'); break;
        case 'team':     showPage('team'); break;
        case 'branches': showPage('branches'); break;
        case 'reviews':  showPage('reviews'); break;
        case 'gallery':  showPage('gallery'); break;
        case 'faq':      goToContactFAQ(); break;
        case 'login':    openStudentLogin(); break;   // change href="/student-login/" in the footer to your real portal address if needed
        default: return false;
    }
    return true;
}
document.addEventListener('click', function (e) {
    // 1) small arrow beside Courses / Services: open or close its dropdown
    const caret = e.target.closest && e.target.closest('.nl-caret');
    if (caret) {
        e.preventDefault(); e.stopPropagation();
        const item = caret.closest('.nav-item');
        const willOpen = !item.classList.contains('open');
        document.querySelectorAll('.nav-item.open').forEach(function (n) { if (n !== item) n.classList.remove('open'); });
        item.classList.toggle('open', willOpen);
        caret.setAttribute('aria-expanded', String(willOpen));
        return;
    }
    // 2) any real link marked data-go: open it inside the page
    const a = e.target.closest && e.target.closest('a[data-go]');
    if (a && !(e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button > 0)) {
        if (umaRoute(a.getAttribute('data-go'), a.getAttribute('data-cat'))) {
            e.preventDefault();
            closeNavMenus();
            return;
        }
    }
    // 3) click anywhere else closes open menus
    if (!(e.target.closest && (e.target.closest('.nav-links') || e.target.closest('.nav-burger')))) closeNavMenus();
});
document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeNavMenus(); });
