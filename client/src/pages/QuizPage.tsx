import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useQuery, useMutation } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import {
  CheckCircle2,
  XCircle,
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  RotateCcw,
  Trophy,
  Check,
  Award,
  BookOpen,
  Clock,
  HelpCircle,
  ChevronLeft,
  ChevronRight,
  Send,
  AlertTriangle,
  GraduationCap,
  Sparkles,
  BarChart3,
  CheckCircle,
} from 'lucide-react';
import { Quiz, Question, QuizAttempt } from '../types';
import { quizzesApi } from '../services/api';
import { useAuthStore } from '../stores/authStore';

interface GradedAnswerItem {
  id?: string;
  questionId: string;
  selectedOption: number;
  isCorrect: boolean;
  question?: {
    id: string;
    text: string;
    options: string[];
    correctOption?: number;
    explanation?: string;
    points: number;
  };
}

interface SubmissionResult {
  attempt?: QuizAttempt;
  score: number;
  totalScore: number;
  percentage: number;
  passed: boolean;
  answers: GradedAnswerItem[];
}

/**
 * Animated circular score gauge component for the results screen
 */
function AnimatedScoreCircle({
  percentage,
  passed,
}: {
  percentage: number;
  passed: boolean;
}) {
  const [animatedPct, setAnimatedPct] = useState(0);

  useEffect(() => {
    const timer = setTimeout(() => {
      setAnimatedPct(percentage);
    }, 150);
    return () => clearTimeout(timer);
  }, [percentage]);

  const radius = 68;
  const strokeWidth = 10;
  const normalizedRadius = radius - strokeWidth / 2;
  const circumference = normalizedRadius * 2 * Math.PI;
  const strokeDashoffset = circumference - (animatedPct / 100) * circumference;

  const colorClass = passed ? 'text-emerald-500' : 'text-rose-500';
  const badgeBg = passed
    ? 'bg-emerald-100 text-emerald-800'
    : 'bg-rose-100 text-rose-800';

  return (
    <div className="relative inline-flex items-center justify-center">
      <svg
        height={radius * 2}
        width={radius * 2}
        className="transform -rotate-90 transition-all duration-1000 ease-out"
      >
        {/* Background track circle */}
        <circle
          stroke="currentColor"
          fill="transparent"
          strokeWidth={strokeWidth}
          className="text-gray-100"
          r={normalizedRadius}
          cx={radius}
          cy={radius}
        />
        {/* Animated colored progress stroke */}
        <circle
          stroke="currentColor"
          fill="transparent"
          strokeWidth={strokeWidth}
          strokeDasharray={`${circumference} ${circumference}`}
          style={{
            strokeDashoffset,
            transition: 'stroke-dashoffset 1.2s cubic-bezier(0.4, 0, 0.2, 1)',
          }}
          strokeLinecap="round"
          className={colorClass}
          r={normalizedRadius}
          cx={radius}
          cy={radius}
        />
      </svg>
      {/* Center text */}
      <div className="absolute inset-0 flex flex-col items-center justify-center select-none">
        <span className="text-3xl font-extrabold tracking-tight text-gray-900">
          {animatedPct}%
        </span>
        <span
          className={`text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full mt-1 ${badgeBg}`}
        >
          {passed ? 'Passed' : 'Failed'}
        </span>
      </div>
    </div>
  );
}

