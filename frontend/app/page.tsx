"use client";

import React, { useState, useEffect, useRef, useMemo } from "react";
import {
  UploadCloud,
  FileText,
  Settings,
  Brain,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  ChevronRight,
  Lock,
  Edit3,
  Trash2,
  BookOpen,
  Download,
  Sparkles,
  RefreshCw,
  Check,
  FileCode,
  FileCheck,
  User,
  GraduationCap
} from "lucide-react";
import { mockDocuments } from "./mockData";
import {
  ApiQuestion,
  GenerateQuizResponse,
  Question,
  SourceParagraph,
  MockDocument,
  ExamConfig,
  AppState,
  WorkspaceRole,
  QuizStatus,
} from "./types";
import SettingsModal from "./components/SettingsModal";
import { useLanguage } from "./context/LanguageContext";
import { useSettings } from "./context/SettingsContext";

// --- Flask API Configuration ---
const API_BASE = "http://localhost:5000";
const ANALYSIS_STEPS = [
  { title: "Extracting Source Text", desc: "Reading supported files and preserving their filenames." },
  { title: "Building Citable Segments", desc: "Creating stable source IDs for the exact context sent to the model." },
  { title: "Generating Draft Questions", desc: "Requesting questions, answers, and verbatim supporting evidence." },
  { title: "Checking Evidence Links", desc: "Matching every citation and quote against the extracted source text." },
  { title: "Preparing Review Workspace", desc: "Quarantining items that require educator review." },
];

/**
 * Map a Flask API question to the frontend Question format.
 * Flask uses: { id, type, question, options: {A,B,C,D}, correct_answer, explanation }
 * Frontend expects: { id, type, questionText, options: string[], correctAnswer, citation, explanation }
 */
function mapFlaskQuestionToFrontend(q: ApiQuestion, idx: number): Question {
  // Map question type from Flask format to frontend format
  const typeMap: Record<string, Question["type"]> = {
    "multiple_choice": "multiple-choice",
    "fill_in_blank": "fill-in-the-blank",
    "short_answer": "short-answer",
  };

  // Map options from {A: "...", B: "...", ...} to string[]
  let options: string[] | undefined;
  let optionMap: Record<string, string> | undefined;
  if (q.options && typeof q.options === "object" && !Array.isArray(q.options)) {
    optionMap = q.options;
    const sortedKeys = Object.keys(optionMap).sort();
    options = sortedKeys.map((key) => optionMap?.[key] ?? "");
  } else if (Array.isArray(q.options)) {
    options = q.options;
  }

  const rawCorrectAnswer = q.correct_answer || q.correctAnswer || "";
  const answerKey = rawCorrectAnswer.trim().toUpperCase();
  const keyedAnswer = optionMap?.[answerKey];
  const indexedAnswer = options && /^[A-D]$/.test(answerKey)
    ? options[answerKey.charCodeAt(0) - 65]
    : undefined;
  const evidence = (q.evidence || []).map((item) => ({
    sourceId: item.source_id || "",
    quote: item.quote || "",
    sourceFile: item.source_file,
    verified: item.verified === true,
    reason: item.reason,
  }));
  const groundingStatus = q.grounding_status || "needs_review";

  return {
    id: q.id?.toString() || `gen-q${idx + 1}`,
    type: typeMap[q.type || ""] || "multiple-choice",
    questionText: q.question || q.questionText || "",
    options: options,
    correctAnswer: keyedAnswer || indexedAnswer || rawCorrectAnswer,
    citation: q.citation || evidence[0]?.sourceId || "",
    explanation: q.explanation || "",
    evidence,
    groundingStatus,
    groundingReason: q.grounding_reason || "This question has not passed the evidence checks.",
    citationVerified: q.citation_verified === true,
    schemaValid: q.schema_valid === true,
    outOfBounds: q.out_of_bounds ?? groundingStatus !== "evidence_linked",
    curriculumAligned: groundingStatus === "evidence_linked",
  };
}

