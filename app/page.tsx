 
'use client';

import { useState } from 'react';

interface Course {
  id: string;
  name: string;
  day: string;
  startTime: string;
  endTime: string;
}

export default function Home() {
  const [courses, setCourses] = useState<Course[]>([]);
  const [formData, setFormData] = useState({
    name: '',
    day: 'Monday',
    startTime: '',
    endTime: '',
  });
  const [error, setError] = useState('');
  const [aiSuggestion, setAiSuggestion] = useState('');
  const [loadingAi, setLoadingAi] = useState(false);
  const [clashResult, setClashResult] = useState<{
    type: 'success' | 'clash';
    clashes?: Array<{
      course1: string;
      course2: string;
      day: string;
      time: string;
    }>;
  } | null>(null);
  const [showAiPanel, setShowAiPanel] = useState(false);
  const [hasCheckedClashes, setHasCheckedClashes] = useState(false);

  const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];

  const hasTimeOverlap = (start1: string, end1: string, start2: string, end2: string): boolean => {
    return start1 < end2 && start2 < end1;
  };

  const checkClash = (newDay: string, newStartTime: string, newEndTime: string): boolean => {
    return courses.some((course) => {
      if (course.day === newDay) {
        return hasTimeOverlap(newStartTime, newEndTime, course.startTime, course.endTime);
      }
      return false;
    });
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const getAiSuggestion = async () => {
    if (!courses.length) return;

    setLoadingAi(true);
    setAiSuggestion('');
    setShowAiPanel(true);

    try {
      const res = await fetch('/api/suggest', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          courses,
          hasClash: clashResult?.type === 'clash',
          clashDetails: clashResult?.type === 'clash' ? clashResult.clashes ?? [] : [],
        }),
      });

      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        throw new Error(data?.error || data?.suggestion || 'Unable to get AI suggestion.');
      }

      setAiSuggestion(data.suggestion || 'No suggestion available right now.');
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Something went wrong. Please try again.';
      setAiSuggestion(errorMessage);
    } finally {
      setLoadingAi(false);
    }
  };
  const handleAddCourse = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!formData.name || !formData.startTime || !formData.endTime) {
      setError('Please fill in all fields');
      return;
    }

    if (checkClash(formData.day, formData.startTime, formData.endTime)) {
      setError('Timetable Clash Detected!');
      return;
    }

    const newCourse: Course = {
      id: Date.now().toString(),
      name: formData.name,
      day: formData.day,
      startTime: formData.startTime,
      endTime: formData.endTime,
    };

    setCourses((prev) => [...prev, newCourse]);
    setFormData({
      name: '',
      day: 'Monday',
      startTime: '',
      endTime: '',
    });
    setHasCheckedClashes(false);
    setShowAiPanel(false);
    setAiSuggestion('');
  };

  const handleDeleteCourse = (id: string) => {
    setCourses((prev) => prev.filter((course) => course.id !== id));
  };

  const detectAllClashes = () => {
    const detectedClashes: Array<{
      course1: string;
      course2: string;
      day: string;
      time: string;
    }> = [];

    for (let i = 0; i < courses.length; i++) {
      for (let j = i + 1; j < courses.length; j++) {
        const course1 = courses[i];
        const course2 = courses[j];

        if (course1.day === course2.day) {
          if (hasTimeOverlap(course1.startTime, course1.endTime, course2.startTime, course2.endTime)) {
            detectedClashes.push({
              course1: course1.name,
              course2: course2.name,
              day: course1.day,
              time: `${course1.startTime}-${course1.endTime} & ${course2.startTime}-${course2.endTime}`,
            });
          }
        }
      }
    }

    if (detectedClashes.length > 0) {
      setClashResult({ type: 'clash', clashes: detectedClashes });
    } else {
      setClashResult({ type: 'success' });
    }
    setHasCheckedClashes(true);
    setShowAiPanel(false);
    setAiSuggestion('');
  };

  const timetableByDay: { [key: string]: Course[] } = {};
  days.forEach((day) => {
    timetableByDay[day] = courses.filter((course) => course.day === day);
  });

  return (
    <main className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-6 md:p-12">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="mb-10">
          <h1 className="text-5xl font-bold text-indigo-900">ClashFree</h1>
          <p className="text-xl text-indigo-700 mt-2">AI Timetable Clash Detector</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Form Section */}
          <div className="lg:col-span-1">
            <form onSubmit={handleAddCourse} className="bg-white rounded-lg shadow-lg p-6">
              <h2 className="text-2xl font-bold text-gray-800 mb-6">Add Course</h2>

              {error && (
                <div className="mb-4 p-3 bg-red-100 border border-red-400 rounded text-red-700 font-semibold">
                  {error}
                </div>
              )}

              <div className="mb-4">
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Course Name
                </label>
                <input
                  type="text"
                  name="name"
                  value={formData.name}
                  onChange={handleInputChange}
                  placeholder="e.g., Mathematics 101"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div className="mb-4">
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Day
                </label>
                <select
                  name="day"
                  value={formData.day}
                  onChange={handleInputChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  {days.map((day) => (
                    <option key={day} value={day}>
                      {day}
                    </option>
                  ))}
                </select>
              </div>

              <div className="mb-4">
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Start Time
                </label>
                <input
                  type="time"
                  name="startTime"
                  value={formData.startTime}
                  onChange={handleInputChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div className="mb-6">
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  End Time
                </label>
                <input
                  type="time"
                  name="endTime"
                  value={formData.endTime}
                  onChange={handleInputChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <button
                type="submit"
                className="w-full bg-indigo-600 text-white font-semibold py-2 px-4 rounded-md hover:bg-indigo-700 transition-colors"
              >
                Add Course
              </button>
            </form>
          </div>

          {/* Timetable Section */}
          <div className="lg:col-span-2">
            <div className="bg-white rounded-lg shadow-lg p-6">
              <h2 className="text-2xl font-bold text-gray-800 mb-6">My Timetable</h2>

              {courses.length === 0 ? (
                <p className="text-gray-500 text-center py-8">
                  No courses added yet. Add your first course to get started!
                </p>
              ) : (
                <div className="space-y-6">
                  {days.map((day) => (
                    <div key={day}>
                      <h3 className="text-lg font-bold text-indigo-600 mb-3">{day}</h3>
                      {timetableByDay[day].length === 0 ? (
                        <p className="text-gray-400 text-sm ml-2">No classes</p>
                      ) : (
                        <div className="space-y-2">
                          {timetableByDay[day]
                            .sort((a, b) => a.startTime.localeCompare(b.startTime))
                            .map((course) => (
                              <div
                                key={course.id}
                                className="flex items-center justify-between bg-indigo-50 border-l-4 border-indigo-500 p-4 rounded"
                              >
                                <div>
                                  <p className="font-semibold text-gray-800">{course.name}</p>
                                  <p className="text-sm text-gray-600">
                                    {course.startTime} - {course.endTime}
                                  </p>
                                </div>
                                <button
                                  onClick={() => handleDeleteCourse(course.id)}
                                  className="text-red-500 hover:text-red-700 font-semibold transition-colors"
                                >
                                  Delete
                                </button>
                              </div>
                            ))}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Action Buttons */}
            {courses.length > 0 && (
              <div className="mt-6 flex flex-col gap-3 sm:flex-row">
                <button
                  onClick={detectAllClashes}
                  className="flex-1 bg-blue-600 text-white font-bold py-3 px-6 rounded-lg hover:bg-blue-700 hover:shadow-lg transition-all duration-200 transform hover:scale-105"
                >
                  🔍 Check Clash
                </button>

                {hasCheckedClashes && (
                  <button
                    type="button"
                    onClick={() => {
                      void getAiSuggestion();
                    }}
                    disabled={loadingAi}
                    className="flex-1 bg-gradient-to-r from-purple-600 to-blue-600 text-white font-bold py-3 px-6 rounded-lg hover:from-purple-700 hover:to-blue-700 hover:shadow-lg transition-all duration-200 transform hover:scale-105 disabled:opacity-60"
                  >
                    {loadingAi ? 'Thinking...' : '🤖 Ask AI'}
                  </button>
                )}
              </div>
            )}

            {showAiPanel && hasCheckedClashes && (
              <div className="mt-4 rounded-xl border border-purple-200 bg-gradient-to-br from-purple-50 to-blue-50 p-4 shadow-sm">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex-1">
                    <p className="text-sm font-semibold text-purple-800">AI Assistant</p>
                    {loadingAi && <p className="mt-1 text-sm text-purple-700">Thinking...</p>}
                    {!loadingAi && !aiSuggestion && (
                      <p className="mt-1 text-sm text-purple-700">
                        Ask AI to review your timetable and provide guidance.
                      </p>
                    )}
                    {aiSuggestion && (
                      <p className="mt-1 text-sm leading-6 text-purple-700">{aiSuggestion}</p>
                    )}
                  </div>
                  <button
                    onClick={() => setShowAiPanel(false)}
                    className="text-sm font-semibold text-purple-700 hover:text-purple-900"
                  >
                    Close
                  </button>
                </div>
              </div>
            )}

            {/* Clash Result Display */}
            {clashResult && (
  <div className="mt-6">
    {clashResult.type === 'success' ? (
      <div className="bg-green-50 border-2 border-green-400 rounded-lg p-5">
        <p className="text-green-700 font-bold text-lg">✅ No timetable clashes found.</p>
        <p className="text-green-600 text-sm mt-1">Your schedule looks great!</p>
      </div>
    ) : (
      <div className="bg-red-50 border-2 border-red-400 rounded-lg p-5">
        <p className="text-red-700 font-bold text-lg mb-3">⚠️ Clash Detected!</p>
        {clashResult.clashes?.map((clash, index) => (
          <div key={index} className="mb-3 pb-3 border-b border-red-200 last:border-b-0">
            <p className="text-red-700 font-semibold">
              {clash.course1} & {clash.course2}
            </p>
            <p className="text-red-600 text-sm mt-1">
              Day: <span className="font-semibold">{clash.day}</span>
            </p>
            <p className="text-red-600 text-sm">
              Time: <span className="font-semibold">{clash.time}</span>
            </p>
          </div>
        ))}
      </div>
    )}
              </div>
            )}
          </div>
        </div>
      </div>
    </main>
  );
}