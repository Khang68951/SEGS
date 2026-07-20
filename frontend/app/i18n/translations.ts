export type Language = "en" | "vi";

export type TranslationKey = keyof typeof en;

const en = {
    // App header
    "app.title": "SEGS",
    "app.subtitle": "Strict Context-Bounding Exam Generator",
    "app.badge": "Grounded AI",

    // Upload page
    "upload.heading": "Eliminate Hallucinations in Assessments",
    "upload.description":
        "Upload your course outlines, textbooks, or lecture transcripts. SEGS confines the generation model strictly to uploaded paragraphs, mapping every generated option to verifiable source citation hashes.",
    "upload.dropzone": "Drag & drop your files here, or click to browse",
    "upload.supported": "Supports PDF, DOCX, or TXT (Max 15MB)",
    "upload.samples.heading": "Or select a curriculum sample file",
    "upload.paragraphs": "Paragraph Contexts",
    "upload.loadSample": "Load Sample",

    // Config page
    "config.heading": "Configure Assessment Output",
    "config.bound": "Bound",
    "config.questionCount": "Number of Questions",
    "config.questions": "Questions",
    "config.min": "2 Min",
    "config.max": "Max",
    "config.formats": "Question Formats",
    "config.multipleChoice": "Multiple Choice",
    "config.fillInBlank": "Fill in the Blank",
    "config.shortAnswer": "Short Answer",
    "config.strictness": "Bounding Strictness Level",
    "config.groundedMode": "Grounded AI Mode",
    "config.absoluteTitle": "Absolute Grounded (100% Citation)",
    "config.absoluteDesc":
        "Forces strict local attention masks. Forbids pre-trained weights from generating nouns or numeric assets unless explicitly in the text. Full generation audit runs automatically.",
    "config.recommended": "Recommended",
    "config.highRigorTitle": "High Rigor Context (Semantics Match)",
    "config.highRigorDesc":
        "Permits descriptive rewording of concepts, but holds facts to source paragraphs. Low probability warnings alert educators to verify citations.",
    "config.back": "Back to Upload",
    "config.generate": "Initialize Grounded Generation",

    // Analyzing page
    "analyzing.heading": "Analyzing & Bounds Verification",
    "analyzing.subtitle":
        "Running token boundary mapping. Validating Gemma weights against context hashes...",

    // Workspace - general
    "workspace.studentView": "Student View",
    "workspace.educatorAudit": "Educator Audit",
    "workspace.uploadNew": "Upload New File",
    "workspace.sourceContext": "Source Context",
    "workspace.strictBoundary":
        "Strict Boundary Verified: Generated questions are bound to the segments below. Clicking a citation code (e.g. [P1]) will focus the source paragraph.",
    "workspace.quizInProgress": "QUIZ IN PROGRESS",
    "workspace.gradedScorecard": "GRADED SCORECARD",
    "workspace.result": "Result",
    "workspace.question": "QUESTION",
    "workspace.correct": "CORRECT",
    "workspace.incorrect": "INCORRECT",
    "workspace.source": "Source",
    "workspace.typeAnswer": "Type the missing word here...",
    "workspace.explainAnswer": "Explain your answer in a few sentences...",
    "workspace.groundedExplanation": "Grounded Explanation",
    "workspace.oobAlert":
        "Out-of-Bounds Alert: This question represents an AI Hallucination because it queries context vectors not documented in the source segments.",
    "workspace.allCited": "All questions are strictly cited.",
    "workspace.practiceComplete": "Practice exam complete.",
    "workspace.submit": "Submit Answers",
    "workspace.retake": "Retake Exam",

    // Educator view
    "educator.totalQuestions": "TOTAL QUESTIONS",
    "educator.strictlyCompliant": "STRICTLY COMPLIANT",
    "educator.oobLeak": "OOB LEAK DETECTED",
    "educator.alignmentRate": "ALIGNMENT RATE",
    "educator.oobDetected": "Out-of-Bounds Hallucinations Detected",
    "educator.oobDesc":
        "questions references facts outside the uploaded context document. Prune them below to maintain 100% curriculum bounds.",
    "educator.prune": "Prune Hallucinations",
    "educator.hallucinationRisk": "HALLUCINATION RISK",
    "educator.aligned": "100% ALIGNED",
    "educator.citation": "Citation",
    "educator.editQuestion": "Edit Question",
    "educator.remove": "Remove",
    "educator.saveUpdates": "Save Updates",
    "educator.cancel": "Cancel",
    "educator.questionText": "Question Text",
    "educator.options": "Options (Multiple Choice)",
    "educator.correctAnswer": "Correct Answer",
    "educator.citationSection": "Citation Section",
    "educator.expectedAnswer": "Expected Answer",
    "educator.hallucinationVector": "Hallucination Fact Vector",
    "educator.oobEntity":
        "The topic model identified an out-of-bounds entity reference. Facts regarding",
    "educator.unsupported": "are unsupported by the loaded document.",
    "educator.prunedCount": "Pruned exam contains",
    "educator.exportJson": "Export JSON",
    "educator.exportMd": "Export MD Exam",
    "educator.exportSuccess": "Successfully exported exam as",
    "educator.answerLabel": "(Answer)",

    // Settings modal
    "settings.title": "Settings",
    "settings.theme": "Theme",
    "settings.light": "Light",
    "settings.dark": "Dark",
    "settings.language": "Language",
    "settings.english": "English",
    "settings.vietnamese": "Tiếng Việt",
    "settings.defaults": "Default Quiz Settings",
    "settings.defaultQuestionCount": "Default Question Count",
    "settings.defaultQuestionTypes": "Default Question Types",
    "settings.save": "Save Settings",
    "settings.saved": "Settings saved!",

    // Log messages
    "log.contacting": "[SYSTEM] Contacting Flask backend at",
    "log.source": "[SYSTEM] Source:",
    "log.uploading": "[SYSTEM] Uploading file bytes to Gemini AI backend...",
    "log.received": "[OK] Gemini AI response received and parsed.",
    "log.generated": "[SYSTEM] Generated",
    "log.questionsFrom": "questions from the uploaded content.",
    "log.totalReturned": "[SYSTEM] Total questions returned:",
    "log.cover": "[SYSTEM] Questions cover:",
    "log.complete": "[OK] Analysis complete! Loading workspace...",
    "log.error": "[ERROR]",
    "log.failed": "[ERROR] Failed to connect to Flask backend:",
    "log.checkBackend": "[SYSTEM] Please check if the Flask backend is running on",
    "log.ingestion": "[OK] File ingestion complete. Total tokens parsed:",
    "log.hashes": "[INFO] Created local hashes for paragraph vectors",
    "log.audit": "[AUDIT] Temperature set to 0.00. Sampling overrides locked. Creativity parameter: DISABLED.",
    "log.bounds": "[BOUNDS CHECK] Auditing generated outputs. Verified 0 external entity leaks.",
    "log.formatting": "[SYSTEM] Formatting output schemas. Compiling correct answers and citation offsets.",
};