export default function Home() {
  // Contexts
  const { t } = useLanguage();
  const { defaults } = useSettings();

  // App States
  const [appState, setAppState] = useState<AppState>("upload");
  const [selectedDoc, setSelectedDoc] = useState<MockDocument | null>(null);
  const [customFiles, setCustomFiles] = useState<{ name: string; size: string }[]>([]);
  const [customFileObjects, setCustomFileObjects] = useState<File[]>([]);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);

  // Configuration State (initialized from defaults)
  const [config, setConfig] = useState<ExamConfig>({
    questionCount: defaults.questionCount,
    difficulty: "medium",
    strictness: "absolute-grounded",
    mode: defaults.mode,
    types: {
      multipleChoice: defaults.types.multipleChoice,
      shortAnswer: defaults.types.shortAnswer,
      fillInTheBlank: defaults.types.fillInTheBlank,
    }
  });

  // Analyzing State Simulation
  const [analysisProgress, setAnalysisProgress] = useState(0);
  const [analysisLogs, setAnalysisLogs] = useState<string[]>([]);
  const analysisStep = Math.min(
    Math.floor((analysisProgress / 100) * ANALYSIS_STEPS.length),
    ANALYSIS_STEPS.length - 1,
  );
  const logsEndRef = useRef<HTMLDivElement>(null);

  // Workspace State
  const [activeRole, setActiveRole] = useState<WorkspaceRole>("student");
  const [questions, setQuestions] = useState<Question[]>([]);
  const [activeParagraphId, setActiveParagraphId] = useState<string | null>(null);
  const leftPanelRef = useRef<HTMLDivElement>(null);

  // Student State
  const [studentAnswers, setStudentAnswers] = useState<Record<string, string>>({});
  const [quizStatus, setQuizStatus] = useState<QuizStatus>("idle");
  const [studentScore, setStudentScore] = useState<number>(0);

  // Educator State
  const [editingQuestionId, setEditingQuestionId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<Question | null>(null);
  const [exportSuccess, setExportSuccess] = useState<string | null>(null);
  const studentQuestions = useMemo(
    () => questions.filter((question) => !question.outOfBounds),
    [questions],
  );

  // --- Handlers & Actions ---
  const handleSelectMockDoc = (docId: string) => {
    const doc = mockDocuments.find(d => d.id === docId);
    if (doc) {
      const demoQuestions = doc.questions.map((question) => ({
        ...question,
        groundingStatus: "not_checked" as const,
        groundingReason: question.outOfBounds
          ? "Preset demo item marked for educator review."
          : "Preset demo item; it has not passed the live server evidence check.",
        citationVerified: false,
        curriculumAligned: false,
      }));
      const demoDocument = { ...doc, questions: demoQuestions };
      setSelectedDoc(demoDocument);
      setQuestions(demoQuestions);
      // Sync config with user's default settings from SettingsContext
      setConfig({
        questionCount: defaults.questionCount,
        difficulty: "medium",
        strictness: "absolute-grounded",
        mode: defaults.mode,
        types: {
          multipleChoice: defaults.types.multipleChoice,
          shortAnswer: defaults.types.shortAnswer,
          fillInTheBlank: defaults.types.fillInTheBlank,
        },
      });
      setAppState("config");
    }
  };

  const handleCustomFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const MAX_PER_FILE = 25 * 1024 * 1024;   // 25 MB
    const MAX_TOTAL = 500 * 1024 * 1024;      // 500 MB

    // Check per-file size
    const oversized = Array.from(files).filter(f => f.size > MAX_PER_FILE);
    if (oversized.length > 0) {
      alert(
        `The following file(s) exceed the 25 MB per-file limit:\n` +
        oversized.map(f => `${f.name} (${(f.size / 1024 / 1024).toFixed(1)} MB)`).join("\n") +
        `\n\nPlease reduce file sizes and try again.`
      );
      e.target.value = ""; // reset input
      return;
    }

    // Check total size
    const totalSize = Array.from(files).reduce((sum, f) => sum + f.size, 0);
    if (totalSize > MAX_TOTAL) {
      alert(
        `Total upload size (${(totalSize / 1024 / 1024).toFixed(1)} MB) exceeds the 500 MB limit.\n` +
        `Please reduce the total size and try again.`
      );
      e.target.value = ""; // reset input
      return;
    }

    const fileList = Array.from(files);
    const fileInfos = fileList.map(f => ({
      name: f.name,
      size: `${(f.size / 1024 / 1024).toFixed(2)} MB`
    }));

    setCustomFiles(fileInfos);
    setCustomFileObjects(fileList);

    // Build a placeholder document listing all uploaded files
    const totalSizeStr = `${(totalSize / 1024 / 1024).toFixed(2)} MB`;
    const placeholderDoc: MockDocument = {
      id: "custom-doc",
      title: fileList.map(f => f.name.replace(/\.[^/.]+$/, "")).join(", "),
      description: `${fileList.length} file(s) uploaded — to be analyzed by the Gemini AI Flask backend.`,
      fileName: fileList.map(f => f.name).join(", "),
      fileSize: totalSizeStr,
      paragraphs: [],
      questions: []
    };
    setSelectedDoc(placeholderDoc);
    // Sync config with user's default settings from SettingsContext
    setConfig({
      questionCount: defaults.questionCount,
      difficulty: "medium",
      strictness: "absolute-grounded",
      mode: defaults.mode,
      types: {
        multipleChoice: defaults.types.multipleChoice,
        shortAnswer: defaults.types.shortAnswer,
        fillInTheBlank: defaults.types.fillInTheBlank,
      },
    });
    setAppState("config");
  };

  const handleStartAnalysis = async () => {
    const hasQuestionType = Object.values(config.types).some(Boolean);
    if (!hasQuestionType) {
      alert("Select at least one question format before generating.");
      return;
    }

    setAppState("analyzing");
    setAnalysisProgress(0);

    if (selectedDoc?.id === "custom-doc" && customFileObjects.length > 0) {
      setAnalysisLogs([
        `[SYSTEM] Contacting Flask backend at ${API_BASE}...`,
        `[SYSTEM] Source: ${customFileObjects.length} file(s) — ${customFileObjects.map(f => f.name).join(", ")} (${(customFileObjects.reduce((s, f) => s + f.size, 0) / 1024).toFixed(1)} KB total)`,
        config.mode === "formula_practice" ? "[MODE] Formula Practice mode — generating formula application exercises." : "[MODE] Theory mode — generating knowledge-based questions.",
        "[SYSTEM] Uploading file bytes to Gemini AI backend..."
      ]);

      // Slowly increment progress to 90% while waiting for API response
      const progressInterval = setInterval(() => {
        setAnalysisProgress((prev) => {
          if (prev < 90) return prev + 5;
          return prev;
        });
      }, 150);

      try {
        const formData = new FormData();
        customFileObjects.forEach((file) => {
          formData.append("files", file);
        });
        formData.append("question_count", config.questionCount.toString());
        formData.append("mode", config.mode);

        // Map question types from frontend config to Flask API format
        const flaskTypes: string[] = [];
        if (config.types.multipleChoice) flaskTypes.push("multiple_choice");
        if (config.types.shortAnswer) flaskTypes.push("short_answer");
        if (config.types.fillInTheBlank) flaskTypes.push("fill_in_blank");
        flaskTypes.forEach((t) => formData.append("question_types", t));

        const response = await fetch(`${API_BASE}/api/generate`, {
          method: "POST",
          body: formData,
        });

        const data = await response.json() as GenerateQuizResponse;

        if (!response.ok || !data.success) {
          throw new Error(data.error || `Server returned error status: ${response.status}`);
        }

        clearInterval(progressInterval);
        setAnalysisProgress(100);
        const evidenceLinked = data.grounding_summary?.evidence_linked || 0;
        const needsReview = data.grounding_summary?.needs_review || 0;
        const contextLog = data.context
          ? `[CONTEXT] Included ${data.context.segments_included}/${data.context.segments_available} source segments${data.context.truncated ? " (context limit reached)." : "."}`
          : "[CONTEXT] Source-segment metadata was not returned.";
        setAnalysisLogs((prev) => [
          ...prev,
          "[OK] Gemini AI response received and parsed.",
          `[SYSTEM] Generated ${data.questions?.length || 0} questions from the uploaded content (mode: ${config.mode === "formula_practice" ? "Formula Practice" : "Theory"}).`,
          contextLog,
          `[EVIDENCE CHECK] ${evidenceLinked} linked; ${needsReview} quarantined for educator review.`,
          "[OK] Analysis complete! Loading workspace..."
        ]);

        // Map Flask response questions to frontend format
        const mappedQuestions: Question[] = (data.questions || []).map((q, i) =>
          mapFlaskQuestionToFrontend(q, i)
        );
        const sourceParagraphs: SourceParagraph[] = (data.source_segments || []).map((segment) => ({
          id: segment.id,
          text: segment.text,
          sourceFile: segment.source_file,
        }));

        // Construct the custom MockDocument with backend data
        const fileNames = customFileObjects.map(f => f.name).join(", ");
        const totalSizeStr = `${(customFileObjects.reduce((s, f) => s + f.size, 0) / 1024 / 1024).toFixed(2)} MB`;
        const updatedDoc: MockDocument = {
          id: "custom-doc",
          title: customFileObjects.map(f => f.name.replace(/\.[^/.]+$/, "")).join(", "),
          description: `${customFileObjects.length} file(s) processed by Gemini AI via Flask backend.`,
          fileName: fileNames,
          fileSize: totalSizeStr,
          paragraphs: sourceParagraphs,
          questions: mappedQuestions,
          contextInfo: data.context ? {
            charactersIncluded: data.context.characters_included,
            segmentsIncluded: data.context.segments_included,
            segmentsAvailable: data.context.segments_available,
            truncated: data.context.truncated,
          } : undefined,
        };

        setTimeout(() => {
          setSelectedDoc(updatedDoc);

          // Apply client-side filters
          let filtered = [...updatedDoc.questions];
          filtered = filtered.filter(q => {
            if (q.type === "multiple-choice" && !config.types.multipleChoice) return false;
            if (q.type === "short-answer" && !config.types.shortAnswer) return false;
            if (q.type === "fill-in-the-blank" && !config.types.fillInTheBlank) return false;
            return true;
          });

          setQuestions(filtered);
          setAppState("workspace");
          setQuizStatus("taking");
          setStudentAnswers({});
        }, 1500);

      } catch (error: unknown) {
        const message = error instanceof Error ? error.message : "Unknown generation error";
        clearInterval(progressInterval);
        setAnalysisLogs((prev) => [
          ...prev,
          `[ERROR] Generation failed: ${message}`,
          `[SYSTEM] Verify that the Flask backend is running on ${API_BASE} and review its logs.`
        ]);
        setTimeout(() => {
          alert(`Generation error: ${message}`);
          setAppState("config");
        }, 3000);
      }
    } else {
      // Default simulated flow for preset mock documents
      setAnalysisLogs([
        "[DEMO] Loading preset questions; no live model or server evidence check is running.",
        `[SYSTEM] Source: ${selectedDoc?.fileName || "default_document"}`,
        `[SYSTEM] Preset contains ${selectedDoc?.paragraphs.length || 0} source segments.`
      ]);
    }
  };

  // Simulation of Grounded AI generation (skip if custom-doc)
  useEffect(() => {
    if (appState !== "analyzing") return;
    if (selectedDoc?.id === "custom-doc") return;

    const interval = setInterval(() => {
      setAnalysisProgress((prev) => {
        const next = prev + 4;
        if (next >= 100) {
          clearInterval(interval);
          setTimeout(() => {
            if (selectedDoc) {
              let filtered = [...selectedDoc.questions];
              filtered = filtered.filter(q => {
                if (q.type === "multiple-choice" && !config.types.multipleChoice) return false;
                if (q.type === "short-answer" && !config.types.shortAnswer) return false;
                if (q.type === "fill-in-the-blank" && !config.types.fillInTheBlank) return false;
                return true;
              });

              const count = Math.min(config.questionCount, filtered.length);
              setQuestions(filtered.slice(0, count));
            }
            setAppState("workspace");
            setQuizStatus("taking");
            setStudentAnswers({});
          }, 600);
          return 100;
        }
        return next;
      });
    }, 120);

    return () => clearInterval(interval);
  }, [appState, selectedDoc, config]);

  // Scroll terminal logs to bottom
  useEffect(() => {
    if (logsEndRef.current) {
      logsEndRef.current.scrollIntoView({ behavior: "smooth" });
    }
  }, [analysisLogs]);

  // --- Scroll & Highlight Citation ---
  const handleScrollToCitation = (citationId: string) => {
    setActiveParagraphId(citationId);

    // Find the paragraph element inside the scrollable left panel
    const element = document.getElementById(`doc-para-${citationId}`);
    if (element && leftPanelRef.current) {
      const panel = leftPanelRef.current;
      const scrollTop = element.offsetTop - panel.offsetTop - 16;
      panel.scrollTo({
        top: scrollTop,
        behavior: "smooth"
      });
    }
  };

  // --- Student Quiz Actions ---
  const handleStudentAnswerChange = (qId: string, value: string) => {
    setStudentAnswers((prev) => ({ ...prev, [qId]: value }));
  };

  /** Determine if a short-answer response is correct using keyword-matching heuristic. */
  const gradeShortAnswer = (studentAnswer: string, correctAnswer: string): boolean => {
    const s = studentAnswer.trim().toLowerCase();
    const c = correctAnswer.trim().toLowerCase();
    if (s.length === 0) return false;
    const keywords = c.split(" ");
    const matched = keywords.filter(word => word.length > 3 && s.includes(word));
    return matched.length >= Math.min(2, keywords.length);
  };

  const handleSubmitQuiz = () => {
    let score = 0;
    studentQuestions.forEach((q) => {
      const studentAns = (studentAnswers[q.id] || "").trim().toLowerCase();
      const correctAns = q.correctAnswer.trim().toLowerCase();

      if (q.type === "multiple-choice") {
        if (studentAns === correctAns) score++;
      } else if (q.type === "fill-in-the-blank") {
        if (studentAns === correctAns) score++;
      } else if (q.type === "short-answer") {
        if (gradeShortAnswer(studentAnswers[q.id] || "", q.correctAnswer)) {
          score++;
        }
      }
    });

    setStudentScore(score);
    setQuizStatus("submitted");
  };

  // --- Educator Operations ---
  const handleStartEdit = (q: Question) => {
    setEditingQuestionId(q.id);
    setEditForm({ ...q });
  };

  const handleSaveEdit = () => {
    if (!editForm) return;
    const invalidatedEdit: Question = {
      ...editForm,
      groundingStatus: "not_checked",
      groundingReason: "Edited after validation. Re-generate or re-audit before using this question with students.",
      citationVerified: false,
      curriculumAligned: false,
      outOfBounds: true,
    };
    setQuestions((prev) =>
      prev.map((q) => (q.id === editForm.id ? invalidatedEdit : q))
    );
    setEditingQuestionId(null);
    setEditForm(null);
  };

  const handlePruneOutOfBounds = () => {
    setQuestions((prev) => prev.filter((q) => !q.outOfBounds));
  };

  const handleExport = (format: "json" | "markdown") => {
    const exportableQuestions = questions.filter(
      (question) => question.groundingStatus === "evidence_linked",
    );
    if (exportableQuestions.length === 0) {
      alert("No evidence-linked questions are available to export.");
      return;
    }

    const exportData = {
      documentTitle: selectedDoc?.title,
      fileName: selectedDoc?.fileName,
      auditPolicy: "Evidence-linked questions only. Exact quote matching verifies provenance, not source truth.",
      excludedQuestionCount: questions.length - exportableQuestions.length,
      generatedQuestions: exportableQuestions.map((q) => ({
        id: q.id,
        type: q.type,
        question: q.questionText,
        options: q.options || null,
        answer: q.correctAnswer,
        citation: q.citation ? `[${q.citation}]` : null,
        evidence: q.evidence || [],
        explanation: q.explanation,
        groundingStatus: q.groundingStatus,
        groundingReason: q.groundingReason,
      }))
    };

    let fileContent = "";
    let fileType = "application/json";
    let extension = "json";

    if (format === "json") {
      fileContent = JSON.stringify(exportData, null, 2);
    } else {
      fileType = "text/markdown";
      extension = "md";
      fileContent = `# EXAM PAPER: ${exportData.documentTitle}\nSource Document: ${exportData.fileName}\n\n`;
      fileContent += `Evidence policy: exact source-quote match (provenance check; not a factual guarantee)\n\n`;
      exportableQuestions.forEach((q, idx) => {
        fileContent += `## Question ${idx + 1} (${q.type})\n${q.questionText}\n\n`;
        if (q.options) {
          q.options.forEach((opt, oIdx) => {
            fileContent += `${String.fromCharCode(65 + oIdx)}. ${opt}\n`;
          });
          fileContent += `\n`;
        }
        fileContent += `* **Answer**: ${q.correctAnswer}\n`;
        fileContent += `* **Citation**: [${q.citation}]\n`;
        (q.evidence || []).forEach((evidence) => {
          fileContent += `* **Evidence [${evidence.sourceId}]**: "${evidence.quote}"\n`;
        });
        fileContent += `* **Explanation**: ${q.explanation}\n\n`;
        fileContent += `---\n\n`;
      });
    }

    // Trigger dummy download
    const blob = new Blob([fileContent], { type: fileType });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `segs_generated_exam_${selectedDoc?.id || "export"}.${extension}`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    setExportSuccess(format.toUpperCase());
    setTimeout(() => setExportSuccess(null), 3000);
  };

  // Helper stats for Educator Dashboard
  const stats = useMemo(() => {
    const total = questions.length;
    const evidenceLinked = questions.filter(q => q.groundingStatus === "evidence_linked").length;
    const notLinked = total - evidenceLinked;
    const quarantined = questions.filter(q => q.outOfBounds).length;
    const evidenceCoverage = total > 0 ? Math.round((evidenceLinked / total) * 100) : 0;

    return { total, evidenceLinked, notLinked, quarantined, evidenceCoverage };
  }, [questions]);

  return (
    <div className="flex-1 flex flex-col bg-[var(--color-bg-base)] text-[var(--color-text-primary)] antialiased">
      {/* HEADER */}
      <header className="sticky top-0 z-40 bg-[var(--color-bg-surface)]/80 backdrop-blur-md border-b border-[var(--color-text-muted)]/15 px-6 py-4 flex items-center justify-between">
        <div className="flex items-center space-x-3 shrink-0">
          <div className="bg-indigo-600 p-2 rounded-lg text-white shadow-lg shadow-indigo-600/20 animate-pulse-slow">
            <Brain className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <h1 className="font-display text-lg font-bold tracking-tight text-[var(--color-text-primary)]">{t("app.title")}</h1>
              <span className="text-[10px] bg-indigo-500/15 text-indigo-400 border border-indigo-500/25 rounded px-1.5 py-0.5 font-mono uppercase">{t("app.badge")}</span>
            </div>
            <p className="text-xs text-[var(--color-text-muted)]">{t("app.subtitle")}</p>
          </div>
        </div>

        {/* Right-side controls: settings icon + optional workspace controls */}
        <div className="flex items-center gap-3 shrink-0">

          {appState === "workspace" && (
            <>
              {/* Role Switcher */}
              <div className="bg-[var(--color-bg-panel)] p-0.5 border border-[var(--color-text-muted)]/15 rounded-lg flex">
                <button
                  onClick={() => { setActiveRole("student"); setEditingQuestionId(null); }}
                  className={`flex items-center space-x-2 px-3.5 py-1.5 text-xs font-medium rounded-md transition-all active:scale-98 ${activeRole === "student"
                    ? "bg-indigo-600 text-white shadow-md"
                    : "text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]"
                    }`}
                >
                  <GraduationCap className="h-3.5 w-3.5" />
                  <span>{t("workspace.studentView")}</span>
                </button>
                <button
                  onClick={() => setActiveRole("educator")}
                  className={`flex items-center space-x-2 px-3.5 py-1.5 text-xs font-medium rounded-md transition-all active:scale-98 ${activeRole === "educator"
                    ? "bg-indigo-600 text-white shadow-md"
                    : "text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]"
                    }`}
                >
                  <User className="h-3.5 w-3.5" />
                  <span>{t("workspace.educatorAudit")}</span>
                </button>
              </div>

              {/* Back Button */}
              <button
                onClick={() => setAppState("upload")}
                className="text-xs font-medium px-3.5 py-1.5 rounded-lg border border-[var(--color-text-muted)]/20 text-[var(--color-text-secondary)] hover:bg-[var(--color-text-muted)]/10 transition-all active:scale-98"
              >
                {t("workspace.uploadNew")}
              </button>
            </>
          )}

          {/* Settings Button (always visible, always last) */}
          <button
            onClick={() => setIsSettingsOpen(true)}
            className="p-2 rounded-lg text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] hover:bg-[var(--color-text-muted)]/10 transition-all active:scale-95"
            title="Settings"
          >
            <Settings className="h-5 w-5" />
          </button>
        </div>
      </header>

      {/* VIEW STATES */}
      <main className="flex-1 flex flex-col items-center justify-center p-6 md:p-8 max-w-7xl w-full mx-auto">

        {/* STATE 1: UPLOAD & SOURCE SELECT */}
        {appState === "upload" && (
          <div className="w-full max-w-4xl space-y-8 py-8">
            <div className="text-center space-y-3">
              <h2 className="font-display text-4xl font-extrabold tracking-tight text-white">
                {t("upload.heading")}
              </h2>
              <p className="text-text-secondary max-w-2xl mx-auto text-sm leading-relaxed">
                {t("upload.description")}
              </p>
            </div>

            {/* File Upload Area */}
            <div className="border border-dashed border-[var(--color-text-muted)]/20 bg-[var(--color-bg-surface)]/40 rounded-xl p-8 text-center hover:border-indigo-500/50 transition-colors relative group">
              <input
                type="file"
                multiple
                accept=".pdf,.docx,.txt"
                onChange={handleCustomFileUpload}
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
              />
              <div className="flex flex-col items-center space-y-4">
                <div className="p-4 bg-gray-950/80 border border-white/5 rounded-xl transition-transform group-hover:scale-105">
                  <UploadCloud className="h-8 w-8 text-indigo-400" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-white">{t("upload.dropzone")}</p>
                  <p className="text-xs text-text-muted mt-1">{t("upload.supported")}</p>
                  <p className="text-xs text-indigo-400/70 mt-1">Max 25 MB per file &bull; Max 500 MB total</p>
                </div>
              </div>
            </div>

            {/* Uploaded files list */}
            {customFiles.length > 0 && (
              <div className="border border-indigo-500/20 bg-indigo-500/5 rounded-xl p-4 space-y-2">
                <div className="flex items-center gap-2 text-indigo-400">
                  <FileCheck className="h-4 w-4" />
                  <span className="text-xs font-semibold">{customFiles.length} file(s) selected</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {customFiles.map((f, i) => (
                    <div key={i} className="flex items-center justify-between bg-[var(--color-bg-surface)]/70 border border-[var(--color-text-muted)]/10 rounded-lg px-3 py-2">
                      <span className="text-xs text-[var(--color-text-primary)] truncate max-w-[180px]">{f.name}</span>
                      <span className="text-[10px] font-mono text-[var(--color-text-muted)]">{f.size}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Mock/Preset Documents selector */}
            <div className="space-y-4">
              <div className="flex items-center space-x-2 border-b border-white/5 pb-2">
                <BookOpen className="h-4 w-4 text-indigo-400" />
                <h3 className="text-sm font-semibold tracking-wide text-indigo-300 uppercase">
                  {t("upload.samples.heading")}
                </h3>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {mockDocuments.map((doc) => (
                  <div
                    key={doc.id}
                    onClick={() => handleSelectMockDoc(doc.id)}
                    className="border border-[var(--color-text-muted)]/15 bg-[var(--color-bg-surface)]/70 rounded-xl p-5 hover:border-indigo-500/30 hover:bg-[var(--color-bg-surface)] transition-all cursor-pointer flex flex-col justify-between group active:scale-98"
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-mono text-text-muted uppercase">{doc.fileSize}</span>
                        <span className="text-xs font-mono text-indigo-400 font-medium">{doc.fileName}</span>
                      </div>
                      <h4 className="font-display font-bold text-white group-hover:text-indigo-300 transition-colors">
                        {doc.title}
                      </h4>
                      <p className="text-xs text-text-secondary line-clamp-2">
                        {doc.description}
                      </p>
                    </div>

                    <div className="mt-4 pt-3 border-t border-white/5 flex items-center justify-between">
                      <span className="text-[10px] text-text-muted font-mono uppercase">
                        {doc.paragraphs.length} {t("upload.paragraphs")}
                      </span>
                      <div className="flex items-center text-xs font-semibold text-indigo-400 group-hover:translate-x-1 transition-transform">
                        <span>{t("upload.loadSample")}</span>
                        <ChevronRight className="h-4 w-4 ml-1" />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* STATE 2: EXAM CONFIGURATION */}
        {appState === "config" && selectedDoc && (
          <div className="w-full max-w-2xl space-y-8 py-8">
            <div className="flex items-center space-x-3 border-b border-[var(--color-text-muted)]/15 pb-4">
              <div className="p-2 bg-indigo-500/10 border border-indigo-500/20 rounded-lg text-indigo-400">
                <FileText className="h-5 w-5" />
              </div>
              <div>
                <h2 className="font-display text-2xl font-extrabold text-[var(--color-text-primary)]">{t("config.heading")}</h2>
                <p className="text-xs text-[var(--color-text-muted)] mt-0.5">{t("config.bound")}: {selectedDoc.title} ({selectedDoc.fileName})</p>
              </div>
            </div>

            <div className="border border-[var(--color-text-muted)]/15 bg-[var(--color-bg-surface)]/70 rounded-xl p-6 space-y-6">

              {/* Question Count Slider */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-sm font-semibold text-[var(--color-text-primary)]">{t("config.questionCount")}</label>
                  <span className="text-xs font-mono text-indigo-400 font-bold bg-indigo-500/10 border border-indigo-500/20 rounded-md px-2 py-0.5">
                    {config.questionCount} {t("config.questions")}
                  </span>
                </div>
                <input
                  type="range"
                  min="1"
                  max={selectedDoc.id === "custom-doc" ? 30 : Math.max(selectedDoc.questions.length, 2)}
                  value={config.questionCount}
                  onChange={(e) => setConfig({ ...config, questionCount: parseInt(e.target.value) })}
                  className="w-full h-1.5 bg-[var(--color-text-muted)]/20 rounded-lg appearance-none cursor-pointer accent-indigo-500"
                />
                <div className="flex justify-between text-[10px] text-[var(--color-text-muted)] font-mono">
                  <span>{t("config.min")}</span>
                  <span>{selectedDoc.id === "custom-doc" ? "30" : selectedDoc.questions.length} {t("config.max")}</span>
                </div>
              </div>

              {/* Question Type Selection */}
              <div className="space-y-3">
                <label className="text-sm font-semibold text-[var(--color-text-primary)] block">{t("config.formats")}</label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <label className={`flex items-center justify-between border rounded-xl p-3.5 cursor-pointer transition-all active:scale-98 ${config.types.multipleChoice
                    ? "border-indigo-500/50 bg-indigo-500/10 text-[var(--color-text-primary)]"
                    : "border-[var(--color-text-muted)]/15 bg-[var(--color-bg-panel)] text-[var(--color-text-secondary)] hover:border-[var(--color-text-muted)]/25"
                    }`}>
                    <span className="text-xs font-medium">{t("config.multipleChoice")}</span>
                    <input
                      type="checkbox"
                      checked={config.types.multipleChoice}
                      onChange={(e) => setConfig({
                        ...config,
                        types: { ...config.types, multipleChoice: e.target.checked }
                      })}
                      className="rounded border-[var(--color-text-muted)]/40 text-indigo-600 focus:ring-indigo-600 bg-[var(--color-bg-surface)]"
                    />
                  </label>

                  <label className={`flex items-center justify-between border rounded-xl p-3.5 cursor-pointer transition-all active:scale-98 ${config.types.fillInTheBlank
                    ? "border-indigo-500/50 bg-indigo-500/10 text-[var(--color-text-primary)]"
                    : "border-[var(--color-text-muted)]/15 bg-[var(--color-bg-panel)] text-[var(--color-text-secondary)] hover:border-[var(--color-text-muted)]/25"
                    }`}>
                    <span className="text-xs font-medium">{t("config.fillInBlank")}</span>
                    <input
                      type="checkbox"
                      checked={config.types.fillInTheBlank}
                      onChange={(e) => setConfig({
                        ...config,
                        types: { ...config.types, fillInTheBlank: e.target.checked }
                      })}
                      className="rounded border-[var(--color-text-muted)]/40 text-indigo-600 focus:ring-indigo-600 bg-[var(--color-bg-surface)]"
                    />
                  </label>

                  <label className={`flex items-center justify-between border rounded-xl p-3.5 cursor-pointer transition-all active:scale-98 ${config.types.shortAnswer
                    ? "border-indigo-500/50 bg-indigo-500/10 text-[var(--color-text-primary)]"
                    : "border-[var(--color-text-muted)]/15 bg-[var(--color-bg-panel)] text-[var(--color-text-secondary)] hover:border-[var(--color-text-muted)]/25"
                    }`}>
                    <span className="text-xs font-medium">{t("config.shortAnswer")}</span>
                    <input
                      type="checkbox"
                      checked={config.types.shortAnswer}
                      onChange={(e) => setConfig({
                        ...config,
                        types: { ...config.types, shortAnswer: e.target.checked }
                      })}
                      className="rounded border-[var(--color-text-muted)]/40 text-indigo-600 focus:ring-indigo-600 bg-[var(--color-bg-surface)]"
                    />
                  </label>
                </div>
              </div>

              {/* ── Generation Mode ── */}
              <div className="space-y-3">
                <label className="text-sm font-semibold text-[var(--color-text-primary)] block">{t("config.mode")}</label>
                <div className="flex gap-3">
                  <button
                    onClick={() => setConfig({ ...config, mode: "theory" })}
                    className={`flex-1 p-4 rounded-xl border text-left transition-all active:scale-98 ${config.mode === "theory"
                      ? "border-blue-500/60 bg-blue-500/10"
                      : "border-[var(--color-text-muted)]/15 bg-[var(--color-bg-panel)] hover:border-[var(--color-text-muted)]/25"
                      }`}
                  >
                    <div className="flex items-center gap-2 mb-1">
                      <BookOpen className={`h-4 w-4 ${config.mode === "theory" ? "text-blue-400" : "text-[var(--color-text-muted)]"}`} />
                      <span className="text-xs font-bold text-[var(--color-text-primary)]">{t("config.modeTheory")}</span>
                    </div>
                    <p className="text-[11px] text-[var(--color-text-secondary)]">{t("config.modeTheoryDesc")}</p>
                  </button>
                  <button
                    onClick={() => setConfig({ ...config, mode: "formula_practice" })}
                    className={`flex-1 p-4 rounded-xl border text-left transition-all active:scale-98 ${config.mode === "formula_practice"
                      ? "border-emerald-500/60 bg-emerald-500/10"
                      : "border-[var(--color-text-muted)]/15 bg-[var(--color-bg-panel)] hover:border-[var(--color-text-muted)]/25"
                      }`}
                  >
                    <div className="flex items-center gap-2 mb-1">
                      <Sparkles className={`h-4 w-4 ${config.mode === "formula_practice" ? "text-emerald-400" : "text-[var(--color-text-muted)]"}`} />
                      <span className="text-xs font-bold text-[var(--color-text-primary)]">{t("config.modeFormula")}</span>
                    </div>
                    <p className="text-[11px] text-[var(--color-text-secondary)]">{t("config.modeFormulaDesc")}</p>
                  </button>
                </div>
              </div>

              {/* Evidence policy */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <label className="text-sm font-semibold text-[var(--color-text-primary)]">{t("config.strictness")}</label>
                  <span className="flex items-center text-[10px] font-mono text-indigo-400 uppercase">
                    <Lock className="h-3 w-3 mr-1" /> Server enforced
                  </span>
                </div>

                <div className="border border-indigo-500/60 bg-indigo-500/10 p-4 rounded-xl">
                  <div className="flex justify-between items-center mb-1">
                    <span className="text-xs font-bold text-[var(--color-text-primary)]">
                      {t("config.absoluteTitle")}
                    </span>
                    <span className="text-[9px] bg-indigo-500/15 text-indigo-300 border border-indigo-500/20 px-1.5 rounded uppercase font-mono">
                      Required
                    </span>
                  </div>
                  <p className="text-xs text-[var(--color-text-secondary)]">
                    {t("config.absoluteDesc")}
                  </p>
                </div>
              </div>
            </div>

            {/* Action controls */}
            <div className="flex space-x-3">
              <button
                onClick={() => setAppState("upload")}
                className="flex-1 py-3 text-xs font-semibold rounded-xl border border-[var(--color-text-muted)]/20 text-[var(--color-text-secondary)] hover:bg-[var(--color-text-muted)]/5 transition-all active:scale-98"
              >
                {t("config.back")}
              </button>
              <button
                onClick={handleStartAnalysis}
                className="flex-2 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white font-bold py-3 px-6 rounded-xl transition-all shadow-lg shadow-indigo-600/10 active:scale-98 flex items-center justify-center space-x-2"
              >
                <Sparkles className="h-4 w-4" />
                <span>{t("config.generate")}</span>
              </button>
            </div>
          </div>
        )}

        {/* STATE 3: ANALYZING (GROUNDED AI SYSTEM DEMO) */}
        {appState === "analyzing" && (
          <div className="w-full max-w-2xl space-y-8 py-8">
            <div className="text-center space-y-3">
              <div className="inline-block relative">
                <div className="absolute inset-0 bg-indigo-600/30 rounded-full blur-xl animate-pulse"></div>
                <div className="bg-indigo-950 border border-indigo-700/50 p-4 rounded-full text-indigo-400 relative">
                  <Brain className="h-10 w-10 animate-spin" style={{ animationDuration: '4s' }} />
                </div>
              </div>
              <h2 className="font-display text-2xl font-extrabold text-white">{t("analyzing.heading")}</h2>
              <p className="text-xs text-text-secondary max-w-md mx-auto">
                {t("analyzing.subtitle")}
              </p>
            </div>

            {/* Terminal Monitor */}
            <div className="border border-white/10 bg-gray-950 rounded-xl p-5 font-mono text-[11px] text-indigo-300 space-y-3 shadow-inner relative overflow-hidden">
              <div className="absolute top-0 left-0 right-0 h-1.5 bg-indigo-900/30">
                <div
                  className="h-full bg-gradient-to-r from-indigo-500 to-purple-500 transition-all duration-100"
                  style={{ width: `${analysisProgress}%` }}
                ></div>
              </div>

              <div className="h-44 overflow-y-auto space-y-2 select-text" style={{ contentVisibility: 'auto' }}>
                {analysisLogs.map((log, idx) => (
                  <div key={idx} className="leading-5">
                    {log.startsWith("[OK]") && <span className="text-emerald-400 mr-1.5">✓</span>}
                    {log.startsWith("[AUDIT]") && <span className="text-amber-400 mr-1.5">⚠</span>}
                    <span className={log.startsWith("[SYSTEM]") ? "text-white font-bold" : "text-indigo-200/80"}>
                      {log}
                    </span>
                  </div>
                ))}
                <div ref={logsEndRef} />
              </div>
            </div>

            {/* Checklist Step */}
            <div className="border border-white/5 bg-[#111827]/40 rounded-xl p-5 space-y-3">
              {ANALYSIS_STEPS.map((step, idx) => {
                const isDone = analysisStep > idx;
                const isActive = analysisStep === idx;
                return (
                  <div key={idx} className={`flex items-start space-x-3 transition-colors ${isDone ? "text-emerald-400" : isActive ? "text-white" : "text-text-muted"
                    }`}>
                    <div className="mt-0.5">
                      {isDone ? (
                        <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                      ) : isActive ? (
                        <div className="h-4 w-4 rounded-full border border-indigo-500 border-t-transparent animate-spin"></div>
                      ) : (
                        <div className="h-4 w-4 rounded-full border border-white/10 bg-gray-950"></div>
                      )}
                    </div>
                    <div>
                      <h4 className="text-xs font-bold font-mono">{step.title}</h4>
                      {isActive && <p className="text-[10px] text-text-secondary mt-0.5">{step.desc}</p>}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* STATE 4: WORKSPACE (SPLIT PANE VIEW) */}
        {appState === "workspace" && selectedDoc && (
          <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch min-h-[75vh]">

            {/* LEFT PANE: GROUNDED DOCUMENT VIEWER (5 Cols) */}
            <div className="lg:col-span-5 flex flex-col bg-gray-950/80 border border-white/5 rounded-xl p-5 space-y-4">
              <div className="flex items-center justify-between border-b border-white/5 pb-3">
                <div className="flex items-center space-x-2">
                  <FileCode className="h-4 w-4 text-indigo-400" />
                  <h3 className="font-display text-sm font-bold text-white">{t("workspace.sourceContext")}</h3>
                </div>
                <div className="text-[10px] font-mono text-text-muted bg-gray-900 border border-white/5 rounded px-2 py-0.5 uppercase">
                  {selectedDoc.fileName}
                </div>
              </div>

              {/* Instructions and Metadata */}
              <div className="bg-indigo-950/20 border border-indigo-950 rounded-lg p-3 text-xs text-indigo-200 leading-relaxed">
                <strong>{t("workspace.strictBoundary")}</strong>
              </div>
              {selectedDoc.contextInfo?.truncated && (
                <div className="bg-amber-950/20 border border-amber-800/40 rounded-lg p-3 text-xs text-amber-200 leading-relaxed">
                  Context limit reached: {selectedDoc.contextInfo.segmentsIncluded} of {selectedDoc.contextInfo.segmentsAvailable} source segments were sent to the model. Excluded segments cannot support generated questions.
                </div>
              )}

              {/* Paragraphs body */}
              <div
                ref={leftPanelRef}
                className="flex-1 overflow-y-auto space-y-3 pr-2 max-h-[60vh] select-text"
              >
                {selectedDoc.paragraphs.map((p) => {
                  const isActive = activeParagraphId === p.id;
                  return (
                    <div
                      key={p.id}
                      id={`doc-para-${p.id}`}
                      onClick={() => setActiveParagraphId(p.id)}
                      className={`border p-4 rounded-xl transition-all cursor-pointer relative ${isActive
                        ? "border-indigo-500 bg-indigo-950/20 shadow-md shadow-indigo-500/5"
                        : "border-white/5 bg-gray-900/40 hover:border-white/10"
                        }`}
                    >
                      <div className="flex items-center justify-between gap-3 mb-2">
                        <span className={`text-[10px] font-bold font-mono px-2 py-0.5 rounded ${isActive
                          ? "bg-indigo-600 text-white"
                          : "bg-gray-950 border border-white/5 text-text-secondary"
                          }`}>
                          {p.id}
                        </span>
                        {p.sourceFile && (
                          <span className="text-[9px] font-mono text-text-muted truncate" title={p.sourceFile}>
                            {p.sourceFile}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-text-secondary leading-relaxed">
                        {p.text}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* RIGHT PANE: EXAM QUIZ WORKSPACE / EDUCATOR AUDIT (7 Cols) */}
            <div className="lg:col-span-7 flex flex-col bg-[#111827]/50 border border-white/5 rounded-xl p-5 space-y-4 relative">

              {/* STUDENT VIEW FLOW */}
              {activeRole === "student" && (
                <div className="flex-1 flex flex-col space-y-4">

                  {/* Quiz Top bar info */}
                  <div className="flex items-center justify-between border-b border-white/5 pb-3">
                    <span className="text-xs font-mono text-text-secondary">
                      {quizStatus === "taking" ? t("workspace.quizInProgress") : t("workspace.gradedScorecard")}
                    </span>
                    {quizStatus === "submitted" && (
                      <div className="flex items-center space-x-2">
                        <span className="text-xs text-text-secondary">{t("workspace.result")}:</span>
                        <span className="text-sm font-mono font-bold bg-indigo-950/60 border border-indigo-900 text-indigo-400 rounded-md px-2.5 py-0.5">
                          {studentScore} / {studentQuestions.length} ({studentQuestions.length > 0 ? Math.round((studentScore / studentQuestions.length) * 100) : 0}%)
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Active quiz questions */}
                  <div className="flex-1 overflow-y-auto pr-2 space-y-5 max-h-[58vh]">
                    {studentQuestions.length === 0 && (
                      <div className="border border-amber-700/40 bg-amber-950/20 rounded-xl p-5 text-sm text-amber-200 leading-relaxed">
                        No questions passed the evidence gate. Open Educator Audit to review the quarantined drafts and their validation reasons.
                      </div>
                    )}
                    {studentQuestions.map((q, idx) => {
                      const ans = studentAnswers[q.id] || "";
                      const isGraded = quizStatus === "submitted";
                      const isCorrect = q.type === "multiple-choice"
                        ? ans.trim().toLowerCase() === q.correctAnswer.trim().toLowerCase()
                        : q.type === "fill-in-the-blank"
                          ? ans.trim().toLowerCase() === q.correctAnswer.trim().toLowerCase()
                          : gradeShortAnswer(ans, q.correctAnswer);

                      return (
                        <div key={q.id} className="border border-white/5 bg-gray-950/40 rounded-xl p-5 space-y-3">
                          <div className="flex items-start justify-between">
                            <span className="text-xs font-mono text-text-muted">QUESTION 0{idx + 1}</span>
                            <div className="flex items-center space-x-2">
                              {isGraded && (
                                <span className={`text-[10px] font-mono px-2 py-0.5 rounded font-bold uppercase flex items-center ${isCorrect ? "bg-emerald-950 text-emerald-300 border border-emerald-900" : "bg-rose-950 text-rose-300 border border-rose-900"
                                  }`}>
                                  {isCorrect ? <Check className="h-3 w-3 mr-1" /> : <XCircle className="h-3 w-3 mr-1" />}
                                  {isCorrect ? t("workspace.correct") : t("workspace.incorrect")}
                                </span>
                              )}
                              <button
                                onClick={() => handleScrollToCitation(q.citation)}
                                className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-indigo-950 text-indigo-400 border border-indigo-900 hover:bg-indigo-900 hover:text-white transition-all active:scale-98"
                              >
                                {t("workspace.source")}: [{q.citation}]
                              </button>
                            </div>
                          </div>

                          <h4 className="text-sm font-bold text-white leading-relaxed">{q.questionText}</h4>

                          {/* Render options for Multiple Choice */}
                          {q.type === "multiple-choice" && q.options && (
                            <div className="grid grid-cols-1 gap-2 pt-1">
                              {q.options.map((opt, oIdx) => {
                                const isSelected = ans === opt;
                                const isCorrectOpt = q.correctAnswer === opt;

                                let optionBg = "border-white/5 bg-gray-900/30 text-text-secondary hover:border-white/10";
                                if (isGraded) {
                                  if (isCorrectOpt) {
                                    optionBg = "border-emerald-500 bg-emerald-950/20 text-emerald-300";
                                  } else if (isSelected) {
                                    optionBg = "border-rose-500 bg-rose-950/20 text-rose-300";
                                  }
                                } else if (isSelected) {
                                  optionBg = "border-indigo-500 bg-indigo-950/20 text-white";
                                }

                                return (
                                  <button
                                    key={oIdx}
                                    disabled={isGraded}
                                    onClick={() => handleStudentAnswerChange(q.id, opt)}
                                    className={`w-full text-left p-3 rounded-xl border text-xs transition-all active:scale-98 flex items-center justify-between ${optionBg}`}
                                  >
                                    <span>{opt}</span>
                                    {!isGraded && isSelected && <Check className="h-3.5 w-3.5 text-indigo-400" />}
                                  </button>
                                );
                              })}
                            </div>
                          )}

                          {/* Render text inputs for Fill-in-the-blank */}
                          {q.type === "fill-in-the-blank" && (
                            <div className="pt-1">
                              <input
                                type="text"
                                disabled={isGraded}
                                placeholder="Type the missing word here..."
                                value={ans}
                                onChange={(e) => handleStudentAnswerChange(q.id, e.target.value)}
                                className={`w-full p-3 bg-gray-900/40 border rounded-xl text-xs text-white focus:outline-none focus:border-indigo-500/50 ${isGraded
                                  ? isCorrect
                                    ? "border-emerald-500 bg-emerald-950/10 text-emerald-300"
                                    : "border-rose-500 bg-rose-950/10 text-rose-300"
                                  : "border-white/5"
                                  }`}
                              />
                            </div>
                          )}

                          {/* Render textarea for Short Answer */}
                          {q.type === "short-answer" && (
                            <div className="pt-1">
                              <textarea
                                rows={2}
                                disabled={isGraded}
                                placeholder="Explain your answer in a few sentences..."
                                value={ans}
                                onChange={(e) => handleStudentAnswerChange(q.id, e.target.value)}
                                className="w-full p-3 bg-gray-900/40 border border-white/5 rounded-xl text-xs text-white focus:outline-none focus:border-indigo-500/50 resize-none"
                              />
                            </div>
                          )}

                          {/* Reveal detailed explanations and citations after graded */}
                          {isGraded && (
                            <div className="bg-gray-900/70 border border-white/5 rounded-xl p-3.5 text-[11px] leading-relaxed text-text-secondary mt-2">
                              <p className="mb-1 text-white font-semibold">Grounded Explanation:</p>
                              <p>{q.explanation}</p>
                              {q.evidence && q.evidence.length > 0 && (
                                <div className="mt-3 space-y-2">
                                  <p className="text-[10px] font-mono uppercase text-emerald-300">Matched source evidence</p>
                                  {q.evidence.map((evidence, evidenceIndex) => (
                                    <button
                                      key={`${evidence.sourceId}-${evidenceIndex}`}
                                      onClick={() => handleScrollToCitation(evidence.sourceId)}
                                      className="block w-full text-left rounded-lg border border-emerald-900/50 bg-emerald-950/20 p-2.5 hover:border-emerald-700 transition-colors"
                                    >
                                      <span className="font-mono text-emerald-300">[{evidence.sourceId}]</span>{" "}
                                      <span>&ldquo;{evidence.quote}&rdquo;</span>
                                    </button>
                                  ))}
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  {/* Submission and Retake Actions */}
                  <div className="pt-2 border-t border-white/5 flex items-center justify-between">
                    <span className="text-xs text-text-muted">
                      {quizStatus === "taking"
                        ? `${studentQuestions.length} evidence-linked question${studentQuestions.length === 1 ? "" : "s"} ready; review items are quarantined.`
                        : "Practice exam complete."}
                    </span>

                    {quizStatus === "taking" ? (
                      <button
                        onClick={handleSubmitQuiz}
                        disabled={studentQuestions.length === 0}
                        className="bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 disabled:cursor-not-allowed text-white text-xs font-bold py-2.5 px-6 rounded-lg transition-all active:scale-98"
                      >
                        {t("workspace.submit")}
                      </button>
                    ) : (
                      <button
                        onClick={() => { setQuizStatus("taking"); setStudentAnswers({}); }}
                        className="border border-white/10 hover:bg-white/5 text-white text-xs font-bold py-2.5 px-6 rounded-lg transition-all active:scale-98 flex items-center space-x-1.5"
                      >
                        <RefreshCw className="h-3.5 w-3.5" />
                        <span>{t("workspace.retake")}</span>
                      </button>
                    )}
                  </div>
                </div>
              )}

              {/* EDUCATOR VIEW FLOW */}
              {activeRole === "educator" && (
                <div className="flex-1 flex flex-col space-y-4">

                  {/* Assessment stats */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-gray-950/60 p-4 border border-white/5 rounded-xl font-sans">
                    <div className="space-y-1">
                      <span className="text-[10px] text-text-muted block font-mono">TOTAL QUESTIONS</span>
                      <span className="text-lg font-bold text-white font-mono">{stats.total}</span>
                    </div>
                    <div className="space-y-1">
                      <span className="text-[10px] text-text-muted block font-mono">EVIDENCE LINKED</span>
                      <span className="text-lg font-bold text-emerald-400 font-mono">{stats.evidenceLinked}</span>
                    </div>
                    <div className="space-y-1">
                      <span className="text-[10px] text-text-muted block font-mono">NOT EVIDENCE-LINKED</span>
                      <span className={`text-lg font-bold font-mono ${stats.notLinked > 0 ? "text-amber-400" : "text-text-muted"}`}>
                        {stats.notLinked}
                      </span>
                    </div>
                    <div className="space-y-1">
                      <span className="text-[10px] text-text-muted block font-mono">EVIDENCE COVERAGE</span>
                      <span className="text-lg font-bold text-indigo-400 font-mono">{stats.evidenceCoverage}%</span>
                    </div>
                  </div>

                  {/* Compliance Warnings Banner */}
                  {stats.notLinked > 0 && (
                    <div className="bg-amber-950/20 border border-amber-800/40 rounded-xl p-4 flex items-start justify-between space-x-3">
                      <div className="flex items-start space-x-3">
                        <AlertTriangle className="h-5 w-5 text-amber-400 shrink-0 mt-0.5" />
                        <div>
                          <h4 className="text-xs font-bold text-white">Questions require evidence review</h4>
                          <p className="text-[11px] text-amber-200/80 mt-0.5 leading-relaxed">
                            {stats.notLinked} question{stats.notLinked === 1 ? "" : "s"} are not evidence-linked. Failed or edited live items are quarantined; preset demo items remain marked as not checked. Only evidence-linked questions are exported.
                          </p>
                        </div>
                      </div>
                      {stats.quarantined > 0 && (
                        <button
                          onClick={handlePruneOutOfBounds}
                          className="bg-amber-900/60 hover:bg-amber-800 border border-amber-700/50 text-[10px] font-bold text-white px-3 py-1.5 rounded-lg transition-all shrink-0 active:scale-98"
                        >
                          Remove review items
                        </button>
                      )}
                    </div>
                  )}

                  {/* Questions List & Editors */}
                  <div className="flex-1 overflow-y-auto pr-2 space-y-4 max-h-[46vh]">
                    {questions.map((q, idx) => {
                      const isEditing = editingQuestionId === q.id;

                      return (
                        <div
                          key={q.id}
                          className={`border rounded-xl p-5 space-y-3 transition-colors ${q.outOfBounds
                            ? "border-rose-900/50 bg-rose-950/5"
                            : "border-white/5 bg-gray-950/40"
                            }`}
                        >
                          <div className="flex items-start justify-between">
                            <div className="flex items-center space-x-2">
                              <span className="text-xs font-mono text-text-muted">{t("workspace.question")} 0{idx + 1}</span>
                              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-gray-900 border border-white/5 text-text-secondary uppercase">
                                {q.type}
                              </span>
                            </div>

                            <div className="flex items-center space-x-2">
                              {q.groundingStatus === "evidence_linked" ? (
                                <span className="text-[9px] font-mono font-bold bg-emerald-950 text-emerald-300 border border-emerald-900 px-2 py-0.5 rounded">
                                  EVIDENCE LINKED
                                </span>
                              ) : q.groundingStatus === "not_checked" ? (
                                <span className="text-[9px] font-mono font-bold bg-slate-900 text-slate-300 border border-slate-700 px-2 py-0.5 rounded">
                                  NOT CHECKED
                                </span>
                              ) : (
                                <span className="text-[9px] font-mono font-bold bg-amber-950 text-amber-300 border border-amber-900 px-2 py-0.5 rounded">
                                  NEEDS REVIEW
                                </span>
                              )}
                              {q.citation ? (
                                <button
                                  onClick={() => handleScrollToCitation(q.citation)}
                                  className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-indigo-950 text-indigo-400 border border-indigo-900 hover:bg-indigo-900 hover:text-white transition-all active:scale-98"
                                >
                                  Citation: [{q.citation}]
                                </button>
                              ) : (
                                <span className="text-[10px] font-mono text-amber-300">No citation</span>
                              )}
                            </div>
                          </div>

                          {/* Editable Question Forms */}
                          {isEditing && editForm ? (
                            <div className="space-y-3 pt-1">
                              <div className="space-y-1">
                                <label className="text-[10px] font-mono text-text-muted">Question Text</label>
                                <textarea
                                  rows={2}
                                  value={editForm.questionText}
                                  onChange={(e) => setEditForm({ ...editForm, questionText: e.target.value })}
                                  className="w-full p-2.5 bg-gray-900 border border-white/10 rounded-lg text-xs text-white focus:outline-none focus:border-indigo-500"
                                />
                              </div>

                              {editForm.options && (
                                <div className="space-y-1.5">
                                  <label className="text-[10px] font-mono text-text-muted block">Options (Multiple Choice)</label>
                                  {editForm.options.map((opt, oIdx) => (
                                    <input
                                      key={oIdx}
                                      type="text"
                                      value={opt}
                                      onChange={(e) => {
                                        const newOpts = [...(editForm.options || [])];
                                        newOpts[oIdx] = e.target.value;
                                        setEditForm({ ...editForm, options: newOpts });
                                      }}
                                      className="w-full p-2 bg-gray-900 border border-white/5 rounded-lg text-xs text-white focus:outline-none focus:border-indigo-500"
                                    />
                                  ))}
                                </div>
                              )}

                              <div className="grid grid-cols-2 gap-3">
                                <div className="space-y-1">
                                  <label className="text-[10px] font-mono text-text-muted">Correct Answer</label>
                                  <input
                                    type="text"
                                    value={editForm.correctAnswer}
                                    onChange={(e) => setEditForm({ ...editForm, correctAnswer: e.target.value })}
                                    className="w-full p-2 bg-gray-900 border border-white/10 rounded-lg text-xs text-white focus:outline-none focus:border-indigo-500"
                                  />
                                </div>
                                <div className="space-y-1">
                                  <label className="text-[10px] font-mono text-text-muted">Citation Section</label>
                                  <input
                                    type="text"
                                    value={editForm.citation}
                                    onChange={(e) => setEditForm({ ...editForm, citation: e.target.value })}
                                    className="w-full p-2 bg-gray-900 border border-white/10 rounded-lg text-xs text-white focus:outline-none"
                                  />
                                </div>
                              </div>

                              <div className="flex space-x-2 pt-2">
                                <button
                                  onClick={handleSaveEdit}
                                  className="bg-indigo-600 hover:bg-indigo-500 text-white text-[11px] font-bold px-3 py-1.5 rounded-lg transition-all active:scale-98"
                                >
                                  Save Updates
                                </button>
                                <button
                                  onClick={() => setEditingQuestionId(null)}
                                  className="border border-white/10 hover:bg-white/5 text-text-secondary text-[11px] font-semibold px-3 py-1.5 rounded-lg transition-all active:scale-98"
                                >
                                  Cancel
                                </button>
                              </div>
                            </div>
                          ) : (
                            // Non-editing Display
                            <div className="space-y-3">
                              <h4 className="text-sm font-bold text-white leading-relaxed">{q.questionText}</h4>

                              {q.options && (
                                <ul className="list-disc pl-4 space-y-1">
                                  {q.options.map((opt, oIdx) => (
                                    <li key={oIdx} className={`text-xs ${q.correctAnswer === opt ? "text-emerald-400 font-medium" : "text-text-secondary"}`}>
                                      {opt} {q.correctAnswer === opt && "(Answer)"}
                                    </li>
                                  ))}
                                </ul>
                              )}

                              {!q.options && (
                                <p className="text-xs text-text-secondary">
                                  <strong>Expected Answer:</strong> <span className="text-emerald-400">{q.correctAnswer}</span>
                                </p>
                              )}

                              <div className={`text-[10px] rounded-lg p-3 leading-relaxed border ${q.groundingStatus === "evidence_linked"
                                ? "text-emerald-200 bg-emerald-950/15 border-emerald-900/40"
                                : "text-amber-200 bg-amber-950/15 border-amber-900/40"
                                }`}>
                                <strong>Evidence check:</strong> {q.groundingReason || "No validation result was provided."}
                                {q.evidence && q.evidence.length > 0 && (
                                  <div className="mt-2 space-y-2">
                                    {q.evidence.map((evidence, evidenceIndex) => (
                                      <button
                                        key={`${evidence.sourceId || "missing"}-${evidenceIndex}`}
                                        disabled={!evidence.sourceId}
                                        onClick={() => evidence.sourceId && handleScrollToCitation(evidence.sourceId)}
                                        className={`block w-full text-left rounded border p-2 disabled:cursor-default ${evidence.verified
                                          ? "border-emerald-900/50 bg-emerald-950/20"
                                          : "border-amber-900/50 bg-amber-950/20"
                                          }`}
                                      >
                                        <span className="font-mono">[{evidence.sourceId || "missing"}]</span>{" "}
                                        &ldquo;{evidence.quote || "No quote supplied"}&rdquo;
                                      </button>
                                    ))}
                                  </div>
                                )}
                              </div>

                              <div className="pt-2 border-t border-white/5 flex items-center space-x-2.5">
                                <button
                                  onClick={() => handleStartEdit(q)}
                                  className="text-[10px] font-semibold text-text-secondary hover:text-white flex items-center space-x-1 transition-all active:scale-98"
                                >
                                  <Edit3 className="h-3 w-3" />
                                  <span>Edit Question</span>
                                </button>
                                <button
                                  onClick={() => setQuestions(prev => prev.filter(item => item.id !== q.id))}
                                  className="text-[10px] font-semibold text-rose-400/80 hover:text-rose-400 flex items-center space-x-1 transition-all active:scale-98"
                                >
                                  <Trash2 className="h-3 w-3" />
                                  <span>Remove</span>
                                </button>
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  {/* Export Controls */}
                  <div className="pt-3 border-t border-white/5 flex items-center justify-between">
                    <span className="text-xs text-text-muted font-sans">
                      Export includes {stats.evidenceLinked} evidence-linked question{stats.evidenceLinked === 1 ? "" : "s"}; {stats.notLinked} excluded.
                    </span>

                    <div className="flex space-x-2">
                      <button
                        onClick={() => handleExport("json")}
                        disabled={stats.evidenceLinked === 0}
                        className="bg-gray-900 hover:bg-gray-800 disabled:opacity-40 disabled:cursor-not-allowed border border-white/10 text-white text-xs font-bold py-2.5 px-4 rounded-lg transition-all active:scale-98 flex items-center space-x-1.5"
                      >
                        <Download className="h-3.5 w-3.5" />
                        <span>Export JSON</span>
                      </button>
                      <button
                        onClick={() => handleExport("markdown")}
                        disabled={stats.evidenceLinked === 0}
                        className="bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 disabled:cursor-not-allowed text-white text-xs font-bold py-2.5 px-4 rounded-lg transition-all active:scale-98 flex items-center space-x-1.5"
                      >
                        <FileCheck className="h-3.5 w-3.5" />
                        <span>Export MD Exam</span>
                      </button>
                    </div>
                  </div>

                  {/* Alert banner for success export */}
                  {exportSuccess && (
                    <div className="absolute bottom-16 right-5 bg-emerald-950 border border-emerald-800 text-emerald-300 text-xs px-4 py-2.5 rounded-lg shadow-lg animate-fade-in flex items-center space-x-2">
                      <Check className="h-4 w-4 text-emerald-400" />
                      <span>Successfully exported exam as {exportSuccess}!</span>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        )}
      </main>

      {/* Settings Modal */}
      <SettingsModal isOpen={isSettingsOpen} onClose={() => setIsSettingsOpen(false)} />
    </div>
  );
}
