import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useQuery, useMutation } from '@tanstack/react-query';
import { coursesApi, enrollmentsApi } from '../services/api';
import { Course, Lesson, Module } from '../types';
import toast from 'react-hot-toast';
import {
  ArrowLeft, ChevronDown, ChevronRight, Play, FileText,
  CheckCircle, Circle, ArrowRight, Menu, X
} from 'lucide-react';

export default function CourseLearn() {
  const { id } = useParams<{ id: string }>();
  const [currentLesson, setCurrentLesson] = useState<Lesson | null>(null);
  const [openModules, setOpenModules] = useState<Set<string>>(new Set());
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [completedLessons, setCompletedLessons] = useState<Set<string>>(new Set());

  const { data } = useQuery({
    queryKey: ['course-learn', id],
    queryFn: () => coursesApi.getById(id!),
    enabled: !!id,
  });

  const { data: progressData } = useQuery({
    queryKey: ['progress-learn', id],
    queryFn: () => enrollmentsApi.getCourseProgress(id!),
    enabled: !!id,
    retry: false,
  });

  const course: Course | undefined = data?.data?.data;
  const enrollment = progressData?.data?.data;

  useEffect(() => {
    if (enrollment?.progress) {
      const done = new Set<string>(
        enrollment.progress.filter((p: any) => p.completed).map((p: any) => p.lessonId)
      );
      setCompletedLessons(done);
    }
  }, [enrollment]);

  useEffect(() => {
    if (course?.modules?.length && !currentLesson) {
      const firstModule = course.modules[0];
      if (firstModule.lessons?.length) {
        setCurrentLesson(firstModule.lessons[0]);
        setOpenModules(new Set([firstModule.id]));
      }
    }
  }, [course, currentLesson]);

  const progressMutation = useMutation({
    mutationFn: (lessonId: string) =>
      enrollmentsApi.updateProgress(lessonId, { completed: true }),
    onSuccess: (_, lessonId) => {
      setCompletedLessons((prev) => new Set([...prev, lessonId]));
      toast.success('Lesson completed! 🎉');
    },
  });

  const allLessons: Lesson[] = course?.modules?.flatMap((m) => m.lessons ?? []) ?? [];
  const currentIndex = currentLesson ? allLessons.findIndex((l) => l.id === currentLesson.id) : 0;
  const totalLessons = allLessons.length;
  const completedCount = completedLessons.size;
  const progressPct = totalLessons > 0 ? Math.round((completedCount / totalLessons) * 100) : 0;

  const toggleModule = (moduleId: string) => {
    setOpenModules((prev) => {
      const next = new Set(prev);
      next.has(moduleId) ? next.delete(moduleId) : next.add(moduleId);
      return next;
    });
  };

  if (!course) return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="animate-spin w-8 h-8 border-4 border-primary-600 border-t-transparent rounded-full" />
    </div>
  );

  return (
    <div className="min-h-screen bg-gray-900 flex flex-col">
      {/* Top bar */}
      <div className="bg-gray-800 border-b border-gray-700 px-4 h-14 flex items-center gap-4 flex-shrink-0">
        <Link to={`/courses/${id}`} className="text-gray-400 hover:text-white flex items-center gap-1 text-sm">
          <ArrowLeft className="w-4 h-4" /> Back
        </Link>
        <div className="flex-1 min-w-0">
          <h1 className="text-white font-medium truncate text-sm">{course.title}</h1>
        </div>
        <div className="flex items-center gap-3 flex-shrink-0">
          <div className="hidden sm:flex items-center gap-2 text-sm text-gray-400">
            <span>{completedCount}/{totalLessons}</span>
            <div className="w-24 bg-gray-600 rounded-full h-1.5">
              <div className="bg-green-500 h-1.5 rounded-full transition-all" style={{ width: `${progressPct}%` }} />
            </div>
            <span>{progressPct}%</span>
          </div>
          <button onClick={() => setSidebarOpen(!sidebarOpen)} className="text-gray-400 hover:text-white">
            {sidebarOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      <div className="flex flex-1 overflow-hidden">
        {/* Main area */}
        <div className="flex-1 flex flex-col overflow-y-auto">
          {/* Video / content area */}
          <div className="bg-black flex-shrink-0">
            {currentLesson?.type === 'VIDEO' ? (
              <div className="w-full aspect-video flex items-center justify-center bg-gray-900 max-h-[60vh]">
                {currentLesson.videoUrl ? (
                  <video controls className="w-full h-full" src={currentLesson.videoUrl} key={currentLesson.id} />
                ) : (
                  <div className="text-center text-white">
                    <div className="w-20 h-20 rounded-full bg-white/10 flex items-center justify-center mx-auto mb-4">
                      <Play className="w-10 h-10 text-white" />
                    </div>
                    <p className="text-gray-300">Video will appear here when uploaded</p>
                  </div>
                )}
              </div>
            ) : (
              <div className="w-full aspect-video flex items-center justify-center bg-gray-800 max-h-[60vh]">
                <FileText className="w-16 h-16 text-gray-500" />
              </div>
            )}
          </div>

          {/* Lesson info */}
          <div className="flex-1 p-6 bg-white">
            <div className="max-w-3xl mx-auto">
              <div className="flex items-start justify-between gap-4 mb-4">
                <div>
                  <h2 className="text-xl font-bold text-gray-900">{currentLesson?.title}</h2>
                  {currentLesson?.description && (
                    <p className="text-gray-500 mt-1">{currentLesson.description}</p>
                  )}
                </div>
                {currentLesson && !completedLessons.has(currentLesson.id) && (
                  <button onClick={() => progressMutation.mutate(currentLesson.id)}
                    disabled={progressMutation.isPending}
                    className="btn-secondary text-sm flex-shrink-0 flex items-center gap-2">
                    <CheckCircle className="w-4 h-4" /> Mark Complete
                  </button>
                )}
                {currentLesson && completedLessons.has(currentLesson.id) && (
                  <span className="flex items-center gap-1.5 text-green-600 text-sm font-medium">
                    <CheckCircle className="w-4 h-4" /> Completed
                  </span>
                )}
              </div>

              {currentLesson?.content && (
                <div className="prose prose-sm max-w-none text-gray-700 mt-4 p-4 bg-gray-50 rounded-lg whitespace-pre-wrap">
                  {currentLesson.content}
                </div>
              )}

              {/* Nav */}
              <div className="flex items-center justify-between mt-8 pt-4 border-t border-gray-200">
                <button
                  onClick={() => currentIndex > 0 && setCurrentLesson(allLessons[currentIndex - 1])}
                  disabled={currentIndex === 0}
                  className="btn-secondary flex items-center gap-2 text-sm disabled:opacity-40">
                  <ArrowLeft className="w-4 h-4" /> Previous
                </button>
                <span className="text-sm text-gray-500">{currentIndex + 1} / {totalLessons}</span>
                <button
                  onClick={() => currentIndex < totalLessons - 1 && setCurrentLesson(allLessons[currentIndex + 1])}
                  disabled={currentIndex === totalLessons - 1}
                  className="btn-primary flex items-center gap-2 text-sm disabled:opacity-40">
                  Next <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Sidebar */}
        {sidebarOpen && (
          <div className="w-80 bg-gray-800 flex-shrink-0 overflow-y-auto border-l border-gray-700">
            <div className="p-4 border-b border-gray-700">
              <h3 className="text-white font-semibold text-sm">Course Content</h3>
            </div>
            {course.modules?.map((module: Module) => (
              <div key={module.id} className="border-b border-gray-700">
                <button onClick={() => toggleModule(module.id)}
                  className="w-full flex items-center justify-between px-4 py-3 text-left hover:bg-gray-700 transition-colors">
                  <span className="text-gray-200 text-sm font-medium">{module.title}</span>
                  {openModules.has(module.id) ? (
                    <ChevronDown className="w-4 h-4 text-gray-400 flex-shrink-0" />
                  ) : (
                    <ChevronRight className="w-4 h-4 text-gray-400 flex-shrink-0" />
                  )}
                </button>
                {openModules.has(module.id) && (
                  <div>
                    {module.lessons?.map((lesson) => (
                      <button key={lesson.id}
                        onClick={() => setCurrentLesson(lesson)}
                        className={`w-full flex items-center gap-3 px-5 py-2.5 text-left hover:bg-gray-700 transition-colors ${currentLesson?.id === lesson.id ? 'bg-gray-700' : ''}`}>
                        <div className="flex-shrink-0">
                          {completedLessons.has(lesson.id) ? (
                            <CheckCircle className="w-4 h-4 text-green-500" />
                          ) : currentLesson?.id === lesson.id ? (
                            <div className="w-4 h-4 rounded-full border-2 border-primary-500 bg-primary-500" />
                          ) : (
                            <Circle className="w-4 h-4 text-gray-500" />
                          )}
                        </div>
                        <span className={`text-xs leading-snug ${currentLesson?.id === lesson.id ? 'text-white' : 'text-gray-400'}`}>
                          {lesson.title}
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
