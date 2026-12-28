import type { FilterConfig } from '@/components/shared/FilterBar';
import type { Course, SafeUser } from '@/types';

interface EnrollmentFilterParams {
  stateFilter: string;
  courseFilter: string;
  instructorFilter: string;
  courses: Course[];
  instructors: SafeUser[];
  onStateChange: (value: string) => void;
  onCourseChange: (value: string) => void;
  onInstructorChange: (value: string) => void;
}

/** Build FilterBar dropdown configs for the Admin Enrollments ledger. */
export function buildEnrollmentFilters({
  stateFilter,
  courseFilter,
  instructorFilter,
  courses,
  instructors,
  onStateChange,
  onCourseChange,
  onInstructorChange,
}: EnrollmentFilterParams): FilterConfig[] {
  return [
    {
      id: 'state',
      label: 'Filter by enrollment state',
      value: stateFilter,
      onChange: onStateChange,
      options: [
        { label: 'All states', value: 'all' },
        { label: 'Active', value: 'active' },
        { label: 'Completed', value: 'completed' },
      ],
    },
    {
      id: 'course',
      label: 'Filter by course',
      value: courseFilter,
      onChange: onCourseChange,
      options: [
        { label: 'All courses', value: 'all' },
        ...courses.map((course) => ({ label: course.title, value: course.id })),
      ],
    },
    {
      id: 'instructor',
      label: 'Filter by instructor',
      value: instructorFilter,
      onChange: onInstructorChange,
      options: [
        { label: 'All instructors', value: 'all' },
        ...instructors.map((inst) => ({ label: inst.name, value: inst.id })),
      ],
    },
  ];
}