export default function QuizPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuthStore();

  // Quiz taking state
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [submittedResult, setSubmittedResult] = useState<SubmissionResult | null>(null);
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [reviewFilter, setReviewFilter] = useState<'all' | 'correct' | 'wrong'>('all');
  const [timeRemaining, setTimeRemaining] = useState<number | null>(null);

  // Fetch quiz data using React Query
  const {
    data: quiz,
    isLoading,
    isError,
    error,
    refetch,
  } = useQuery<Quiz>({
    queryKey: ['quiz', id],
    queryFn: async () => {
      if (!id) throw new Error('Quiz ID is required');
      const res = await quizzesApi.getById(id);
      return res.data?.data || res.data;
    },
    enabled: !!id,
    staleTime: 1000 * 60 * 5, // 5 minutes
  });

  const questions: Question[] = useMemo(() => {
    if (!quiz?.questions) return [];
    return [...quiz.questions].sort((a, b) => (a.order || 0) - (b.order || 0));
  }, [quiz]);

  const totalQuestions = questions.length;
  const currentQuestion = questions[currentQuestionIndex];
  const answeredCount = Object.keys(answers).length;
  const unansweredCount = Math.max(0, totalQuestions - answeredCount);
  const isLastQuestion = currentQuestionIndex === totalQuestions - 1;

  // Initialize timer if quiz has timeLimit (in minutes)
  useEffect(() => {
    if (quiz?.timeLimit && quiz.timeLimit > 0 && timeRemaining === null && !submittedResult) {
      setTimeRemaining(quiz.timeLimit * 60);
    }
  }, [quiz, timeRemaining, submittedResult]);

  // Submit attempt mutation
  const submitMutation = useMutation({
    mutationFn: async (payloadAnswers: { questionId: string; selectedOption: number }[]) => {
      if (!id) throw new Error('Quiz ID is required');
      const response = await quizzesApi.submitAttempt(id, payloadAnswers);
      return response.data?.data || response.data;
    },
    onSuccess: (data) => {
      const attemptData = data.attempt || data;
      const score = data.score ?? attemptData?.score ?? 0;
      const totalScore =
        data.totalScore ??
        attemptData?.totalScore ??
        questions.reduce((acc, q) => acc + (q.points || 1), 0);
      const percentage =
        data.percentage ??
        attemptData?.percentage ??
        (totalScore > 0 ? Math.round((score / totalScore) * 100) : 0);
      const passed =
        data.passed ??
        attemptData?.passed ??
        percentage >= (quiz?.passingScore || 70);

      const gradedAnswers: GradedAnswerItem[] = attemptData?.answers || [];

      setSubmittedResult({
        attempt: attemptData,
        score,
        totalScore,
        percentage,
        passed,
        answers: gradedAnswers,
      });

      setShowConfirmModal(false);

      if (passed) {
        toast.success(`Congratulations! You passed with ${percentage}%!`);
      } else {
        toast.error(`Quiz completed. You scored ${percentage}%. Try again to pass!`);
      }
    },
    onError: (err: any) => {
      const msg =
        err?.response?.data?.message ||
        err?.response?.data?.error ||
        err?.message ||
        'Failed to submit quiz. Please try again.';
      toast.error(msg);
    },
  });

  // Handler for submitting quiz
  const handleSubmitQuiz = useCallback(() => {
    if (!quiz || questions.length === 0) return;

    // Build payload including all questions (unanswered recorded as -1)
    const payload = questions.map((q) => ({
      questionId: q.id,
      selectedOption: answers[q.id] !== undefined ? answers[q.id] : -1,
    }));

    submitMutation.mutate(payload);
  }, [quiz, questions, answers, submitMutation]);

  // Countdown timer effect
  useEffect(() => {
    if (timeRemaining === null || submittedResult !== null) return;

    if (timeRemaining <= 0) {
      toast('Time is up! Submitting your quiz automatically...', {
        icon: '⏰',
      });
      handleSubmitQuiz();
      return;
    }

    const interval = setInterval(() => {
      setTimeRemaining((prev) => (prev !== null && prev > 0 ? prev - 1 : 0));
    }, 1000);

    return () => clearInterval(interval);
  }, [timeRemaining, submittedResult, handleSubmitQuiz]);

  // Format time remaining
  const formattedTime = useMemo(() => {
    if (timeRemaining === null) return null;
    const mins = Math.floor(timeRemaining / 60);
    const secs = timeRemaining % 60;
    return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
  }, [timeRemaining]);

  // Option selection
  const handleSelectOption = (questionId: string, optionIndex: number) => {
    if (submittedResult) return; // Prevent selection after submission
    setAnswers((prev) => ({
      ...prev,
      [questionId]: optionIndex,
    }));
  };

  // Retake quiz handler
  const handleRetakeQuiz = () => {
    setSubmittedResult(null);
    setAnswers({});
    setCurrentQuestionIndex(0);
    setShowConfirmModal(false);
    setReviewFilter('all');
    if (quiz?.timeLimit && quiz.timeLimit > 0) {
      setTimeRemaining(quiz.timeLimit * 60);
    } else {
      setTimeRemaining(null);
    }
    toast.success('Quiz reset! You can now retake the quiz.');
  };

  // Prepared list of questions for detailed review
  const reviewQuestions = useMemo(() => {
    if (!quiz?.questions) return [];
    return questions.map((q, idx) => {
      const gradedAns = submittedResult?.answers?.find(
        (a) => a.questionId === q.id || a.question?.id === q.id
      );
      const selectedOption =
        gradedAns !== undefined ? gradedAns.selectedOption : (answers[q.id] ?? -1);
      const isCorrect = gradedAns !== undefined ? gradedAns.isCorrect : false;
      const correctOption =
        gradedAns?.question?.correctOption ?? q.correctOption;
      const explanation = gradedAns?.question?.explanation || q.explanation;

      return {
        index: idx + 1,
        id: q.id,
        text: q.text,
        options: q.options,
        points: q.points || 1,
        selectedOption,
        isCorrect,
        correctOption,
        explanation,
      };
    });
  }, [quiz, questions, submittedResult, answers]);

  // Filtered review questions
  const filteredReviewQuestions = useMemo(() => {
    if (reviewFilter === 'correct') {
      return reviewQuestions.filter((q) => q.isCorrect);
    }
    if (reviewFilter === 'wrong') {
      return reviewQuestions.filter((q) => !q.isCorrect);
    }
    return reviewQuestions;
  }, [reviewQuestions, reviewFilter]);

  // Loading State
  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex flex-col justify-center items-center px-4 py-12">
        <div className="w-full max-w-3xl space-y-6 animate-pulse">
          <div className="h-8 bg-gray-200 rounded-lg w-1/3"></div>
          <div className="bg-white rounded-2xl p-8 border border-gray-100 shadow-sm space-y-6">
            <div className="h-6 bg-gray-200 rounded w-1/4"></div>
            <div className="h-10 bg-gray-200 rounded w-3/4"></div>
            <div className="space-y-3 pt-4">
              <div className="h-14 bg-gray-100 rounded-xl"></div>
              <div className="h-14 bg-gray-100 rounded-xl"></div>
              <div className="h-14 bg-gray-100 rounded-xl"></div>
              <div className="h-14 bg-gray-100 rounded-xl"></div>
            </div>
            <div className="flex justify-between pt-6 border-t border-gray-100">
              <div className="h-10 bg-gray-200 rounded-lg w-28"></div>
              <div className="h-10 bg-gray-200 rounded-lg w-28"></div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Error State
  if (isError || !quiz) {
    return (
      <div className="min-h-screen bg-gray-50 flex flex-col justify-center items-center px-4 py-12">
        <div className="max-w-md w-full bg-white rounded-2xl shadow-sm border border-gray-100 p-8 text-center space-y-4">
          <div className="w-16 h-16 bg-red-100 text-red-600 rounded-full flex items-center justify-center mx-auto">
            <AlertCircle className="w-8 h-8" />
          </div>
          <h2 className="text-xl font-bold text-gray-900">Quiz Not Found</h2>
          <p className="text-gray-600 text-sm">
            {(error as any)?.message ||
              'We were unable to load the quiz details. It might have been deleted or moved.'}
          </p>
          <div className="flex items-center justify-center gap-3 pt-4">
            <button
              onClick={() => refetch()}
              className="px-5 py-2.5 rounded-lg text-sm font-medium bg-primary-600 text-white hover:bg-primary-700 transition"
            >
              Try Again
            </button>
            <button
              onClick={() => navigate(-1)}
              className="px-5 py-2.5 rounded-lg text-sm font-medium border border-gray-300 text-gray-700 hover:bg-gray-50 transition"
            >
              Go Back
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Empty questions state
  if (totalQuestions === 0) {
    return (
      <div className="min-h-screen bg-gray-50 flex flex-col justify-center items-center px-4 py-12">
        <div className="max-w-md w-full bg-white rounded-2xl shadow-sm border border-gray-100 p-8 text-center space-y-4">
          <div className="w-16 h-16 bg-yellow-100 text-yellow-600 rounded-full flex items-center justify-center mx-auto">
            <HelpCircle className="w-8 h-8" />
          </div>
          <h2 className="text-xl font-bold text-gray-900">No Questions Available</h2>
          <p className="text-gray-600 text-sm">
            This quiz does not contain any questions at the moment. Please check back later.
          </p>
          <button
            onClick={() => navigate(-1)}
            className="btn-primary inline-flex items-center gap-2 mt-4"
          >
            <ArrowLeft className="w-4 h-4" /> Go Back
          </button>
        </div>
      </div>
    );
  }

  // ==========================================
  // RESULTS SCREEN AFTER SUBMISSION
  // ==========================================
  if (submittedResult) {
    const correctCount = reviewQuestions.filter((q) => q.isCorrect).length;
    const wrongCount = totalQuestions - correctCount;

    return (
      <div className="min-h-screen bg-gray-50/70 py-8 px-4 sm:px-6 lg:px-8">
        <div className="max-w-4xl mx-auto space-y-8">
          {/* Top navigation link */}
          <div className="flex items-center justify-between">
            <button
              onClick={() => {
                if (quiz.courseId) {
                  navigate(`/courses/${quiz.courseId}/learn`);
                } else {
                  navigate(-1);
                }
              }}
              className="inline-flex items-center gap-2 text-sm font-medium text-gray-600 hover:text-gray-900 transition"
            >
              <ArrowLeft className="w-4 h-4" />
              {quiz.course?.title ? `Back to ${quiz.course.title}` : 'Back to Course'}
            </button>

            <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider">
              Attempt Summary
            </span>
          </div>

          {/* Results Summary Hero Card */}
          <div
            className={`rounded-2xl border p-6 sm:p-8 shadow-sm transition-all bg-white relative overflow-hidden ${
              submittedResult.passed
                ? 'border-emerald-200 shadow-emerald-50'
                : 'border-rose-200 shadow-rose-50'
            }`}
          >
            {/* Background decorative glow */}
            <div
              className={`absolute -right-12 -top-12 w-48 h-48 rounded-full blur-3xl opacity-20 pointer-events-none ${
                submittedResult.passed ? 'bg-emerald-500' : 'bg-rose-500'
              }`}
            />

            <div className="flex flex-col md:flex-row items-center justify-between gap-8">
              {/* Score circle */}
              <div className="flex flex-col items-center text-center">
                <AnimatedScoreCircle
                  percentage={submittedResult.percentage}
                  passed={submittedResult.passed}
                />
                <p className="mt-3 text-xs font-medium text-gray-500">
                  Passing Score: {quiz.passingScore}%
                </p>
              </div>

              {/* Status and summary details */}
              <div className="flex-1 text-center md:text-left space-y-2">
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wide">
                  {submittedResult.passed ? (
                    <span className="flex items-center gap-1 text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
                      <Trophy className="w-3.5 h-3.5" /> Passed Successfully
                    </span>
                  ) : (
                    <span className="flex items-center gap-1 text-rose-700 bg-rose-50 px-2.5 py-0.5 rounded-full border border-rose-200">
                      <AlertTriangle className="w-3.5 h-3.5" /> Minimum Score Not Met
                    </span>
                  )}
                </div>

                <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-900">
                  {submittedResult.passed
                    ? 'Outstanding Job! You Passed!'
                    : 'Good Effort! Keep Practicing!'}
                </h1>

                <p className="text-gray-600 text-sm max-w-xl">
                  {submittedResult.passed
                    ? `Great mastery of the material! You scored ${submittedResult.percentage}%, well above the required passing threshold of ${quiz.passingScore}%.`
                    : `You scored ${submittedResult.percentage}%, which is below the ${quiz.passingScore}% required to pass this quiz. Review the feedback below and give it another shot!`}
                </p>

                {/* Stat pills */}
                <div className="grid grid-cols-3 gap-3 pt-4 max-w-md">
                  <div className="bg-gray-50 rounded-xl p-3 border border-gray-100 text-center">
                    <span className="text-xs text-gray-500 font-medium block">
                      Score
                    </span>
                    <span className="text-base sm:text-lg font-bold text-gray-900">
                      {submittedResult.score} / {submittedResult.totalScore}
                    </span>
                  </div>
                  <div className="bg-emerald-50/60 rounded-xl p-3 border border-emerald-100 text-center">
                    <span className="text-xs text-emerald-600 font-medium block">
                      Correct
                    </span>
                    <span className="text-base sm:text-lg font-bold text-emerald-700">
                      {correctCount}
                    </span>
                  </div>
                  <div className="bg-rose-50/60 rounded-xl p-3 border border-rose-100 text-center">
                    <span className="text-xs text-rose-600 font-medium block">
                      Incorrect
                    </span>
                    <span className="text-base sm:text-lg font-bold text-rose-700">
                      {wrongCount}
                    </span>
                  </div>
                </div>
              </div>

              {/* Action buttons */}
              <div className="flex flex-col sm:flex-row md:flex-col gap-3 w-full md:w-auto">
                <button
                  onClick={handleRetakeQuiz}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-primary-600 hover:bg-primary-700 text-white font-semibold shadow-sm shadow-primary-200 transition"
                >
                  <RotateCcw className="w-4 h-4" />
                  Retake Quiz
                </button>

                {quiz.courseId ? (
                  <Link
                    to={`/courses/${quiz.courseId}/learn`}
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl border border-gray-300 bg-white hover:bg-gray-50 text-gray-700 font-semibold transition"
                  >
                    <BookOpen className="w-4 h-4" />
                    Continue Course
                  </Link>
                ) : (
                  <button
                    onClick={() => navigate('/courses')}
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl border border-gray-300 bg-white hover:bg-gray-50 text-gray-700 font-semibold transition"
                  >
                    <BookOpen className="w-4 h-4" />
                    Explore Courses
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Question Review Section Header */}
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-gray-200 pb-4">
              <div>
                <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">
                  <BarChart3 className="w-5 h-5 text-primary-600" />
                  Detailed Question Review
                </h2>
                <p className="text-sm text-gray-500">
                  Inspect your answers, the correct solutions, and explanations below.
                </p>
              </div>

              {/* Filter tabs */}
              <div className="inline-flex p-1 bg-gray-100 rounded-xl self-start sm:self-auto text-xs font-semibold">
                <button
                  onClick={() => setReviewFilter('all')}
                  className={`px-3 py-1.5 rounded-lg transition ${
                    reviewFilter === 'all'
                      ? 'bg-white text-gray-900 shadow-sm'
                      : 'text-gray-600 hover:text-gray-900'
                  }`}
                >
                  All ({reviewQuestions.length})
                </button>
                <button
                  onClick={() => setReviewFilter('correct')}
                  className={`px-3 py-1.5 rounded-lg transition ${
                    reviewFilter === 'correct'
                      ? 'bg-white text-emerald-700 shadow-sm'
                      : 'text-gray-600 hover:text-gray-900'
                  }`}
                >
                  Correct ({correctCount})
                </button>
                <button
                  onClick={() => setReviewFilter('wrong')}
                  className={`px-3 py-1.5 rounded-lg transition ${
                    reviewFilter === 'wrong'
                      ? 'bg-white text-rose-700 shadow-sm'
                      : 'text-gray-600 hover:text-gray-900'
                  }`}
                >
                  Incorrect ({wrongCount})
                </button>
              </div>
            </div>

            {/* Questions List */}
            <div className="space-y-6">
              {filteredReviewQuestions.map((q) => {
                const hasSelected = q.selectedOption !== undefined && q.selectedOption >= 0;

                return (
                  <div
                    key={q.id}
                    className={`bg-white rounded-2xl border p-6 shadow-sm transition-all ${
                      q.isCorrect
                        ? 'border-gray-200 border-l-4 border-l-emerald-500'
                        : 'border-gray-200 border-l-4 border-l-rose-500'
                    }`}
                  >
                    {/* Header */}
                    <div className="flex items-start justify-between gap-4 mb-4">
                      <div className="flex items-center gap-3">
                        <span className="inline-flex items-center justify-center w-7 h-7 rounded-lg bg-gray-100 text-gray-700 font-bold text-xs">
                          #{q.index}
                        </span>
                        <span className="text-xs font-medium text-gray-500">
                          {q.points} {q.points === 1 ? 'Point' : 'Points'}
                        </span>
                      </div>

                      {q.isCorrect ? (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                          <CheckCircle2 className="w-3.5 h-3.5" /> Correct (+{q.points})
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200">
                          <XCircle className="w-3.5 h-3.5" /> Incorrect (0 pts)
                        </span>
                      )}
                    </div>

                    {/* Question text */}
                    <h3 className="text-base sm:text-lg font-semibold text-gray-900 mb-5 leading-relaxed">
                      {q.text}
                    </h3>

                    {/* Options list */}
                    <div className="space-y-2.5">
                      {q.options.map((optText, optIdx) => {
                        const isSelected = q.selectedOption === optIdx;
                        const isTheCorrectOption =
                          q.correctOption !== undefined && q.correctOption === optIdx;

                        let cardStyle = 'border-gray-200 bg-gray-50/50 text-gray-700';
                        let badgeText: string | null = null;
                        let badgeClass = '';

                        if (isTheCorrectOption && isSelected) {
                          // Student chose the correct answer
                          cardStyle =
                            'border-emerald-500 bg-emerald-50/80 text-emerald-950 ring-1 ring-emerald-500';
                          badgeText = 'Your Answer (Correct)';
                          badgeClass = 'bg-emerald-600 text-white';
                        } else if (isTheCorrectOption && !isSelected) {
                          // Correct option that student missed
                          cardStyle =
                            'border-emerald-400 bg-emerald-50/40 text-emerald-900 border-dashed';
                          badgeText = 'Correct Answer';
                          badgeClass = 'bg-emerald-100 text-emerald-800 border border-emerald-300';
                        } else if (isSelected && !isTheCorrectOption) {
                          // Student chose the wrong option
                          cardStyle =
                            'border-rose-500 bg-rose-50/80 text-rose-950 ring-1 ring-rose-500';
                          badgeText = 'Your Answer';
                          badgeClass = 'bg-rose-600 text-white';
                        }

                        const optionLetter = String.fromCharCode(65 + optIdx);

                        return (
                          <div
                            key={optIdx}
                            className={`flex items-center justify-between p-3.5 sm:p-4 rounded-xl border text-sm transition-all ${cardStyle}`}
                          >
                            <div className="flex items-center gap-3">
                              <span
                                className={`w-7 h-7 rounded-lg flex items-center justify-center font-bold text-xs shrink-0 ${
                                  isSelected
                                    ? q.isCorrect
                                      ? 'bg-emerald-600 text-white'
                                      : 'bg-rose-600 text-white'
                                    : isTheCorrectOption
                                    ? 'bg-emerald-500 text-white'
                                    : 'bg-gray-200 text-gray-700'
                                }`}
                              >
                                {optionLetter}
                              </span>
                              <span className="font-medium">{optText}</span>
                            </div>

                            <div className="flex items-center gap-2 shrink-0">
                              {badgeText && (
                                <span
                                  className={`text-xs px-2.5 py-0.5 rounded-full font-semibold ${badgeClass}`}
                                >
                                  {badgeText}
                                </span>
                              )}
                              {isTheCorrectOption ? (
                                <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                              ) : isSelected && !q.isCorrect ? (
                                <XCircle className="w-5 h-5 text-rose-600" />
                              ) : null}
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    {/* Unanswered reminder if skipped */}
                    {!hasSelected && (
                      <p className="mt-3 text-xs text-amber-600 font-medium flex items-center gap-1.5">
                        <AlertCircle className="w-4 h-4" /> You left this question unanswered.
                      </p>
                    )}

                    {/* Explanation Box */}
                    {q.explanation && (
                      <div className="mt-4 p-4 rounded-xl bg-blue-50/80 border border-blue-200/80 text-blue-950 space-y-1">
                        <div className="flex items-center gap-1.5 text-blue-800 text-xs font-bold uppercase tracking-wide">
                          <HelpCircle className="w-4 h-4 text-blue-600" />
                          Explanation
                        </div>
                        <p className="text-sm text-blue-900 leading-relaxed pl-5">
                          {q.explanation}
                        </p>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Bottom sticky retake / back actions */}
          <div className="flex items-center justify-between pt-6 border-t border-gray-200">
            <button
              onClick={() => {
                if (quiz.courseId) {
                  navigate(`/courses/${quiz.courseId}/learn`);
                } else {
                  navigate(-1);
                }
              }}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl border border-gray-300 text-gray-700 hover:bg-gray-100 font-medium text-sm transition"
            >
              <ArrowLeft className="w-4 h-4" />
              Exit Quiz Review
            </button>

            <button
              onClick={handleRetakeQuiz}
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-primary-600 hover:bg-primary-700 text-white font-semibold text-sm transition shadow-sm"
            >
              <RotateCcw className="w-4 h-4" />
              Retake Quiz
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ==========================================
  // QUIZ TAKING INTERFACE (ONE QUESTION AT A TIME)
  // ==========================================
  const currentAnswer = answers[currentQuestion.id];
  const progressPercentage = Math.round(((currentQuestionIndex + 1) / totalQuestions) * 100);

  return (
    <div className="min-h-screen bg-gray-50/80 py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-3xl mx-auto space-y-6">
        {/* Back Link & Breadcrumb */}
        <div className="flex items-center justify-between">
          <button
            onClick={() => {
              if (
                answeredCount > 0 &&
                !window.confirm('Are you sure you want to exit? Your quiz progress will be lost.')
              ) {
                return;
              }
              navigate(-1);
            }}
            className="inline-flex items-center gap-2 text-sm font-medium text-gray-500 hover:text-gray-900 transition"
          >
            <ArrowLeft className="w-4 h-4" />
            Exit Quiz
          </button>

          {formattedTime && (
            <div
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full font-mono text-xs font-bold border transition-colors ${
                timeRemaining !== null && timeRemaining <= 120
                  ? 'bg-red-50 text-red-600 border-red-200 animate-pulse'
                  : 'bg-white text-gray-700 border-gray-200 shadow-sm'
              }`}
            >
              <Clock className="w-3.5 h-3.5 text-primary-600" />
              <span>Time Left: {formattedTime}</span>
            </div>
          )}
        </div>

        {/* Quiz Header Card */}
        <div className="bg-white rounded-2xl border border-gray-100 p-6 sm:p-7 shadow-sm">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 mb-1.5">
                <span className="badge-primary">Quiz Assessment</span>
                {quiz.course?.title && (
                  <span className="text-xs text-gray-500 font-medium">
                    in {quiz.course.title}
                  </span>
                )}
              </div>
              <h1 className="text-xl sm:text-2xl font-extrabold text-gray-900">
                {quiz.title}
              </h1>
              {quiz.description && (
                <p className="text-gray-600 text-sm mt-1 max-w-xl">
                  {quiz.description}
                </p>
              )}
            </div>

            {/* Badges */}
            <div className="flex sm:flex-col items-center sm:items-end gap-2 shrink-0">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                <Award className="w-3.5 h-3.5" />
                Passing: {quiz.passingScore}%
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-gray-100 text-gray-700">
                <HelpCircle className="w-3.5 h-3.5" />
                {totalQuestions} {totalQuestions === 1 ? 'Question' : 'Questions'}
              </span>
            </div>
          </div>

          {/* Progress Indicators */}
          <div className="mt-6 pt-6 border-t border-gray-100 space-y-3">
            <div className="flex items-center justify-between text-xs font-medium text-gray-500">
              <span>
                Question <strong className="text-gray-900">{currentQuestionIndex + 1}</strong> of{' '}
                <strong className="text-gray-900">{totalQuestions}</strong>
              </span>
              <span>
                <strong className="text-primary-600">{answeredCount}</strong> of{' '}
                {totalQuestions} answered
              </span>
            </div>

            {/* Horizontal Progress Bar */}
            <div className="w-full h-2 bg-gray-100 rounded-full overflow-hidden">
              <div
                className="h-full bg-primary-600 transition-all duration-300 ease-out rounded-full"
                style={{ width: `${progressPercentage}%` }}
              />
            </div>

            {/* Question Progress Dots / Pills */}
            <div className="flex items-center gap-2 pt-2 overflow-x-auto pb-1 scrollbar-thin">
              {questions.map((q, idx) => {
                const isAnswered = answers[q.id] !== undefined;
                const isCurrent = idx === currentQuestionIndex;

                let dotClasses =
                  'w-8 h-8 rounded-xl flex items-center justify-center text-xs font-semibold transition-all shrink-0 cursor-pointer ';

                if (isCurrent) {
                  dotClasses +=
                    'bg-primary-600 text-white ring-2 ring-primary-400 ring-offset-2 shadow-sm';
                } else if (isAnswered) {
                  dotClasses +=
                    'bg-primary-50 text-primary-700 border border-primary-200 hover:bg-primary-100';
                } else {
                  dotClasses +=
                    'bg-gray-50 text-gray-400 border border-gray-200 hover:bg-gray-100 hover:text-gray-600';
                }

                return (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() => setCurrentQuestionIndex(idx)}
                    className={dotClasses}
                    title={`Question ${idx + 1}${isAnswered ? ' (Answered)' : ' (Unanswered)'}`}
                  >
                    {idx + 1}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Current Question Card */}
        <div className="bg-white rounded-2xl border border-gray-100 p-6 sm:p-8 shadow-sm space-y-6">
          {/* Question Metadata */}
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-primary-600 bg-primary-50 px-3 py-1 rounded-full border border-primary-100">
              Question {currentQuestionIndex + 1}
            </span>
            <span className="text-xs font-semibold text-gray-500">
              {currentQuestion.points || 1}{' '}
              {(currentQuestion.points || 1) === 1 ? 'Point' : 'Points'}
            </span>
          </div>

          {/* Question Text */}
          <h2 className="text-lg sm:text-xl font-bold text-gray-900 leading-snug">
            {currentQuestion.text}
          </h2>

          {/* Radio Button Options Styled as Cards */}
          <div className="space-y-3 pt-2">
            {currentQuestion.options.map((optionText, optIdx) => {
              const isSelected = currentAnswer === optIdx;
              const optionLetter = String.fromCharCode(65 + optIdx);

              return (
                <label
                  key={optIdx}
                  onClick={() => handleSelectOption(currentQuestion.id, optIdx)}
                  className={`group relative flex items-center justify-between p-4 rounded-xl border-2 cursor-pointer transition-all ${
                    isSelected
                      ? 'border-primary-600 bg-primary-50/50 text-primary-950 shadow-sm ring-2 ring-primary-500/20'
                      : 'border-gray-200 bg-white hover:border-primary-300 hover:bg-primary-50/20 text-gray-800'
                  }`}
                >
                  <div className="flex items-center gap-4">
                    {/* Option letter pill */}
                    <span
                      className={`w-8 h-8 rounded-lg flex items-center justify-center font-bold text-xs transition-colors shrink-0 ${
                        isSelected
                          ? 'bg-primary-600 text-white'
                          : 'bg-gray-100 text-gray-600 group-hover:bg-primary-100 group-hover:text-primary-700'
                      }`}
                    >
                      {optionLetter}
                    </span>

                    {/* Hidden radio input for accessibility */}
                    <input
                      type="radio"
                      name={`question-${currentQuestion.id}`}
                      checked={isSelected}
                      onChange={() => handleSelectOption(currentQuestion.id, optIdx)}
                      className="sr-only"
                    />

                    <span className="font-medium text-sm sm:text-base leading-relaxed">
                      {optionText}
                    </span>
                  </div>

                  {/* Radio styled indicator */}
                  <div
                    className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 transition-all ${
                      isSelected
                        ? 'border-primary-600 bg-primary-600'
                        : 'border-gray-300 group-hover:border-primary-400'
                    }`}
                  >
                    {isSelected && <div className="w-2 h-2 rounded-full bg-white" />}
                  </div>
                </label>
              );
            })}
          </div>

          {/* Navigation & Submit Controls */}
          <div className="flex items-center justify-between pt-6 border-t border-gray-100 gap-3">
            {/* Previous Button */}
            <button
              type="button"
              onClick={() => setCurrentQuestionIndex((prev) => Math.max(0, prev - 1))}
              disabled={currentQuestionIndex === 0}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl border border-gray-300 text-gray-700 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed font-medium text-sm transition"
            >
              <ChevronLeft className="w-4 h-4" />
              Previous
            </button>

            {/* Answer status helper */}
            <span className="text-xs text-gray-400 hidden sm:inline-block">
              {currentAnswer !== undefined ? (
                <span className="text-emerald-600 font-medium flex items-center gap-1">
                  <Check className="w-3.5 h-3.5" /> Answered
                </span>
              ) : (
                'Choose an option above'
              )}
            </span>

            {/* Next or Submit Button */}
            {isLastQuestion ? (
              <button
                type="button"
                onClick={() => {
                  if (unansweredCount > 0) {
                    setShowConfirmModal(true);
                  } else {
                    handleSubmitQuiz();
                  }
                }}
                disabled={submitMutation.isPending}
                className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-sm transition shadow-sm disabled:opacity-50"
              >
                {submitMutation.isPending ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    Submitting...
                  </>
                ) : (
                  <>
                    <Send className="w-4 h-4" />
                    Submit Quiz
                  </>
                )}
              </button>
            ) : (
              <button
                type="button"
                onClick={() =>
                  setCurrentQuestionIndex((prev) =>
                    Math.min(totalQuestions - 1, prev + 1)
                  )
                }
                className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-primary-600 hover:bg-primary-700 text-white font-semibold text-sm transition shadow-sm"
              >
                Next
                <ChevronRight className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {/* Quick jump summary banner for remaining questions */}
        {unansweredCount > 0 && (
          <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex items-center justify-between text-xs sm:text-sm text-amber-800">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
              <span>
                You still have <strong>{unansweredCount}</strong> unanswered{' '}
                {unansweredCount === 1 ? 'question' : 'questions'}.
              </span>
            </div>
            <button
              onClick={() => {
                const firstUnanswered = questions.findIndex(
                  (q) => answers[q.id] === undefined
                );
                if (firstUnanswered !== -1) {
                  setCurrentQuestionIndex(firstUnanswered);
                }
              }}
              className="font-semibold text-amber-900 underline hover:text-amber-700 shrink-0"
            >
              Go to first unanswered
            </button>
          </div>
        )}
      </div>

      {/* Unanswered Questions Confirmation Modal */}
      {showConfirmModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-gray-100 space-y-4 animate-in fade-in zoom-in-95 duration-150">
            <div className="w-12 h-12 rounded-full bg-amber-100 text-amber-600 flex items-center justify-center mx-auto">
              <AlertTriangle className="w-6 h-6" />
            </div>

            <div className="text-center space-y-2">
              <h3 className="text-lg font-bold text-gray-900">
                Unanswered Questions
              </h3>
              <p className="text-sm text-gray-600">
                You have {unansweredCount} unanswered{' '}
                {unansweredCount === 1 ? 'question' : 'questions'} out of {totalQuestions}.
                Unanswered questions will be scored as 0 points.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row items-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => {
                  setShowConfirmModal(false);
                  const firstUnanswered = questions.findIndex(
                    (q) => answers[q.id] === undefined
                  );
                  if (firstUnanswered !== -1) {
                    setCurrentQuestionIndex(firstUnanswered);
                  }
                }}
                className="w-full sm:flex-1 px-4 py-2.5 rounded-xl border border-gray-300 text-gray-700 hover:bg-gray-50 font-medium text-sm transition"
              >
                Review Questions
              </button>

              <button
                type="button"
                onClick={handleSubmitQuiz}
                disabled={submitMutation.isPending}
                className="w-full sm:flex-1 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-sm transition shadow-sm disabled:opacity-50"
              >
                {submitMutation.isPending ? 'Submitting...' : 'Submit Anyway'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
