export const INITIAL_JOB_DESCRIPTION = `Senior Full-Stack Engineer (React, Node.js, Cloud)
We are seeking an experienced Senior Full-Stack Engineer with strong expertise in React, TypeScript, Node.js, and Distributed Microservices.

Key Qualifications:
- 5+ years building scalable web applications with React, Node.js, and Express.
- Deep hands-on experience with TypeScript, REST APIs, and GraphQL.
- Strong proficiency in PostgreSQL, Redis caching, and Docker containerization.
- Proven track record of improving Core Web Vitals (LCP, FID) and optimizing database queries.
- Experience with automated CI/CD pipelines, Jest unit testing, and AWS/GCP cloud deployments.
- Strong communication and mentoring skills.`;

export const INITIAL_STRUCTURED_RESUME = {
  name: 'ALEXANDER MORGAN',
  sections: [
    {
      id: 'sec-1',
      title: 'HEADER',
      lines: [
        { id: 'line-1', kind: 'NAME', text: 'ALEXANDER MORGAN', leftText: 'ALEXANDER MORGAN', rightText: '' },
        { id: 'line-2', kind: 'CONTACT', text: 'San Francisco, CA • (555) 234-5678 • alex.morgan@email.com • linkedin.com/in/alexmorgan • github.com/alexmorgan', leftText: 'San Francisco, CA • (555) 234-5678 • alex.morgan@email.com • linkedin.com/in/alexmorgan • github.com/alexmorgan', rightText: '' }
      ]
    },
    {
      id: 'sec-2',
      title: 'SUMMARY',
      lines: [
        { id: 'line-3', kind: 'SECTION_TITLE', text: 'PROFESSIONAL SUMMARY', leftText: 'PROFESSIONAL SUMMARY', rightText: '' },
        { id: 'line-4', kind: 'PARAGRAPH', text: 'Results-driven Senior Software Engineer with 6+ years of experience architecting high-traffic web applications. Specialized in modern JavaScript/TypeScript, scalable backend APIs, and performant frontend architectures. Passionate about system reliability and clean code.', leftText: 'Results-driven Senior Software Engineer with 6+ years of experience architecting high-traffic web applications. Specialized in modern JavaScript/TypeScript, scalable backend APIs, and performant frontend architectures. Passionate about system reliability and clean code.', rightText: '' }
      ]
    },
    {
      id: 'sec-3',
      title: 'EXPERIENCE',
      lines: [
        { id: 'line-5', kind: 'SECTION_TITLE', text: 'WORK EXPERIENCE', leftText: 'WORK EXPERIENCE', rightText: '' },
        { id: 'line-6', kind: 'SUBHEADING', text: 'Lead Frontend Engineer | Apex Cloud Solutions', leftText: 'Lead Frontend Engineer | Apex Cloud Solutions', rightText: 'Mar 2022 – Present | San Francisco, CA' },
        { id: 'line-7', kind: 'BULLET', text: 'Architected customer-facing React dashboard serving 250,000+ monthly active users with 99.98% uptime.', leftText: 'Architected customer-facing React dashboard serving 250,000+ monthly active users with 99.98% uptime.', rightText: '' },
        { id: 'line-8', kind: 'BULLET', text: 'Worked on web app speed and made frontend load faster by optimizing bundle sizes and images.', leftText: 'Worked on web app speed and made frontend load faster by optimizing bundle sizes and images.', rightText: '' },
        { id: 'line-9', kind: 'BULLET', text: 'Engineered reusable design component library in TypeScript, cutting UI delivery cycles across 4 squads by 35%.', leftText: 'Engineered reusable design component library in TypeScript, cutting UI delivery cycles across 4 squads by 35%.', rightText: '' },
        { id: 'line-10', kind: 'BULLET', text: 'Collaborated with product designers and backend engineers to define REST endpoints.', leftText: 'Collaborated with product designers and backend engineers to define REST endpoints.', rightText: '' },
        { id: 'line-11', kind: 'SUBHEADING', text: 'Software Engineer | NexaTech Systems', leftText: 'Software Engineer | NexaTech Systems', rightText: 'Jul 2019 – Feb 2022 | Austin, TX' },
        { id: 'line-12', kind: 'BULLET', text: 'Built Node.js and Express microservices processing 15M+ background events daily using queue architecture.', leftText: 'Built Node.js and Express microservices processing 15M+ background events daily using queue architecture.', rightText: '' },
        { id: 'line-13', kind: 'BULLET', text: 'Refactored legacy SQL queries, decreasing average latency from 450ms to 85ms under peak traffic.', leftText: 'Refactored legacy SQL queries, decreasing average latency from 450ms to 85ms under peak traffic.', rightText: '' },
        { id: 'line-14', kind: 'BULLET', text: 'Wrote unit and integration tests using Jest, boosting test coverage from 52% to 88%.', leftText: 'Wrote unit and integration tests using Jest, boosting test coverage from 52% to 88%.', rightText: '' }
      ]
    },
    {
      id: 'sec-4',
      title: 'SKILLS',
      lines: [
        { id: 'line-15', kind: 'SECTION_TITLE', text: 'TECHNICAL SKILLS', leftText: 'TECHNICAL SKILLS', rightText: '' },
        { id: 'line-16', kind: 'SKILL_ROW', text: 'Languages: JavaScript, TypeScript, Python, HTML5, CSS3, SQL', leftText: 'Languages: JavaScript, TypeScript, Python, HTML5, CSS3, SQL', rightText: '' },
        { id: 'line-17', kind: 'SKILL_ROW', text: 'Frameworks & Libraries: React, Node.js, Express, Next.js, Redux, Tailwind CSS', leftText: 'Frameworks & Libraries: React, Node.js, Express, Next.js, Redux, Tailwind CSS', rightText: '' },
        { id: 'line-18', kind: 'SKILL_ROW', text: 'Databases & Tools: PostgreSQL, MongoDB, Docker, Git, Jest, Webpack, Vite', leftText: 'Databases & Tools: PostgreSQL, MongoDB, Docker, Git, Jest, Webpack, Vite', rightText: '' }
      ]
    },
    {
      id: 'sec-5',
      title: 'EDUCATION',
      lines: [
        { id: 'line-19', kind: 'SECTION_TITLE', text: 'EDUCATION', leftText: 'EDUCATION', rightText: '' },
        { id: 'line-20', kind: 'SUBHEADING', text: 'Bachelor of Science in Computer Science | University of California, Berkeley', leftText: 'Bachelor of Science in Computer Science | University of California, Berkeley', rightText: 'Graduated May 2019' }
      ]
    }
  ]
};

