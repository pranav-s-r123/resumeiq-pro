export interface ResumeAnalysisResult {
  atsScore: number;
  jobMatchScore: number | null;
  overallGrade: string;
  skillsFound: string[];
  skillsMissing: string[];
  keywordsFound: string[];
  keywordsMissing: string[];
  aiSuggestions: string[];
}

const TECHNICAL_SKILLS = [
  "JavaScript",
  "TypeScript",
  "Python",
  "Java",
  "C++",
  "C#",
  "Go",
  "Rust",
  "SQL",
  "HTML",
  "CSS",
  "React",
  "Next.js",
  "Angular",
  "Vue.js",
  "Node.js",
  "Express",
  "Django",
  "Flask",
  "Spring Boot",
  "Tailwind CSS",
  "GraphQL",
  "REST API",
  "PostgreSQL",
  "MySQL",
  "MongoDB",
  "Redis",
  "Supabase",
  "Firebase",
  "AWS",
  "Azure",
  "GCP",
  "Docker",
  "Kubernetes",
  "CI/CD",
  "Git",
  "GitHub",
  "Linux",
  "Microservices",
  "System Design",
  "Machine Learning",
  "Deep Learning",
  "Data Analysis",
  "Pandas",
  "NumPy",
  "TensorFlow",
  "PyTorch",
  "Jest",
  "Cypress",
  "Playwright",
  "Unit Testing",
  "Agile",
  "Scrum",
  "Figma",
];

const SOFT_SKILLS = [
  "Leadership",
  "Communication",
  "Problem Solving",
  "Teamwork",
  "Collaboration",
  "Project Management",
  "Mentoring",
  "Time Management",
  "Adaptability",
  "Critical Thinking",
];

const ACTION_VERBS = [
  "achieved",
  "architected",
  "automated",
  "built",
  "collaborated",
  "created",
  "delivered",
  "deployed",
  "designed",
  "developed",
  "engineered",
  "enhanced",
  "established",
  "executed",
  "implemented",
  "improved",
  "increased",
  "integrated",
  "launched",
  "led",
  "managed",
  "mentored",
  "migrated",
  "optimized",
  "orchestrated",
  "reduced",
  "refactored",
  "resolved",
  "scaled",
  "spearheaded",
  "streamlined",
  "tested",
];

const STOPWORDS = new Set([
  "ability",
  "about",
  "above",
  "across",
  "after",
  "again",
  "against",
  "all",
  "also",
  "am",
  "an",
  "and",
  "any",
  "are",
  "as",
  "at",
  "be",
  "because",
  "been",
  "before",
  "being",
  "below",
  "between",
  "both",
  "but",
  "by",
  "can",
  "could",
  "did",
  "do",
  "does",
  "doing",
  "down",
  "during",
  "each",
  "etc",
  "experience",
  "few",
  "for",
  "from",
  "further",
  "good",
  "great",
  "had",
  "has",
  "have",
  "having",
  "he",
  "her",
  "here",
  "hers",
  "herself",
  "him",
  "himself",
  "his",
  "how",
  "i",
  "if",
  "in",
  "including",
  "into",
  "is",
  "it",
  "its",
  "itself",
  "job",
  "just",
  "knowledge",
  "like",
  "looking",
  "may",
  "me",
  "more",
  "most",
  "must",
  "my",
  "myself",
  "need",
  "no",
  "nor",
  "not",
  "now",
  "of",
  "off",
  "on",
  "once",
  "only",
  "or",
  "other",
  "our",
  "ours",
  "ourselves",
  "out",
  "over",
  "own",
  "position",
  "preferred",
  "required",
  "requirements",
  "responsibilities",
  "role",
  "same",
  "seeking",
  "she",
  "should",
  "skills",
  "so",
  "some",
  "strong",
  "such",
  "than",
  "that",
  "the",
  "their",
  "theirs",
  "them",
  "themselves",
  "then",
  "there",
  "these",
  "they",
  "this",
  "those",
  "through",
  "to",
  "too",
  "under",
  "understanding",
  "until",
  "up",
  "using",
  "very",
  "was",
  "we",
  "were",
  "what",
  "when",
  "where",
  "which",
  "while",
  "who",
  "whom",
  "why",
  "will",
  "with",
  "work",
  "working",
  "would",
  "years",
  "you",
  "your",
  "yours",
  "yourself",
]);

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function containsTerm(text: string, term: string): boolean {
  const escaped = escapeRegex(term);
  const pattern = new RegExp(`(?<![a-zA-Z0-9])${escaped}(?![a-zA-Z0-9])`, "i");
  return pattern.test(text);
}

export function scoreToGrade(score: number): string {
  if (score >= 85) return "A";
  if (score >= 70) return "B";
  if (score >= 55) return "C";
  return "D";
}

