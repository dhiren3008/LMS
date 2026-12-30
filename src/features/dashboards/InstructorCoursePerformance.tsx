import { BookOpen } from 'lucide-react';
import { Link } from 'react-router-dom';
import { CourseCard } from '@/components/shared/CourseCard';
import { buttonVariants } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import type { InstructorCoursePerformanceItem } from '@/features/dashboards/instructorDashboardApi';

interface InstructorCoursePerformanceProps {
    courses: InstructorCoursePerformanceItem[];
    isLoading: boolean;
    hasSearchQuery: boolean;
}

/** Top assigned course performance cards linking directly to Course Content Builder. */
export function InstructorCoursePerformance({
    courses,
    isLoading,
    hasSearchQuery,
}: InstructorCoursePerformanceProps) {
    const visibleCourses = courses.slice(0, 2);

    return (
        <section aria-label='Course performace' className='space-y-3'>
            <div className='flex items-center justify-between gap-2'>
                <h2 className='text-base font-semibold text-foreground'>Course performance</h2>
                <Link to='/instructor/courses' className=' text-xs font-medium text-primary hover:underline'
                >
                    Manage all modules
                </Link>
            </div>
            
            {isLoading ? (
             <div className='grid grid-cols-1 gap-4 md:grid-cols-2'>
                {[1, 2].map((n) => (
                    <Card key={n} className='h-80 animate-pulse bg-card'/>
                ))}
             </div>   
            ): visibleCourses.length === 0 ? (
                <Card className='flex flex-col items-center justify-center gap-2 border-dashed p-8 text-center'>
                    <BookOpen className='h-7 w-7 text-muted-foreground'/>
                    <p className='text-sm font-medium text-foreground'>
                        {hasSearchQuery ? 'No matching assigned courses' : 'No courses assigned yet'}
                    </p>
                    <p className='text-xs text-muted-foreground'>
                        {hasSearchQuery ? 'Try clearing or adjusting your search query.' : 'Courses assigned to you by an admin will appear here.'}
                    </p>
                </Card>
            ) : (
                <div className='grid grid-cols-1 gap-4 md:grid-cols-2'>
                    {visibleCourses.map((item) => {
                        const studentLabel = item.studentCount === 1 ? 'student' : 'students';
                        const moduleLabel = item.moduleCount === 1 ? 'module' : 'modules';
                        const lessonLabel = item.lessonCount === 1 ? 'lesson' : 'lessons';
                        const quizLabel = item.quizCount === 1 ? 'quiz' : 'quizzes';

                        return (
                            <CourseCard
                                key={item.course.id}
                                course={item.course}
                                categoryName={item.categoryName}
                                showStatus
                                progressPercent={item.avgCompletionPercent}
                                progressLabel="Avg. completion"
                                headerRight={<span className="text-muted-foreground">{item.studentCount} {studentLabel}</span>}
                                statsText={`${item.moduleCount} ${moduleLabel} · ${item.lessonCount} ${lessonLabel} · ${item.quizCount} ${quizLabel}`}
                                actionSlot={
                                    <Link
                                    to={`/instructor/courses/${item.course.id}/content`}
                                    className={buttonVariants({ variant: 'outline', size: 'sm', className: 'w-full' })}
                                    >
                                    Edit lessons
                                    </Link>
                                }
                            />
                        )
                    })}
                </div>
            )}

        </section>
    )
}