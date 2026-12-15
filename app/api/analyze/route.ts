import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { extractPdfText } from "@/lib/pdf-helper";
import {
  analyzeResumeLocally,
  deduplicateStrings,
  scoreToGrade,
  type ResumeAnalysisResult,
} from "@/lib/ats-analyzer";

async function callGroq(prompt: string) {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) {
    throw new Error("GROQ_API_KEY is not configured");
  }

  const res = await fetch(
    "https://api.groq.com/openai/v1/chat/completions",
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "llama-3.3-70b-versatile",
        messages: [{ role: "user", content: prompt }],
        temperature: 0.2,
      }),
    }
  );

  if (!res.ok) {
    const error = await res.text();
    console.error("Groq Error:", error);
    throw new Error(`Groq API failed (${res.status})`);
  }

  return res.json();
}

function safeParseJSON(text: string) {
  try {
    return JSON.parse(text);
  } catch {
    const match = text.match(/\{[\s\S]*\}/);
    if (!match) throw new Error("Invalid AI response");

    return JSON.parse(
      match[0]
        .replace(/'/g, '"')
        .replace(/,\s*}/g, "}")
        .replace(/,\s*]/g, "]")
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    // 1. Resolve authenticated Supabase user (Bearer token first, cookie fallback)
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
    const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
    const authHeader = request.headers.get("authorization");
    const bearerToken = authHeader?.match(/^Bearer\s+(.+)$/i)?.[1]?.trim();

    let dbClient: ReturnType<typeof createClient<any>> | ReturnType<typeof createServerClient<any>>;
    let user: { id: string } | null = null;

    if (bearerToken) {
      const tokenClient = createClient(supabaseUrl, supabaseAnonKey, {
        global: {
          headers: {
            Authorization: `Bearer ${bearerToken}`,
          },
        },
      });
      const { data } = await tokenClient.auth
        .getUser(bearerToken)
        .catch(() => ({ data: { user: null } }));
      user = data.user;
      dbClient = tokenClient;
    } else {
      const cookieStore = cookies();
      const cookieClient = createServerClient(supabaseUrl, supabaseAnonKey, {
        cookies: {
          getAll() {
            return cookieStore.getAll();
          },
          setAll(cookiesToSet) {
            try {
              cookiesToSet.forEach(({ name, value, options }) => {
                cookieStore.set(name, value, options);
              });
            } catch {
              // Route handlers expose ReadonlyRequestCookies in Next 13.5
            }
          },
        },
      });
      const { data } = await cookieClient.auth
        .getUser()
        .catch(() => ({ data: { user: null } }));
      user = data.user;
      dbClient = cookieClient;
    }

    // 2. Parse Form Data
    const formData = await request.formData();
    const file = formData.get("resume") as File | null;
    const jobDescription =
      ((formData.get("jobDescription") as string) || "").trim();

    if (!file) {
      return NextResponse.json(
        { error: "No resume file provided" },
        { status: 400 }
      );
    }

    // 3. Extract text from PDF
    const buffer = Buffer.from(await file.arrayBuffer());
    const extractedText = await extractPdfText(buffer);
    const resumeText = extractedText.slice(0, 8000);

    if (resumeText.length < 20) {
      return NextResponse.json(
        {
          error:
            "Could not extract readable text from this PDF. Please upload a text-based PDF rather than a scanned image.",
        },
        { status: 400 }
      );
    }

    // 4. Analyze using Groq AI when available, falling back to local resume-based ATS scoring
    const localBaseline = analyzeResumeLocally(resumeText, jobDescription);
    let analysisResult: ResumeAnalysisResult = localBaseline;

    const prompt = `
You are an expert ATS (Applicant Tracking System) Resume Analyzer.
Analyze the resume text carefully and return ONLY valid JSON matching this exact structure:
{
  "atsScore": number,
  "jobMatchScore": ${jobDescription ? "number" : "null"},
  "overallGrade": "A" | "B" | "C" | "D",
  "skillsFound": string[],
  "skillsMissing": string[],
  "keywordsFound": string[],
  "keywordsMissing": string[],
  "aiSuggestions": string[]
}

Rules:
- Base every score, skill, keyword, and suggestion strictly on the provided Resume${jobDescription ? " and Job Description" : ""}.
- atsScore: integer 0-100 reflecting formatting/section structure, contact info, quantified achievements, action verbs, and skill depth.
- ${jobDescription ? "jobMatchScore: integer 0-100 reflecting match against the Job Description." : "jobMatchScore: null (no job description provided)."}
- overallGrade: "A" (85+), "B" (70-84), "C" (55-69), or "D" (<55).
- Provide 4-12 specific items in skillsFound, 3-8 in skillsMissing, 4-12 in keywordsFound, 3-8 in keywordsMissing, and 3-6 actionable aiSuggestions.

Resume:
${resumeText}
${jobDescription ? `\nJob Description:\n${jobDescription}` : ""}
`;

    try {
      const groqData = await callGroq(prompt);
      const responseText =
        groqData?.choices?.[0]?.message?.content || "";

      if (responseText) {
        const parsed = safeParseJSON(responseText);
        const parsedAts = Number(parsed.atsScore);
        const atsScore = Number.isFinite(parsedAts)
          ? Math.max(0, Math.min(100, Math.round(parsedAts)))
          : localBaseline.atsScore;

        const parsedJobMatch = Number(parsed.jobMatchScore);
        const jobMatchScore = jobDescription
          ? Number.isFinite(parsedJobMatch)
            ? Math.max(0, Math.min(100, Math.round(parsedJobMatch)))
            : localBaseline.jobMatchScore
          : null;

        const validGrades = new Set(["A", "B", "C", "D"]);
        const overallGrade = validGrades.has(parsed.overallGrade)
          ? parsed.overallGrade
          : scoreToGrade(atsScore);

        analysisResult = {
          atsScore,
          jobMatchScore,
          overallGrade,
          skillsFound: deduplicateStrings(
            parsed.skillsFound,
            localBaseline.skillsFound
          ),
          skillsMissing: deduplicateStrings(
            parsed.skillsMissing,
            localBaseline.skillsMissing
          ),
          keywordsFound: deduplicateStrings(
            parsed.keywordsFound,
            localBaseline.keywordsFound
          ),
          keywordsMissing: deduplicateStrings(
            parsed.keywordsMissing,
            localBaseline.keywordsMissing
          ),
          aiSuggestions: deduplicateStrings(
            parsed.aiSuggestions,
            localBaseline.aiSuggestions
          ),
        };
      }
    } catch (groqErr) {
      console.warn(
        "Groq unavailable, using local resume-based ATS analysis:",
        groqErr instanceof Error ? groqErr.message : groqErr
      );
    }

    // 5. Persist history to Supabase when authenticated
    let savedToHistory = false;
    if (user?.id) {
      try {
        const { error } = await dbClient
          .from("resume_history")
          .insert([
            {
              user_id: user.id,
              file_name: file.name,
              ats_score: analysisResult.atsScore,
              job_match_score: analysisResult.jobMatchScore,
              overall_grade: analysisResult.overallGrade,
            },
          ])
          .select();

        if (error) {
          console.warn("Supabase insert warning:", error.message);
        } else {
          savedToHistory = true;
        }
      } catch (dbErr) {
        console.warn("Supabase history save skipped:", dbErr);
      }
    }

    // 6. Return Analysis Results
    return NextResponse.json({
      fileName: file.name,
      analyzedAt: new Date().toISOString(),
      savedToHistory,
      ...analysisResult,
    });
  } catch (error) {
    console.error("Analyze route error:", error);
    return NextResponse.json(
      { error: "Failed to analyze resume" },
      { status: 500 }
    );
  }
}