export function deduplicateStrings(items: unknown, fallback: string[]): string[] {
  if (!Array.isArray(items)) return fallback;
  const seen = new Set<string>();
  const cleaned: string[] = [];
  for (const item of items) {
    if (typeof item !== "string") continue;
    const trimmed = item.trim();
    if (!trimmed) continue;
    const key = trimmed.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      cleaned.push(trimmed);
    }
  }
  return cleaned.length > 0 ? cleaned : fallback;
}

function extractJdKeywords(jobDescription: string): string[] {
  const catalogMatches = [...TECHNICAL_SKILLS, ...SOFT_SKILLS].filter((skill) =>
    containsTerm(jobDescription, skill)
  );

  const wordCounts = new Map<string, number>();
  const tokens = jobDescription
    .toLowerCase()
    .replace(/[^a-z0-9+#.\-/\s]/g, " ")
    .split(/\s+/)
    .map((w) => w.replace(/^[.\-/]+|[.\-/]+$/g, ""))
    .filter((w) => w.length >= 3 && !STOPWORDS.has(w) && !/^\d+$/.test(w));

  for (const token of tokens) {
    wordCounts.set(token, (wordCounts.get(token) || 0) + 1);
  }

  const topWords = Array.from(wordCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 15)
    .map(([word]) => word);

  return deduplicateStrings([...catalogMatches, ...topWords], []);
}

export function analyzeResumeLocally(
  resumeText: string,
  jobDescription = ""
): ResumeAnalysisResult {
  const normalized = resumeText.replace(/\s+/g, " ").trim();
  const words = normalized.split(/\s+/).filter(Boolean);
  const wordCount = words.length;
  const trimmedJd = jobDescription.trim();

  // 1. Contact details & profile links (max 15 pts)
  const hasEmail = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/.test(normalized);
  const hasPhone = /(?:\+?\d{1,3}[\s.-]?)?(?:\(?\d{3}\)?[\s.-]?\d{3}[\s.-]?\d{4}|\d{10})/.test(normalized);
  const hasProfileLink = /(linkedin\.com|github\.com|portfolio|gitlab\.com)/i.test(normalized);

  let contactScore = 0;
  if (hasEmail) contactScore += 6;
  if (hasPhone) contactScore += 5;
  if (hasProfileLink) contactScore += 4;

  // 2. Standard ATS section headings (max 25 pts)
  const hasExperience = /\b(experience|employment|work history|career|internship)\b/i.test(normalized);
  const hasEducation = /\b(education|university|college|bachelor|master|b\.tech|b\.s\.|m\.s\.|degree)\b/i.test(normalized);
  const hasSkillsSection = /\b(skills|technologies|technical stack|competencies|proficiencies)\b/i.test(normalized);
  const hasProjectsOrSummary = /\b(projects|summary|objective|profile|certifications|achievements)\b/i.test(normalized);

  let sectionScore = 0;
  if (hasExperience) sectionScore += 8;
  if (hasEducation) sectionScore += 6;
  if (hasSkillsSection) sectionScore += 6;
  if (hasProjectsOrSummary) sectionScore += 5;

  // 3. Action verbs & measurable achievements (max 25 pts)
  const actionVerbsFound = ACTION_VERBS.filter((verb) => containsTerm(normalized, verb));
  const metricMatches =
    normalized.match(/\b\d+(?:\.\d+)?%|\$\d+[\d,.]*[kmb]?|\b\d+\+\s*(?:years|yrs|projects|users|clients|engineers)?/gi) || [];

  const verbScore = Math.min(12, actionVerbsFound.length * 2);
  const metricScore = Math.min(13, metricMatches.length * 3);
  const impactScore = verbScore + metricScore;

  // 4. Skills & keywords extraction (max 20 pts)
  const techFound = TECHNICAL_SKILLS.filter((skill) => containsTerm(normalized, skill));
  const softFound = SOFT_SKILLS.filter((skill) => containsTerm(normalized, skill));
  const allSkillsFound = [...techFound, ...softFound];

  const skillDepthScore = Math.min(20, techFound.length * 2 + softFound.length);

  // 5. Length & readability (max 15 pts)
  let lengthScore = 4;
  if (wordCount >= 250 && wordCount <= 1100) {
    lengthScore = 15;
  } else if (wordCount >= 120 && wordCount < 250) {
    lengthScore = 10;
  } else if (wordCount > 1100 && wordCount <= 1800) {
    lengthScore = 12;
  } else if (wordCount >= 50) {
    lengthScore = 7;
  }

  // Job Description matching
  let jobMatchScore: number | null = null;
  let skillsMissing: string[] = [];
  let keywordsFound: string[] = [];
  let keywordsMissing: string[] = [];

  if (trimmedJd.length > 0) {
    const jdKeywords = extractJdKeywords(trimmedJd);
    const matchedJd = jdKeywords.filter((kw) => containsTerm(normalized, kw));
    const missingJd = jdKeywords.filter((kw) => !containsTerm(normalized, kw));

    const matchRatio = jdKeywords.length > 0 ? matchedJd.length / jdKeywords.length : 0.5;
    jobMatchScore = Math.max(20, Math.min(98, Math.round(25 + matchRatio * 70)));

    const jdSkillsMissing = [...TECHNICAL_SKILLS, ...SOFT_SKILLS].filter(
      (skill) => containsTerm(trimmedJd, skill) && !containsTerm(normalized, skill)
    );

    skillsMissing =
      jdSkillsMissing.length > 0
        ? jdSkillsMissing.slice(0, 8)
        : missingJd.slice(0, 5);
    keywordsFound = deduplicateStrings([...matchedJd, ...techFound.slice(0, 8)], ["Resume"]);
    keywordsMissing = missingJd.slice(0, 8);
  } else {
    keywordsFound = deduplicateStrings(
      [...techFound, ...actionVerbsFound.slice(0, 5)],
      words.slice(0, 5)
    ).slice(0, 12);

    const recommendedMissing = [
      ...TECHNICAL_SKILLS.filter((s) => !containsTerm(normalized, s)).slice(0, 3),
      ...SOFT_SKILLS.filter((s) => !containsTerm(normalized, s)).slice(0, 2),
    ];
    skillsMissing = recommendedMissing.slice(0, 5);

    const atsMissingKeywords: string[] = [];
    if (metricMatches.length === 0) atsMissingKeywords.push("Quantified Metrics (%)");
    if (!hasProfileLink) atsMissingKeywords.push("LinkedIn / GitHub URL");
    if (!containsTerm(normalized, "Testing") && !containsTerm(normalized, "Unit Testing")) {
      atsMissingKeywords.push("Testing / QA");
    }
    if (!containsTerm(normalized, "CI/CD")) atsMissingKeywords.push("CI/CD");
    if (!containsTerm(normalized, "System Design")) atsMissingKeywords.push("System Design");
    keywordsMissing = atsMissingKeywords.slice(0, 5);
  }

  const rawScore = contactScore + sectionScore + impactScore + skillDepthScore + lengthScore;
  const atsScore = Math.max(25, Math.min(96, Math.round(rawScore)));
  const overallGrade = scoreToGrade(atsScore);

  // Tailored suggestions based on actual gaps found in this resume
  const suggestions: string[] = [];
  if (!hasEmail || !hasPhone) {
    suggestions.push(
      "Include complete contact details (professional email and phone number) clearly in your resume header."
    );
  }
  if (!hasProfileLink) {
    suggestions.push(
      "Add clickable LinkedIn, GitHub, or portfolio links so recruiters and ATS parsers can verify your work."
    );
  }
  if (metricMatches.length < 2) {
    suggestions.push(
      "Add quantifiable results and metrics (e.g., 'Reduced API latency by 35%' or 'Managed a team of 5') to strengthen your impact."
    );
  }
  if (actionVerbsFound.length < 4) {
    suggestions.push(
      "Start bullet points with strong action verbs such as 'Architected', 'Implemented', 'Optimized', or 'Led'."
    );
  }
  if (!hasExperience || !hasEducation || !hasSkillsSection) {
    const missingSections = [
      !hasExperience ? "Experience" : null,
      !hasSkillsSection ? "Skills" : null,
      !hasEducation ? "Education" : null,
    ].filter(Boolean);
    suggestions.push(
      `Use clear, standard ATS section headings for: ${missingSections.join(", ")}.`
    );
  }
  if (wordCount < 200) {
    suggestions.push(
      "Your resume text appears brief—expand on your project responsibilities, technical stack, and measurable outcomes."
    );
  }
  if (trimmedJd.length > 0 && keywordsMissing.length > 0) {
    suggestions.push(
      `Incorporate relevant keywords from the job description where accurate, such as: ${keywordsMissing
        .slice(0, 4)
        .join(", ")}.`
    );
  }
  if (suggestions.length < 3) {
    suggestions.push(
      "Keep formatting clean with single-column text and standard bullet points so ATS software parses every section accurately."
    );
  }

  return {
    atsScore,
    jobMatchScore,
    overallGrade,
    skillsFound: deduplicateStrings(allSkillsFound, ["Communication", "Problem Solving"]).slice(0, 14),
    skillsMissing: deduplicateStrings(skillsMissing, ["System Design", "Testing", "Leadership"]),
    keywordsFound: deduplicateStrings(keywordsFound, ["Experience", "Skills"]).slice(0, 14),
    keywordsMissing: deduplicateStrings(keywordsMissing, ["Quantified Metrics", "CI/CD"]),
    aiSuggestions: suggestions.slice(0, 6),
  };
}
