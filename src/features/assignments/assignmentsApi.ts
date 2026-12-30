import { apiClient } from '@/api/client';
import { toSafeUser } from '@/features/auth/authApi';
import {
  istDateTimeLocalToISO,
  type AssignmentFormValues,
  type GradeSubmissionValues,
} from '@/features/assignments/assignmentSchemas';
import { generateNextId } from '@/lib/id';
import type { Assignment, Course, SafeUser, Submission, User } from '@/types';

export interface InstructorCourseOption {
  id: string;
  title: string;
  status: Course['status'];
}

export interface AssignmentRow extends Assignment {
  courseTitle: string;
  submissionCount: number;
  pendingCount: number;
}

export interface SubmissionRow extends Submission {
  studentName: string;
  studentEmail: string;
  assignmentTitle: string;
  assignmentDeadline: string;
  maxMarks: number;
  courseId: string;
  courseTitle: string;
}

export interface InstructorAssignmentsData {
  courses: InstructorCourseOption[];
  assignments: AssignmentRow[];
  submissions: SubmissionRow[];
}

export interface GradeSubmissionInput {
  submissionId: string;
  studentId: string;
  studentName: string;
  assignmentTitle: string;
  maxMarks: number;
  instructorId: string;
  values: GradeSubmissionValues;
}

/** Fetch assignments and student submissions scoped to courses owned by `instructorId`. */
export async function getInstructorAssignmentsData(
  instructorId: string,
): Promise<InstructorAssignmentsData> {
  const [coursesRes, usersRes, assignmentsRes, submissionsRes] = await Promise.all([
    apiClient.get<Course[]>('/courses'),
    apiClient.get<User[]>('/users'),
    apiClient.get<Assignment[]>('/assignments'),
    apiClient.get<Submission[]>('/submissions'),
  ]);

  const instructorCourses = coursesRes.data
    .filter((course) => course.instructorId === instructorId)
    .sort((a, b) => a.title.localeCompare(b.title));

  const courseById = new Map<string, Course>(
    instructorCourses.map((course) => [course.id, course]),
  );

  const userById = new Map<string, SafeUser>(
    usersRes.data.map((user) => [user.id, toSafeUser(user)]),
  );

  const scopedAssignments = assignmentsRes.data.filter((assignment) =>
    courseById.has(assignment.courseId),
  );
  const assignmentById = new Map<string, Assignment>(
    scopedAssignments.map((assignment) => [assignment.id, assignment]),
  );

  const totalByAssignment = new Map<string, number>();
  const pendingByAssignment = new Map<string, number>();
  const submissionRows: SubmissionRow[] = [];

  for (const sub of submissionsRes.data) {
    const assignment = assignmentById.get(sub.assignmentId);
    if (!assignment) continue;

    const course = courseById.get(assignment.courseId);
    if (!course) continue;

    totalByAssignment.set(
      assignment.id,
      (totalByAssignment.get(assignment.id) ?? 0) + 1,
    );
    if (sub.marks === null) {
      pendingByAssignment.set(
        assignment.id,
        (pendingByAssignment.get(assignment.id) ?? 0) + 1,
      );
    }

    const student = userById.get(sub.userId);
    submissionRows.push({
      ...sub,
      studentName: student?.name ?? 'Unknown student',
      studentEmail: student?.email ?? '',
      assignmentTitle: assignment.title,
      assignmentDeadline: assignment.deadline,
      maxMarks: assignment.maxMarks,
      courseId: course.id,
      courseTitle: course.title,
    });
  }

  submissionRows.sort(
    (a, b) => new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime(),
  );

  const assignmentRows: AssignmentRow[] = scopedAssignments
    .map((assignment) => ({
      ...assignment,
      courseTitle: courseById.get(assignment.courseId)?.title ?? 'Unknown course',
      submissionCount: totalByAssignment.get(assignment.id) ?? 0,
      pendingCount: pendingByAssignment.get(assignment.id) ?? 0,
    }))
    .sort((a, b) => new Date(a.deadline).getTime() - new Date(b.deadline).getTime());

  return {
    courses: instructorCourses.map((c) => ({
      id: c.id,
      title: c.title,
      status: c.status,
    })),
    assignments: assignmentRows,
    submissions: submissionRows,
  };
}

/** Create a new assignment in `db.json`. */
export async function createAssignment(values: AssignmentFormValues): Promise<Assignment> {
  const id = await generateNextId('assignments');
  const response = await apiClient.post<Assignment>('/assignments', {
    id,
    courseId: values.courseId,
    title: values.title.trim(),
    description: values.description.trim(),
    deadline: istDateTimeLocalToISO(values.deadline),
    maxMarks: values.maxMarks,
    createdAt: new Date().toISOString(),
  });
  return response.data;
}

/** Update an existing assignment in `db.json`. */
export async function updateAssignment(
  assignmentId: string,
  values: AssignmentFormValues,
): Promise<Assignment> {
  const response = await apiClient.patch<Assignment>(`/assignments/${assignmentId}`, {
    courseId: values.courseId,
    title: values.title.trim(),
    description: values.description.trim(),
    deadline: istDateTimeLocalToISO(values.deadline),
    maxMarks: values.maxMarks,
  });
  return response.data;
}

/** Delete an assignment and all of its child submissions so no orphaned records remain. */
export async function deleteAssignmentWithSubmissions(
  assignmentId: string,
  submissionIds: string[],
): Promise<void> {
  await Promise.all(submissionIds.map((id) => apiClient.delete(`/submissions/${id}`)));
  await apiClient.delete(`/assignments/${assignmentId}`);
}

/** Persist marks + feedback on a submission and notify the student in `db.json`. */
export async function gradeSubmission({
  submissionId,
  studentId,
  studentName,
  assignmentTitle,
  maxMarks,
  instructorId,
  values,
}: GradeSubmissionInput): Promise<Submission> {
  if (values.marks < 0 || values.marks > maxMarks) {
    throw new Error(`Marks must be between 0 and ${maxMarks}.`);
  }

  const trimmedFeedback = values.feedback.trim();
  const [updatedRes, notificationId, activityId] = await Promise.all([
    apiClient.patch<Submission>(`/submissions/${submissionId}`, {
      marks: values.marks,
      feedback: trimmedFeedback,
    }),
    generateNextId('notifications'),
    generateNextId('activities'),
  ]);

  const now = new Date().toISOString();
  await Promise.all([
    apiClient.post('/notifications', {
      id: notificationId,
      userId: studentId,
      type: 'submission',
      title: 'Assignment graded',
      message: `Your submission for "${assignmentTitle}" was graded: ${values.marks}/${maxMarks}.`,
      readAt: null,
      createdAt: now,
    }),
    apiClient.post('/activities', {
      id: activityId,
      userId: instructorId,
      action: 'graded_submission',
      targetTitle: `${studentName} · ${assignmentTitle}`,
      createdAt: now,
    }),
  ]);

  return updatedRes.data;
}
