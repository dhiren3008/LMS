import { useState } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Lock,
  Paperclip,
  PlayCircle,
} from 'lucide-react';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import type { SyllabusModuleGroup } from '@/features/courses/courseDetailsApi';
import type { Lesson } from '@/types';

interface CourseSyllabusCardProps {
  syllabus: SyllabusModuleGroup[];
  isEnrolled: boolean;
  completedLessonIds: string[];
  onPreviewLesson: (lesson: Lesson) => void;
}

/** Collapsible course syllabus displaying published modules and lessons. */
export function CourseSyllabusCard({
  syllabus,
  isEnrolled,
  completedLessonIds,
  onPreviewLesson,
}: CourseSyllabusCardProps) {
  const [openModuleIds, setOpenModuleIds] = useState<Set<string>>(
    () => new Set(syllabus[0] ? [syllabus[0].module.id] : []),
  );
  const completedSet = new Set(completedLessonIds);

  const toggleModule = (moduleId: string) => {
    setOpenModuleIds((prev) => {
      const next = new Set(prev);
      if (next.has(moduleId)) next.delete(moduleId);
      else next.add(moduleId);
      return next;
    });
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Course syllabus</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {syllabus.length === 0 ? (
          <p className="rounded-lg border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
            No published lessons have been added to this course yet.
          </p>
        ) : (
          syllabus.map((group, modIdx) => {
            const isOpen = openModuleIds.has(group.module.id);
            const lessonCountLabel = `${group.lessons.length} ${group.lessons.length === 1 ? 'lesson' : 'lessons'}`;

            return (
              <div
                key={group.module.id}
                className="overflow-hidden rounded-lg border border-border bg-card"
              >
                <button
                  type="button"
                  onClick={() => toggleModule(group.module.id)}
                  className="flex w-full items-center justify-between gap-3 bg-muted/40 px-4 py-3 text-left transition-colors hover:bg-muted/70"
                  aria-expanded={isOpen}
                >
                  <div className="flex min-w-0 items-center gap-2">
                    {isOpen ? (
                      <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground" />
                    ) : (
                      <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" />
                    )}
                    <span className="truncate text-sm font-semibold text-foreground">
                      Module {modIdx + 1}: {group.module.title}
                    </span>
                  </div>
                  <span className="shrink-0 text-xs text-muted-foreground">
                    {lessonCountLabel}
                  </span>
                </button>

                {isOpen && (
                  <ul className="divide-y divide-border">
                    {group.lessons.map((lesson, lessonIdx) => {
                      const isDone = completedSet.has(lesson.id);
                      const canPreview = !isEnrolled && lesson.isPreview;

                      return (
                        <li
                          key={lesson.id}
                          className="flex items-start justify-between gap-3 px-4 py-3"
                        >
                          <div className="flex min-w-0 items-start gap-2.5">
                            {isEnrolled ? (
                              isDone ? (
                                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-success" />
                              ) : (
                                <PlayCircle className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                              )
                            ) : canPreview ? (
                              <PlayCircle className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                            ) : (
                              <Lock className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
                            )}

                            <div className="min-w-0">
                              <p className="text-sm font-medium text-foreground">
                                {lessonIdx + 1}. {lesson.title}
                              </p>
                              {lesson.description && (
                                <p className="mt-0.5 line-clamp-2 text-xs text-muted-foreground">
                                  {lesson.description}
                                </p>
                              )}
                              {lesson.attachmentName && (
                                <span className="mt-1 inline-flex items-center gap-1 text-xs text-muted-foreground">
                                  <Paperclip className="h-3 w-3" />
                                  {lesson.attachmentName}
                                </span>
                              )}
                            </div>
                          </div>

                          {canPreview && (
                            <button
                              type="button"
                              onClick={() => onPreviewLesson(lesson)}
                              className="shrink-0 transition-opacity hover:opacity-80"
                              aria-label={`Preview ${lesson.title}`}
                            >
                              <StatusBadge status="preview" />
                            </button>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            );
          })
        )}
      </CardContent>
    </Card>
  );
}
