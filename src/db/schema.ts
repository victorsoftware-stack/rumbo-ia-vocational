import {
  pgTable,
  uuid,
  varchar,
  text,
  integer,
  numeric,
  boolean,
  timestamp,
  jsonb,
  uniqueIndex,
  index,
  pgEnum,
} from "drizzle-orm/pg-core";

export const userRoleEnum = pgEnum("user_role", ["student", "counselor", "admin"]);
export const educationLevelEnum = pgEnum("education_level", [
  "university",
  "technological",
  "technical",
]);
export const assessmentStatusEnum = pgEnum("assessment_status", [
  "in_progress",
  "completed",
]);
export const demandLevelEnum = pgEnum("demand_level", ["high", "medium", "growing"]);

export const users = pgTable(
  "users",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    email: varchar("email", { length: 255 }).notNull(),
    name: varchar("name", { length: 120 }).notNull(),
    passwordHash: text("password_hash").notNull(),
    role: userRoleEnum("role").notNull().default("student"),
    preferredLocale: varchar("preferred_locale", { length: 5 }).notNull().default("es"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [uniqueIndex("users_email_idx").on(t.email)]
);

export const vocationalDimensions = pgTable("vocational_dimensions", {
  code: varchar("code", { length: 1 }).primaryKey(), // R, I, A, S, E, C
  nameEs: varchar("name_es", { length: 80 }).notNull(),
  nameEn: varchar("name_en", { length: 80 }).notNull(),
  descriptionEs: text("description_es").notNull(),
  descriptionEn: text("description_en").notNull(),
  colorHex: varchar("color_hex", { length: 7 }).notNull(),
  sortOrder: integer("sort_order").notNull().default(0),
});

export const assessmentVersions = pgTable("assessment_versions", {
  id: uuid("id").defaultRandom().primaryKey(),
  versionCode: varchar("version_code", { length: 32 }).notNull().unique(),
  titleEs: varchar("title_es", { length: 160 }).notNull(),
  titleEn: varchar("title_en", { length: 160 }).notNull(),
  isActive: boolean("is_active").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const questions = pgTable(
  "questions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    versionId: uuid("version_id")
      .notNull()
      .references(() => assessmentVersions.id, { onDelete: "cascade" }),
    sectionNumber: integer("section_number").notNull(),
    sortOrder: integer("sort_order").notNull(),
    dimensionCode: varchar("dimension_code", { length: 1 })
      .notNull()
      .references(() => vocationalDimensions.code),
    textEs: text("text_es").notNull(),
    textEn: text("text_en").notNull(),
    weight: numeric("weight", { precision: 6, scale: 4 }).notNull().default("1.0000"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index("questions_version_section_idx").on(t.versionId, t.sectionNumber)]
);

export const careers = pgTable(
  "careers",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    slug: varchar("slug", { length: 120 }).notNull().unique(),
    nameEs: varchar("name_es", { length: 160 }).notNull(),
    nameEn: varchar("name_en", { length: 160 }).notNull(),
    areaEs: varchar("area_es", { length: 100 }).notNull(),
    areaEn: varchar("area_en", { length: 100 }).notNull(),
    level: educationLevelEnum("level").notNull(),
    descriptionEs: text("description_es").notNull(),
    descriptionEn: text("description_en").notNull(),
    durationSemesters: integer("duration_semesters").notNull(),
    demandLevel: demandLevelEnum("demand_level").notNull().default("high"),
    subjectsEs: jsonb("subjects_es").$type<string[]>().notNull(),
    subjectsEn: jsonb("subjects_en").$type<string[]>().notNull(),
    skillsEs: jsonb("skills_es").$type<string[]>().notNull(),
    skillsEn: jsonb("skills_en").$type<string[]>().notNull(),
    workEnvironmentsEs: jsonb("work_environments_es").$type<string[]>().notNull(),
    workEnvironmentsEn: jsonb("work_environments_en").$type<string[]>().notNull(),
    relatedSlugs: jsonb("related_slugs").$type<string[]>().notNull().default([]),
    isActive: boolean("is_active").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [
    index("careers_level_idx").on(t.level),
    index("careers_area_es_idx").on(t.areaEs),
  ]
);

export const careerDimensionWeights = pgTable(
  "career_dimension_weights",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    careerId: uuid("career_id")
      .notNull()
      .references(() => careers.id, { onDelete: "cascade" }),
    dimensionCode: varchar("dimension_code", { length: 1 })
      .notNull()
      .references(() => vocationalDimensions.code),
    weight: numeric("weight", { precision: 6, scale: 4 }).notNull(),
  },
  (t) => [uniqueIndex("career_dim_unique_idx").on(t.careerId, t.dimensionCode)]
);

export const userAssessments = pgTable(
  "user_assessments",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id").references(() => users.id, { onDelete: "set null" }),
    guestToken: varchar("guest_token", { length: 128 }),
    versionId: uuid("version_id")
      .notNull()
      .references(() => assessmentVersions.id),
    status: assessmentStatusEnum("status").notNull().default("in_progress"),
    currentStep: integer("current_step").notNull().default(1),
    startedAt: timestamp("started_at", { withTimezone: true }).defaultNow().notNull(),
    completedAt: timestamp("completed_at", { withTimezone: true }),
  },
  (t) => [
    index("user_assessments_user_idx").on(t.userId, t.status),
    index("user_assessments_guest_idx").on(t.guestToken),
  ]
);

export const assessmentAnswers = pgTable(
  "assessment_answers",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    assessmentId: uuid("assessment_id")
      .notNull()
      .references(() => userAssessments.id, { onDelete: "cascade" }),
    questionId: uuid("question_id")
      .notNull()
      .references(() => questions.id, { onDelete: "cascade" }),
    value: integer("value").notNull(), // 1..5 Likert scale
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [
    uniqueIndex("assessment_question_unique_idx").on(t.assessmentId, t.questionId),
  ]
);

export const assessmentResults = pgTable("assessment_results", {
  id: uuid("id").defaultRandom().primaryKey(),
  assessmentId: uuid("assessment_id")
    .notNull()
    .unique()
    .references(() => userAssessments.id, { onDelete: "cascade" }),
  dimensionScores: jsonb("dimension_scores").$type<Record<string, number>>().notNull(),
  topCareers: jsonb("top_careers")
    .$type<
      Array<{
        slug: string;
        affinity: number;
        matchingDimensions: string[];
        explanationEs: string;
        explanationEn: string;
      }>
    >()
    .notNull(),
  hollandCode: varchar("holland_code", { length: 3 }).notNull(),
  aiNarrativeEs: text("ai_narrative_es"),
  aiNarrativeEn: text("ai_narrative_en"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const savedCareers = pgTable(
  "saved_careers",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    careerId: uuid("career_id")
      .notNull()
      .references(() => careers.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [uniqueIndex("saved_user_career_idx").on(t.userId, t.careerId)]
);

export const cohorts = pgTable("cohorts", {
  id: uuid("id").defaultRandom().primaryKey(),
  name: varchar("name", { length: 120 }).notNull(),
  inviteCode: varchar("invite_code", { length: 16 }).notNull().unique(),
  counselorId: uuid("counselor_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const cohortMembers = pgTable(
  "cohort_members",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    cohortId: uuid("cohort_id")
      .notNull()
      .references(() => cohorts.id, { onDelete: "cascade" }),
    studentId: uuid("student_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    consentShared: boolean("consent_shared").notNull().default(false),
    joinedAt: timestamp("joined_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [uniqueIndex("cohort_student_idx").on(t.cohortId, t.studentId)]
);

export const auditLogs = pgTable(
  "audit_logs",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    actorId: uuid("actor_id").references(() => users.id, { onDelete: "set null" }),
    action: varchar("action", { length: 80 }).notNull(),
    entity: varchar("entity", { length: 80 }).notNull(),
    entityId: varchar("entity_id", { length: 120 }),
    metadata: jsonb("metadata").$type<Record<string, unknown>>(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index("audit_logs_created_idx").on(t.createdAt)]
);