const vi: typeof en = {
    "app.title": "SEGS",
    "app.subtitle": "Trình Tạo Đề Thi Giới Hạn Ngữ Cảnh Nghiêm Ngặt",
    "app.badge": "Grounded AI",

    "upload.heading": "Loại Bỏ Ảo Giác Trong Đánh Giá",
    "upload.description":
        "Tải lên đề cương khóa học, sách giáo khoa hoặc bản ghi bài giảng. SEGS giới hạn mô hình tạo đề chỉ trong các đoạn văn đã tải lên, ánh xạ mọi lựa chọn được tạo đến mã băm trích dẫn nguồn có thể xác minh.",
    "upload.dropzone": "Kéo & thả tệp vào đây, hoặc nhấp để duyệt",
    "upload.supported": "Hỗ trợ PDF, DOCX hoặc TXT (Tối đa 15MB)",
    "upload.samples.heading": "Hoặc chọn một tệp mẫu chương trình giảng dạy",
    "upload.paragraphs": "Đoạn Văn Ngữ Cảnh",
    "upload.loadSample": "Tải Mẫu",

    "config.heading": "Cấu Hình Đầu Ra Đánh Giá",
    "config.bound": "Ràng buộc",
    "config.questionCount": "Số Lượng Câu Hỏi",
    "config.questions": "Câu hỏi",
    "config.min": "Tối thiểu 2",
    "config.max": "Tối đa",
    "config.formats": "Định Dạng Câu Hỏi",
    "config.multipleChoice": "Trắc Nghiệm",
    "config.fillInBlank": "Điền Vào Chỗ Trống",
    "config.shortAnswer": "Trả Lời Ngắn",
    "config.strictness": "Mức Độ Nghiêm Ngặt Giới Hạn",
    "config.groundedMode": "Chế Độ Grounded AI",
    "config.absoluteTitle": "Giới Hạn Tuyệt Đối (100% Trích Dẫn)",
    "config.absoluteDesc":
        "Ép buộc mặt nạ chú ý cục bộ nghiêm ngặt. Cấm trọng số đã huấn luyện tạo ra danh từ hoặc số liệu trừ khi có trong văn bản. Kiểm tra toàn bộ quá trình tạo được chạy tự động.",
    "config.recommended": "Khuyến Nghị",
    "config.highRigorTitle": "Ngữ Cảnh Nghiêm Ngặt Cao (Khớp Ngữ Nghĩa)",
    "config.highRigorDesc":
        "Cho phép diễn đạt lại mô tả các khái niệm, nhưng giữ nguyên sự kiện theo đoạn nguồn. Cảnh báo xác suất thấp để giáo viên xác minh trích dẫn.",
    "config.back": "Quay Lại Tải Lên",
    "config.generate": "Khởi Tạo Tạo Đề Giới Hạn",

    "analyzing.heading": "Đang Phân Tích & Xác Minh Giới Hạn",
    "analyzing.subtitle":
        "Đang chạy ánh xạ ranh giới token. Xác thực trọng số Gemma với mã băm ngữ cảnh...",

    "workspace.studentView": "Góc Nhìn Học Sinh",
    "workspace.educatorAudit": "Kiểm Tra Giáo Viên",
    "workspace.uploadNew": "Tải Tệp Mới",
    "workspace.sourceContext": "Ngữ Cảnh Nguồn",
    "workspace.strictBoundary":
        "Xác Minh Ranh Giới Nghiêm Ngặt: Các câu hỏi được tạo bị giới hạn trong các đoạn dưới đây. Nhấp vào mã trích dẫn (ví dụ: [P1]) sẽ tập trung vào đoạn nguồn.",
    "workspace.quizInProgress": "BÀI KIỂM TRA ĐANG DIỄN RA",
    "workspace.gradedScorecard": "BẢNG ĐIỂM ĐÃ CHẤM",
    "workspace.result": "Kết quả",
    "workspace.question": "CÂU HỎI",
    "workspace.correct": "ĐÚNG",
    "workspace.incorrect": "SAI",
    "workspace.source": "Nguồn",
    "workspace.typeAnswer": "Nhập từ còn thiếu vào đây...",
    "workspace.explainAnswer": "Giải thích câu trả lời của bạn trong vài câu...",
    "workspace.groundedExplanation": "Giải Thích Có Căn Cứ:",
    "workspace.oobAlert":
        "Cảnh Báo Ngoài Phạm Vi: Câu hỏi này thể hiện Ảo Giác AI vì nó truy vấn vector ngữ cảnh không được ghi trong các đoạn nguồn.",
    "workspace.allCited": "Tất cả câu hỏi đều được trích dẫn nghiêm ngặt.",
    "workspace.practiceComplete": "Bài kiểm tra thực hành đã hoàn thành.",
    "workspace.submit": "Nộp Bài",
    "workspace.retake": "Làm Lại Bài Kiểm Tra",

    "educator.totalQuestions": "TỔNG SỐ CÂU HỎI",
    "educator.strictlyCompliant": "TUÂN THỦ NGHIÊM NGẶT",
    "educator.oobLeak": "RÒ RỈ OOB PHÁT HIỆN",
    "educator.alignmentRate": "TỶ LỆ CĂN CHỈNH",
    "educator.oobDetected": "Đã Phát Hiện Ảo Giác Ngoài Phạm Vi",
    "educator.oobDesc":
        "câu hỏi tham chiếu sự kiện ngoài tài liệu ngữ cảnh đã tải lên. Hãy cắt bỏ chúng bên dưới để duy trì 100% ranh giới chương trình.",
    "educator.prune": "Cắt Bỏ Ảo Giác",
    "educator.hallucinationRisk": "NGUY CƠ ẢO GIÁC",
    "educator.aligned": "100% CĂN CHỈNH",
    "educator.citation": "Trích dẫn",
    "educator.editQuestion": "Chỉnh Sửa Câu Hỏi",
    "educator.remove": "Xóa",
    "educator.saveUpdates": "Lưu Thay Đổi",
    "educator.cancel": "Hủy",
    "educator.questionText": "Nội Dung Câu Hỏi",
    "educator.options": "Lựa Chọn (Trắc Nghiệm)",
    "educator.correctAnswer": "Đáp Án Đúng",
    "educator.citationSection": "Phần Trích Dẫn",
    "educator.expectedAnswer": "Đáp Án Mong Đợi",
    "educator.hallucinationVector": "Vector Sự Kiện Ảo Giác",
    "educator.oobEntity":
        "Mô hình chủ đề đã xác định một tham chiếu thực thể ngoài phạm vi. Các sự kiện liên quan đến",
    "educator.unsupported": "không được hỗ trợ bởi tài liệu đã tải.",
    "educator.prunedCount": "Bài kiểm tra đã cắt bỏ chứa",
    "educator.exportJson": "Xuất JSON",
    "educator.exportMd": "Xuất MD Đề Thi",
    "educator.exportSuccess": "Đã xuất bài kiểm tra thành công dưới dạng",
    "educator.answerLabel": "(Đáp Án)",

    "settings.title": "Cài Đặt",
    "settings.theme": "Giao Diện",
    "settings.light": "Sáng",
    "settings.dark": "Tối",
    "settings.language": "Ngôn Ngữ",
    "settings.english": "English",
    "settings.vietnamese": "Tiếng Việt",
    "settings.defaults": "Cài Đặt Mặc Định Bài Kiểm Tra",
    "settings.defaultQuestionCount": "Số Câu Hỏi Mặc Định",
    "settings.defaultQuestionTypes": "Loại Câu Hỏi Mặc Định",
    "settings.save": "Lưu Cài Đặt",
    "settings.saved": "Đã lưu cài đặt!",

    "log.contacting": "[SYSTEM] Đang kết nối đến Flask backend tại",
    "log.source": "[SYSTEM] Nguồn:",
    "log.uploading": "[SYSTEM] Đang tải byte tệp lên Gemini AI backend...",
    "log.received": "[OK] Đã nhận và phân tích phản hồi Gemini AI.",
    "log.generated": "[SYSTEM] Đã tạo",
    "log.questionsFrom": "câu hỏi từ nội dung đã tải lên.",
    "log.totalReturned": "[SYSTEM] Tổng số câu hỏi trả về:",
    "log.cover": "[SYSTEM] Câu hỏi bao gồm:",
    "log.complete": "[OK] Phân tích hoàn tất! Đang tải không gian làm việc...",
    "log.error": "[LỖI]",
    "log.failed": "[LỖI] Không thể kết nối đến Flask backend:",
    "log.checkBackend": "[SYSTEM] Vui lòng kiểm tra Flask backend đang chạy tại",
    "log.ingestion": "[OK] Nạp tệp hoàn tất. Tổng số token đã phân tích:",
    "log.hashes": "[INFO] Đã tạo mã băm cục bộ cho vector đoạn văn",
    "log.audit": "[AUDIT] Nhiệt độ đặt về 0.00. Đã khóa ghi đè lấy mẫu. Tham số sáng tạo: ĐÃ TẮT.",
    "log.bounds": "[BOUNDS CHECK] Đang kiểm tra đầu ra đã tạo. Đã xác minh 0 rò rỉ thực thể bên ngoài.",
    "log.formatting": "[SYSTEM] Đang định dạng lược đồ đầu ra. Biên soạn đáp án đúng và độ lệch trích dẫn.",
};

export const translations = { en, vi };

export function getTranslation(key: keyof typeof en, lang: Language): string {
    const val = translations[lang][key] ?? translations.en[key] ?? key;
    if (typeof val === "string") return val;
    return key;
}
