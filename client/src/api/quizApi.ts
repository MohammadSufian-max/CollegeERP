
import api from "@/api/axios";

// -------------------- Types --------------------

export interface Quiz {
  id: number;
  courseId: number;
  moduleId: number | null;
  title: string;
  description: string | null;
  duration: number;
  totalMarks: number;
  passingMarks: number;
  status: string;
  createdAt: string;
}

export interface QuizQuestion {
  id: number;
  quizId: number;
  question: string;
  questionType: "MCQ" | "TRUE_FALSE";
  optionA: string | null;
  optionB: string | null;
  optionC: string | null;
  optionD: string | null;
  marks: number;
  sequenceNumber: number;
}

export interface StudentQuizDetails {
  id: number;
  courseId: number;
  moduleId: number | null;
  title: string;
  description: string | null;
  duration: number;
  totalMarks: number;
  passingMarks: number;
  questions: QuizQuestion[];
}

export interface QuizAttempt {
  attemptId: number;
  quizId: number;
  startedAt: string;
  expiresAt: string;
  duration: number;
  totalMarks: number;
  status: string;
}

export interface QuizAnswer {
  questionId: number;
  selectedAnswer: string;
}

export interface QuizSubmitResult {
  attemptId: number;
  quizId: number;
  totalMarks: number;
  obtainedMarks: number;
  passingMarks: number;
  result: string;
  status: string;
  submittedAt: string;
}

export interface QuizAttemptHistoryItem {
  id: number;
  quizId: number;
  startedAt: string;
  submittedAt: string | null;
  totalMarks: number;
  obtainedMarks: number;
  result: string | null;
  status: string;
  createdAt: string;
}

export interface QuizAttemptResult {
  attemptId: number;
  quizId: number;
  quizTitle: string;
  startedAt: string;
  submittedAt: string;
  totalMarks: number;
  passingMarks: number;
  obtainedMarks: number;
  result: string;
  status: string;
  questions: {
    questionId: number;
    question: string;
    questionType: string;
    optionA: string | null;
    optionB: string | null;
    optionC: string | null;
    optionD: string | null;
    marks: number;
    sequenceNumber: number;
    selectedAnswer: string | null;
    correctAnswer: string;
    isCorrect: boolean;
    marksAwarded: number;
  }[];
}

// -------------------- API Functions --------------------

const BASE_URL = "/student";

export const getStudentQuizzes = async (): Promise<Quiz[]> => {
  const response = await api.get(`${BASE_URL}/quizzes`);
  return response.data.data;
};

export const getStudentQuizById = async (
  quizId: number
): Promise<StudentQuizDetails> => {
  const response = await api.get(`${BASE_URL}/quizzes/${quizId}`);
  return response.data.data;
};

export const startQuizAttempt = async (
  quizId: number
): Promise<QuizAttempt> => {
  const response = await api.post(
    `${BASE_URL}/quizzes/${quizId}/start`
  );
  return response.data.data;
};

export const saveQuizAnswers = async (
  attemptId: number,
  answers: QuizAnswer[]
) => {
  const response = await api.put(
    `${BASE_URL}/attempts/${attemptId}/answers`,
    { answers }
  );
  return response.data;
};

export const submitQuizAttempt = async (
  attemptId: number
): Promise<QuizSubmitResult> => {
  const response = await api.post(
    `${BASE_URL}/attempts/${attemptId}/submit`
  );
  return response.data.data;
};

export const getQuizAttemptHistory = async (
  quizId: number
): Promise<{
  quizId: number;
  quizTitle: string;
  attempts: QuizAttemptHistoryItem[];
}> => {
  const response = await api.get(
    `${BASE_URL}/quizzes/${quizId}/attempts`
  );
  return response.data.data;
};

export const getQuizAttemptResult = async (
  attemptId: number
): Promise<QuizAttemptResult> => {
  const response = await api.get(
    `${BASE_URL}/attempts/${attemptId}/result`
  );
  return response.data.data;
};
