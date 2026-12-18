-- Reproducible synthetic seed data for local development and evaluation.
-- Contains no real personal data.
-- Demo account 1: demo.student@example.edu / DemoStudent!2026
-- Demo account 2: peer.student@example.edu / DemoStudent!2026 (for cross-user isolation checks)

BEGIN TRANSACTION;

INSERT OR IGNORE INTO "Users" ("Id", "Name", "Email", "NormalizedEmail", "PasswordHash", "CreatedAtUtc")
VALUES
    ('11111111-1111-4111-8111-111111111111', 'Demo Student', 'demo.student@example.edu', 'DEMO.STUDENT@EXAMPLE.EDU', 'v1.600000.EpNIGGwnwBZWxgA3z3f5YA==.EL4XwD7wVnN2Y/wHyrfg9WZU3+QnA1goyKLhU0Glnrw=', '2026-10-01T09:00:00Z'),
    ('22222222-2222-4222-8222-222222222222', 'Peer Student', 'peer.student@example.edu', 'PEER.STUDENT@EXAMPLE.EDU', 'v1.600000.EpNIGGwnwBZWxgA3z3f5YA==.EL4XwD7wVnN2Y/wHyrfg9WZU3+QnA1goyKLhU0Glnrw=', '2026-10-01T09:05:00Z');

INSERT OR IGNORE INTO "Courses" ("Id", "UserId", "Name", "Code", "Instructor", "Semester", "Color", "CreatedAtUtc")
VALUES
    ('aaaa1111-1111-4111-8111-111111111111', '11111111-1111-4111-8111-111111111111', 'Software Engineering', 'CSE362c', 'Dr. A. Hassan', 'Fall 2026', '#2563EB', '2026-10-02T10:00:00Z'),
    ('aaaa2222-2222-4222-8222-222222222222', '11111111-1111-4111-8111-111111111111', 'Database Systems', 'CSE341', 'Dr. M. Salem', 'Fall 2026', '#059669', '2026-10-02T10:05:00Z'),
    ('bbbb1111-1111-4111-8111-111111111111', '22222222-2222-4222-8222-222222222222', 'Operating Systems', 'CSE331', 'Dr. R. Nabil', 'Fall 2026', '#7C3AED', '2026-10-02T10:10:00Z');

INSERT OR IGNORE INTO "Tasks" ("Id", "UserId", "Title", "Description", "DueDate", "Priority", "Status", "Category", "CourseId", "CreatedAtUtc", "UpdatedAtUtc")
VALUES
    ('cccc1111-1111-4111-8111-111111111111', '11111111-1111-4111-8111-111111111111', 'Finalize Milestone M4 evidence', 'Collect UI, HTTP, validation, quality, and security artifacts.', '2026-12-22', 'High', 'InProgress', 'Project', 'aaaa1111-1111-4111-8111-111111111111', '2026-12-10T11:00:00Z', '2026-12-15T14:00:00Z'),
    ('cccc2222-2222-4222-8222-222222222222', '11111111-1111-4111-8111-111111111111', 'Normalization Lab Sheet 4', 'Complete BCNF decomposition exercises 1 to 5.', '2026-12-24', 'Medium', 'ToDo', 'Assignment', 'aaaa2222-2222-4222-8222-222222222222', '2026-12-11T09:30:00Z', '2026-12-11T09:30:00Z'),
    ('cccc3333-3333-4333-8333-333333333333', '11111111-1111-4111-8111-111111111111', 'Review lecture slides week 8', 'Summarize key architectural trade-offs.', '2026-12-15', 'Low', 'Completed', 'Personal', 'aaaa1111-1111-4111-8111-111111111111', '2026-12-08T08:00:00Z', '2026-12-14T16:00:00Z'),
    ('dddd1111-1111-4111-8111-111111111111', '22222222-2222-4222-8222-222222222222', 'Peer private task (ownership test)', 'Must never appear in Demo Student queries.', '2026-12-25', 'High', 'ToDo', 'Assignment', 'bbbb1111-1111-4111-8111-111111111111', '2026-12-12T12:00:00Z', '2026-12-12T12:00:00Z');

INSERT OR IGNORE INTO "Exams" ("Id", "UserId", "CourseId", "Title", "Description", "ScheduledAtUtc", "DurationMinutes", "Location", "CreatedAtUtc")
VALUES
    ('eeee1111-1111-4111-8111-111111111111', '11111111-1111-4111-8111-111111111111', 'aaaa2222-2222-4222-8222-222222222222', 'Database Systems Final Exam', 'Covers indexing, transactions, and recovery.', '2026-12-28T09:00:00Z', 120, 'Hall B-204', '2026-12-01T10:00:00Z');

INSERT OR IGNORE INTO "StudyGoals" ("Id", "UserId", "CourseId", "Title", "TargetMinutesPerWeek", "CreatedAtUtc")
VALUES
    ('ffff1111-1111-4111-8111-111111111111', '11111111-1111-4111-8111-111111111111', 'aaaa1111-1111-4111-8111-111111111111', 'Weekly SE & Project Review', 180, '2026-12-01T10:00:00Z');

INSERT OR IGNORE INTO "StudySessions" ("Id", "UserId", "CourseId", "TaskId", "StartedAtUtc", "EndedAtUtc", "DurationMinutes", "Notes", "CreatedAtUtc")
VALUES
    ('99991111-1111-4111-8111-111111111111', '11111111-1111-4111-8111-111111111111', 'aaaa1111-1111-4111-8111-111111111111', 'cccc1111-1111-4111-8111-111111111111', '2026-12-17T14:00:00Z', '2026-12-17T14:45:00Z', 45, 'Reviewed API integration tests and validation rules.', '2026-12-17T14:45:05Z');

INSERT OR IGNORE INTO "NotificationPreferences" ("UserId", "TaskRemindersEnabled", "ExamRemindersEnabled", "UpdatedAtUtc")
VALUES
    ('11111111-1111-4111-8111-111111111111', 1, 1, '2026-12-01T10:00:00Z'),
    ('22222222-2222-4222-8222-222222222222', 1, 1, '2026-12-01T10:05:00Z');

COMMIT;