export const INITIAL_RESUME_LINES = [
  { id: 'line-1', kind: 'NAME', text: 'ALEXANDER MORGAN', section: 'HEADER' },
  { id: 'line-2', kind: 'CONTACT', text: 'San Francisco, CA • (555) 234-5678 • alex.morgan@email.com • linkedin.com/in/alexmorgan • github.com/alexmorgan', section: 'HEADER' },
  
  { id: 'line-3', kind: 'SECTION_TITLE', text: 'PROFESSIONAL SUMMARY', section: 'SUMMARY' },
  { id: 'line-4', kind: 'PARAGRAPH', text: 'Results-driven Senior Software Engineer with 6+ years of experience architecting high-traffic web applications. Specialized in modern JavaScript/TypeScript, scalable backend APIs, and performant frontend architectures. Passionate about system reliability and clean code.', section: 'SUMMARY' },

  { id: 'line-5', kind: 'SECTION_TITLE', text: 'WORK EXPERIENCE', section: 'EXPERIENCE' },
  { id: 'line-6', kind: 'SUBHEADING', text: 'Lead Frontend Engineer | Apex Cloud Solutions', subText: 'Mar 2022 – Present | San Francisco, CA', section: 'EXPERIENCE' },
  { id: 'line-7', kind: 'BULLET', text: 'Architected customer-facing React dashboard serving 250,000+ monthly active users with 99.98% uptime.', section: 'EXPERIENCE' },
  { id: 'line-8', kind: 'BULLET', text: 'Worked on web app speed and made frontend load faster by optimizing bundle sizes and images.', section: 'EXPERIENCE' },
  { id: 'line-9', kind: 'BULLET', text: 'Engineered reusable design component library in TypeScript, cutting UI delivery cycles across 4 squads by 35%.', section: 'EXPERIENCE' },
  { id: 'line-10', kind: 'BULLET', text: 'Collaborated with product designers and backend engineers to define REST endpoints.', section: 'EXPERIENCE' },

  { id: 'line-11', kind: 'SUBHEADING', text: 'Software Engineer | NexaTech Systems', subText: 'Jul 2019 – Feb 2022 | Austin, TX', section: 'EXPERIENCE' },
  { id: 'line-12', kind: 'BULLET', text: 'Built Node.js and Express microservices processing 15M+ background events daily using queue architecture.', section: 'EXPERIENCE' },
  { id: 'line-13', kind: 'BULLET', text: 'Refactored legacy SQL queries, decreasing average latency from 450ms to 85ms under peak traffic.', section: 'EXPERIENCE' },
  { id: 'line-14', kind: 'BULLET', text: 'Wrote unit and integration tests using Jest, boosting test coverage from 52% to 88%.', section: 'EXPERIENCE' },

  { id: 'line-15', kind: 'SECTION_TITLE', text: 'TECHNICAL SKILLS', section: 'SKILLS' },
  { id: 'line-16', kind: 'SKILL_ROW', text: 'Languages: JavaScript, TypeScript, Python, HTML5, CSS3, SQL', section: 'SKILLS' },
  { id: 'line-17', kind: 'SKILL_ROW', text: 'Frameworks & Libraries: React, Node.js, Express, Next.js, Redux, Tailwind CSS', section: 'SKILLS' },
  { id: 'line-18', kind: 'SKILL_ROW', text: 'Databases & Tools: PostgreSQL, MongoDB, Docker, Git, Jest, Webpack, Vite', section: 'SKILLS' },

  { id: 'line-19', kind: 'SECTION_TITLE', text: 'EDUCATION', section: 'EDUCATION' },
  { id: 'line-20', kind: 'SUBHEADING', text: 'Bachelor of Science in Computer Science | University of California, Berkeley', subText: 'Graduated May 2019', section: 'EDUCATION' }
];

