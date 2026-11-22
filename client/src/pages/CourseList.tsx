import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { coursesApi } from '../services/api';
import { Course } from '../types';
import { Search, BookOpen, Users, Layers, ChevronLeft, ChevronRight, Filter } from 'lucide-react';

const CATEGORIES = ['All', 'Web Development', 'Data Science', 'Backend Development', 'Mobile', 'DevOps', 'Design'];
const LEVELS = ['All', 'Beginner', 'Intermediate', 'Advanced'];

function CourseCard({ course }: { course: Course }) {
  const gradients = [
    'from-blue-400 to-blue-700',
    'from-purple-400 to-purple-700',
    'from-green-400 to-green-700',
    'from-orange-400 to-orange-700',
    'from-pink-400 to-pink-700',
    'from-teal-400 to-teal-700',
  ];
  const grad = gradients[course.title.length % gradients.length];

  return (
    <Link to={`/courses/${course.id}`} className="card overflow-hidden block group">
      <div className={`h-36 bg-gradient-to-br ${grad} flex items-center justify-center`}>
        <BookOpen className="w-12 h-12 text-white/60 group-hover:scale-110 transition-transform" />
      </div>
      <div className="p-4">
        <div className="flex items-center gap-2 mb-2">
          {course.level && (
            <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-primary-100 text-primary-700">{course.level}</span>
          )}
          {course.category && (
            <span className="text-xs text-gray-500 truncate">{course.category}</span>
          )}
        </div>
        <h3 className="font-semibold text-gray-900 mb-1 line-clamp-2 leading-snug">{course.title}</h3>
        <div className="flex items-center gap-2 mt-2 mb-3">
          <div className="w-6 h-6 rounded-full bg-gray-200 flex items-center justify-center text-xs font-medium text-gray-600">
            {course.instructor?.name?.[0]}
          </div>
          <span className="text-sm text-gray-500 truncate">{course.instructor?.name}</span>
        </div>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3 text-xs text-gray-500">
            <span className="flex items-center gap-1"><Users className="w-3.5 h-3.5" />{course._count?.enrollments ?? 0}</span>
            <span className="flex items-center gap-1"><Layers className="w-3.5 h-3.5" />{course._count?.modules ?? 0} modules</span>
          </div>
          <div className="font-bold text-primary-600">
            {Number(course.price) === 0 ? 'Free' : `$${Number(course.price).toFixed(2)}`}
          </div>
        </div>
      </div>
    </Link>
  );
}

export default function CourseList() {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');
  const [level, setLevel] = useState('All');
  const [page, setPage] = useState(1);
  const [debouncedSearch, setDebouncedSearch] = useState('');

  const { data, isLoading } = useQuery({
    queryKey: ['courses', debouncedSearch, category, level, page],
    queryFn: () => coursesApi.getAll({
      page: String(page),
      limit: '12',
      ...(debouncedSearch && { search: debouncedSearch }),
      ...(category !== 'All' && { category }),
      ...(level !== 'All' && { level }),
    }),
  });

  const courses: Course[] = data?.data?.data ?? [];
  const pagination = data?.data?.pagination;

  const handleSearch = (val: string) => {
    setSearch(val);
    clearTimeout((handleSearch as any)._timer);
    (handleSearch as any)._timer = setTimeout(() => { setDebouncedSearch(val); setPage(1); }, 400);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Explore Courses</h1>
        <p className="text-gray-500">Find the perfect course to advance your skills</p>
      </div>

      {/* Search + Filters */}
      <div className="flex flex-col md:flex-row gap-3 mb-6">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input className="input-field pl-10" placeholder="Search courses…" value={search}
            onChange={(e) => handleSearch(e.target.value)} />
        </div>
        <select className="input-field md:w-48" value={category} onChange={(e) => { setCategory(e.target.value); setPage(1); }}>
          {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
        </select>
        <select className="input-field md:w-40" value={level} onChange={(e) => { setLevel(e.target.value); setPage(1); }}>
          {LEVELS.map((l) => <option key={l}>{l}</option>)}
        </select>
      </div>

      {/* Grid */}
      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="card overflow-hidden animate-pulse">
              <div className="h-36 bg-gray-200" />
              <div className="p-4 space-y-2">
                <div className="h-3 bg-gray-200 rounded w-1/2" />
                <div className="h-4 bg-gray-200 rounded" />
                <div className="h-4 bg-gray-200 rounded w-3/4" />
              </div>
            </div>
          ))}
        </div>
      ) : courses.length === 0 ? (
        <div className="text-center py-20">
          <BookOpen className="w-16 h-16 text-gray-200 mx-auto mb-4" />
          <h3 className="text-xl font-semibold text-gray-700 mb-2">No courses found</h3>
          <p className="text-gray-400">Try adjusting your search or filters.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          {courses.map((c) => <CourseCard key={c.id} course={c} />)}
        </div>
      )}

      {/* Pagination */}
      {pagination && pagination.totalPages > 1 && (
        <div className="flex items-center justify-center gap-4 mt-10">
          <button onClick={() => setPage(page - 1)} disabled={page === 1} className="btn-secondary flex items-center gap-1 py-2 px-4 text-sm disabled:opacity-40">
            <ChevronLeft className="w-4 h-4" /> Prev
          </button>
          <span className="text-sm text-gray-600">Page {page} of {pagination.totalPages}</span>
          <button onClick={() => setPage(page + 1)} disabled={page === pagination.totalPages} className="btn-secondary flex items-center gap-1 py-2 px-4 text-sm disabled:opacity-40">
            Next <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
}
