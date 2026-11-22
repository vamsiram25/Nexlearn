import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMutation } from '@tanstack/react-query';
import { coursesApi } from '../services/api';
import toast from 'react-hot-toast';
import { Plus, Trash2, ChevronRight, ChevronLeft, BookOpen, Check } from 'lucide-react';

const CATEGORIES = ['Web Development', 'Data Science', 'Backend Development', 'Mobile', 'DevOps', 'Design', 'Other'];
const LEVELS = ['Beginner', 'Intermediate', 'Advanced'];

interface ModuleDraft { title: string; lessons: { title: string; type: string; description: string }[] }

export default function CourseCreate() {
  const navigate = useNavigate();
  const [step, setStep] = useState(0);
  const [courseId, setCourseId] = useState<string | null>(null);
  const [basic, setBasic] = useState({ title: '', description: '', category: CATEGORIES[0], level: LEVELS[0], price: '0' });
  const [modules, setModules] = useState<ModuleDraft[]>([{ title: 'Module 1', lessons: [{ title: '', type: 'VIDEO', description: '' }] }]);

  const steps = ['Basic Info', 'Modules & Lessons', 'Review & Publish'];

  const createCourseMutation = useMutation({
    mutationFn: async () => {
      // 1. Create course
      const courseRes = await coursesApi.create({
        title: basic.title,
        description: basic.description,
        category: basic.category,
        level: basic.level,
        price: parseFloat(basic.price) || 0,
      });
      const course = courseRes.data.data;
      setCourseId(course.id);

      // 2. Create modules + lessons
      for (const mod of modules) {
        const modRes = await coursesApi.addModule(course.id, { title: mod.title });
        const moduleId = modRes.data.data.id;
        for (const lesson of mod.lessons) {
          if (lesson.title) {
            await coursesApi.addLesson(moduleId, {
              title: lesson.title,
              type: lesson.type,
              description: lesson.description,
            });
          }
        }
      }
      return course;
    },
    onSuccess: (course) => {
      toast.success('Course created successfully!');
      navigate(`/courses/${course.id}`);
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.error || 'Failed to create course');
    },
  });

  const addModule = () => setModules([...modules, { title: `Module ${modules.length + 1}`, lessons: [{ title: '', type: 'VIDEO', description: '' }] }]);
  const removeModule = (i: number) => setModules(modules.filter((_, idx) => idx !== i));
  const addLesson = (mi: number) => {
    const updated = [...modules];
    updated[mi].lessons.push({ title: '', type: 'VIDEO', description: '' });
    setModules(updated);
  };
  const removeLesson = (mi: number, li: number) => {
    const updated = [...modules];
    updated[mi].lessons = updated[mi].lessons.filter((_, idx) => idx !== li);
    setModules(updated);
  };
  const updateLesson = (mi: number, li: number, field: string, value: string) => {
    const updated = [...modules];
    (updated[mi].lessons[li] as any)[field] = value;
    setModules(updated);
  };

  const canNext = () => {
    if (step === 0) return basic.title && basic.description;
    if (step === 1) return modules.every((m) => m.title);
    return true;
  };

  return (
    <div className="max-w-3xl mx-auto px-4 py-8">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900 mb-2">Create New Course</h1>

        {/* Step indicator */}
        <div className="flex items-center gap-2 mt-4">
          {steps.map((s, i) => (
            <div key={s} className="flex items-center gap-2">
              <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium transition-colors ${i < step ? 'bg-green-500 text-white' : i === step ? 'bg-primary-600 text-white' : 'bg-gray-200 text-gray-500'}`}>
                {i < step ? <Check className="w-4 h-4" /> : i + 1}
              </div>
              <span className={`text-sm font-medium hidden sm:block ${i === step ? 'text-gray-900' : 'text-gray-400'}`}>{s}</span>
              {i < steps.length - 1 && <ChevronRight className="w-4 h-4 text-gray-300" />}
            </div>
          ))}
        </div>
      </div>

      <div className="card p-6">
        {/* Step 0: Basic Info */}
        {step === 0 && (
          <div className="space-y-5">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Course Title *</label>
              <input className="input-field" placeholder="e.g. Complete React Masterclass" value={basic.title}
                onChange={(e) => setBasic({ ...basic, title: e.target.value })} />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Description *</label>
              <textarea className="input-field min-h-[120px] resize-y" placeholder="Describe what students will learn…"
                value={basic.description} onChange={(e) => setBasic({ ...basic, description: e.target.value })} />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Category</label>
                <select className="input-field" value={basic.category} onChange={(e) => setBasic({ ...basic, category: e.target.value })}>
                  {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Level</label>
                <select className="input-field" value={basic.level} onChange={(e) => setBasic({ ...basic, level: e.target.value })}>
                  {LEVELS.map((l) => <option key={l}>{l}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Price (USD)</label>
                <input className="input-field" type="number" min="0" step="0.01" placeholder="0 = Free"
                  value={basic.price} onChange={(e) => setBasic({ ...basic, price: e.target.value })} />
              </div>
            </div>
          </div>
        )}

        {/* Step 1: Modules */}
        {step === 1 && (
          <div className="space-y-5">
            {modules.map((mod, mi) => (
              <div key={mi} className="border border-gray-200 rounded-xl p-4">
                <div className="flex items-center gap-3 mb-4">
                  <input className="input-field flex-1" placeholder="Module title" value={mod.title}
                    onChange={(e) => { const u = [...modules]; u[mi].title = e.target.value; setModules(u); }} />
                  {modules.length > 1 && (
                    <button onClick={() => removeModule(mi)} className="text-red-400 hover:text-red-600">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
                <div className="space-y-3 ml-4">
                  {mod.lessons.map((lesson, li) => (
                    <div key={li} className="flex items-start gap-2 p-3 bg-gray-50 rounded-lg">
                      <div className="flex-1 space-y-2">
                        <input className="input-field text-sm py-1.5" placeholder="Lesson title" value={lesson.title}
                          onChange={(e) => updateLesson(mi, li, 'title', e.target.value)} />
                        <div className="flex items-center gap-2">
                          <select className="input-field text-sm py-1.5 w-32" value={lesson.type}
                            onChange={(e) => updateLesson(mi, li, 'type', e.target.value)}>
                            <option value="VIDEO">Video</option>
                            <option value="TEXT">Text</option>
                            <option value="RESOURCE">Resource</option>
                          </select>
                          <input className="input-field text-sm py-1.5 flex-1" placeholder="Description (optional)"
                            value={lesson.description} onChange={(e) => updateLesson(mi, li, 'description', e.target.value)} />
                        </div>
                      </div>
                      {mod.lessons.length > 1 && (
                        <button onClick={() => removeLesson(mi, li)} className="text-red-400 hover:text-red-600 mt-1">
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  ))}
                  <button onClick={() => addLesson(mi)} className="text-sm text-primary-600 hover:text-primary-700 flex items-center gap-1 font-medium">
                    <Plus className="w-3.5 h-3.5" /> Add Lesson
                  </button>
                </div>
              </div>
            ))}
            <button onClick={addModule} className="btn-secondary w-full flex items-center justify-center gap-2 py-3">
              <Plus className="w-4 h-4" /> Add Module
            </button>
          </div>
        )}

        {/* Step 2: Review */}
        {step === 2 && (
          <div className="space-y-6">
            <div className="bg-blue-50 rounded-xl p-5 border border-blue-200">
              <div className="flex items-center gap-3 mb-4">
                <BookOpen className="w-6 h-6 text-blue-600" />
                <h3 className="font-semibold text-blue-900">Course Summary</h3>
              </div>
              <dl className="space-y-2 text-sm">
                <div className="flex gap-2"><dt className="text-gray-500 w-24 flex-shrink-0">Title:</dt><dd className="font-medium text-gray-900">{basic.title}</dd></div>
                <div className="flex gap-2"><dt className="text-gray-500 w-24 flex-shrink-0">Category:</dt><dd className="text-gray-900">{basic.category}</dd></div>
                <div className="flex gap-2"><dt className="text-gray-500 w-24 flex-shrink-0">Level:</dt><dd className="text-gray-900">{basic.level}</dd></div>
                <div className="flex gap-2"><dt className="text-gray-500 w-24 flex-shrink-0">Price:</dt><dd className="text-gray-900">{basic.price === '0' ? 'Free' : `$${basic.price}`}</dd></div>
                <div className="flex gap-2"><dt className="text-gray-500 w-24 flex-shrink-0">Modules:</dt><dd className="text-gray-900">{modules.length}</dd></div>
                <div className="flex gap-2"><dt className="text-gray-500 w-24 flex-shrink-0">Lessons:</dt><dd className="text-gray-900">{modules.reduce((a, m) => a + m.lessons.filter(l => l.title).length, 0)}</dd></div>
              </dl>
            </div>
            <p className="text-sm text-gray-500">The course will be created in <strong>Draft</strong> status. You can upload videos and publish when ready.</p>
          </div>
        )}
      </div>

      {/* Nav buttons */}
      <div className="flex items-center justify-between mt-6">
        <button onClick={() => setStep(step - 1)} disabled={step === 0} className="btn-secondary flex items-center gap-2 disabled:opacity-40">
          <ChevronLeft className="w-4 h-4" /> Back
        </button>
        {step < steps.length - 1 ? (
          <button onClick={() => setStep(step + 1)} disabled={!canNext()} className="btn-primary flex items-center gap-2 disabled:opacity-40">
            Next <ChevronRight className="w-4 h-4" />
          </button>
        ) : (
          <button onClick={() => createCourseMutation.mutate()} disabled={createCourseMutation.isPending} className="btn-primary flex items-center gap-2">
            {createCourseMutation.isPending ? 'Creating…' : '🚀 Create Course'}
          </button>
        )}
      </div>
    </div>
  );
}