export const INITIAL_RECOMMENDATIONS = [
  {
    id: 'rec-1',
    targetLineId: 'line-8',
    category: 'Keywords & Metrics',
    impact: 'High',
    rationale: 'Job description explicitly requires Core Web Vitals optimization (LCP, FID). Replace vague wording "worked on web app speed" with quantified impact and target ATS keywords.',
    originalText: 'Worked on web app speed and made frontend load faster by optimizing bundle sizes and images.',
    proposedText: 'Optimized Core Web Vitals (LCP improved by 42%) and code-splitting, slashing initial bundle size by 1.8MB.',
    status: 'pending' // pending | accepted | rejected
  },
  {
    id: 'rec-2',
    targetLineId: 'line-10',
    category: 'Content & Keywords',
    impact: 'High',
    rationale: 'Target job demands GraphQL and REST API design experience. Specifying GraphQL API contracts will increase ATS parser score significantly.',
    originalText: 'Collaborated with product designers and backend engineers to define REST endpoints.',
    proposedText: 'Partnered with cross-functional teams to design high-throughput REST and GraphQL API contracts.',
    status: 'pending'
  },
  {
    id: 'rec-3',
    targetLineId: 'line-18',
    category: 'Keywords',
    impact: 'Medium',
    rationale: 'The target role lists Redis and CI/CD as critical qualifications. Adding these matching technologies directly into your technical skills row.',
    originalText: 'Databases & Tools: PostgreSQL, MongoDB, Docker, Git, Jest, Webpack, Vite',
    proposedText: 'Databases & Tools: PostgreSQL, Redis, Docker, CI/CD, Git, Jest, Webpack, Vite',
    status: 'pending'
  },
  {
    id: 'rec-4',
    targetLineId: 'line-4',
    category: 'Formatting & ATS Impact',
    impact: 'Medium',
    rationale: 'Injecting high-priority target role keywords (Cloud deployments, Microservices) into the summary to maximize first-pass ATS relevance match.',
    originalText: 'Results-driven Senior Software Engineer with 6+ years of experience architecting high-traffic web applications. Specialized in modern JavaScript/TypeScript, scalable backend APIs, and performant frontend architectures. Passionate about system reliability and clean code.',
    proposedText: 'Results-driven Senior Full-Stack Engineer with 6+ years delivering distributed cloud microservices and responsive web applications using React, Node.js, and TypeScript.',
    status: 'pending'
  }
];

export const INITIAL_KEYWORD_MATCH = {
  score: 74,
  matchedCount: 14,
  totalCount: 19,
  verdict: 'Strong Match (74%)',
  verdictDescription: 'Good keyword alignment. Adding 3 missing technical terms and metric-driven impact will boost ATS pass rate past 90%.',
  matchedKeywords: ['React', 'Node.js', 'Express', 'TypeScript', 'PostgreSQL', 'Docker', 'Jest', 'REST APIs', 'Scalable'],
  missingKeywords: [
    { name: 'GraphQL', importance: 'Critical' },
    { name: 'Core Web Vitals (LCP)', importance: 'Critical' },
    { name: 'Redis', importance: 'High' },
    { name: 'CI/CD Pipelines', importance: 'High' },
    { name: 'Microservices', importance: 'Medium' }
  ]
};

