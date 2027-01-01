// Stage 2 catalog table types; stage 3–4 RPC signatures checked against executed local SQL.
// Provisional until Supabase CLI gen types runs against the full local stack.
// No credentials or row data. Schema types are not permission declarations: use explicit allowed projections.

export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  public: {
    Tables: {
      academic_rules: {
        Row: {
          recovery_mode: string;
          justified_counts_present: boolean;
          id: string;
          academic_year_id: string;
          version: number;
          activity_weight: number | null;
          exam_weight: number | null;
          grade_minimum: number | null;
          attendance_minimum: number | null;
          rounding_policy: string | null;
          status: string;
          created_at: string;
          updated_at: string;
          created_by: string | null;
          updated_by: string | null;
        };
        Insert: {
          recovery_mode?: string;
          justified_counts_present?: boolean;
          id?: string;
          academic_year_id: string;
          version: number;
          activity_weight?: number | null;
          exam_weight?: number | null;
          grade_minimum?: number | null;
          attendance_minimum?: number | null;
          rounding_policy?: string | null;
          status?: string;
          created_at?: string;
          updated_at?: string;
          created_by?: string | null;
          updated_by?: string | null;
        };
        Update: {
          recovery_mode?: string;
          justified_counts_present?: boolean;
          id?: string;
          academic_year_id?: string;
          version?: number;
          activity_weight?: number | null;
          exam_weight?: number | null;
          grade_minimum?: number | null;
          attendance_minimum?: number | null;
          rounding_policy?: string | null;
          status?: string;
          created_at?: string;
          updated_at?: string;
          created_by?: string | null;
          updated_by?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "academic_rules_academic_year_id_fkey";
            columns: ["academic_year_id"];
            isOneToOne: false;
            referencedRelation: "academic_years";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "academic_rules_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "academic_rules_updated_by_fkey";
            columns: ["updated_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      academic_years: {
        Row: {
          id: string;
          year: number;
          starts_on: string;
          ends_on: string;
          status: string;
          timezone: string;
          created_at: string;
          updated_at: string;
          created_by: string | null;
          updated_by: string | null;
        };
        Insert: {
          id?: string;
          year: number;
          starts_on: string;
          ends_on: string;
          status?: string;
          timezone?: string;
          created_at?: string;
          updated_at?: string;
          created_by?: string | null;
          updated_by?: string | null;
        };
        Update: {
          id?: string;
          year?: number;
          starts_on?: string;
          ends_on?: string;
          status?: string;
          timezone?: string;
          created_at?: string;
          updated_at?: string;
          created_by?: string | null;
          updated_by?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "academic_years_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "academic_years_updated_by_fkey";
            columns: ["updated_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      announcements: {
        Row: {
          id: string;
          academic_year_id: string;
          class_id: string | null;
          title: string;
          body: string;
          category: string;
          publication_state: string;
          published_at: string | null;
          created_at: string;
          updated_at: string;
          created_by: string | null;
          updated_by: string | null;
        };
        Insert: {
          id?: string;
          academic_year_id: string;
          class_id?: string | null;
          title: string;
          body: string;
          category: string;
          publication_state?: string;
          published_at?: string | null;
          created_at?: string;
          updated_at?: string;
          created_by?: string | null;
          updated_by?: string | null;
        };
        Update: {
          id?: string;
          academic_year_id?: string;
          class_id?: string | null;
          title?: string;
          body?: string;
          category?: string;
          publication_state?: string;
          published_at?: string | null;
          created_at?: string;
          updated_at?: string;
          created_by?: string | null;
          updated_by?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "announcements_academic_year_id_fkey";
            columns: ["academic_year_id"];
            isOneToOne: false;
            referencedRelation: "academic_years";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "announcements_class_id_academic_year_id_fkey";
            columns: ["class_id", "academic_year_id"];
            isOneToOne: false;
            referencedRelation: "classes";
            referencedColumns: ["id", "academic_year_id"];
          },
          {
            foreignKeyName: "announcements_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "announcements_updated_by_fkey";
            columns: ["updated_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      annual_subject_results: {
        Row: {
          attendance_percentage: number | null;
          id: string;
          student_id: string;
          academic_year_id: string;
          subject_id: string;
          approved_rule_id: string;
          final_score: number | null;
          outcome: string | null;
          publication_state: string;
          version: number;
          approved_by: string | null;
          approved_at: string | null;
          created_at: string;
          updated_at: string;
          created_by: string | null;
          updated_by: string | null;
        };
        Insert: {
          attendance_percentage?: number | null;
          id?: string;
          student_id: string;
          academic_year_id: string;
          subject_id: string;
          approved_rule_id: string;
          final_score?: number | null;
          outcome?: string | null;
          publication_state?: string;
          version?: number;
          approved_by?: string | null;
          approved_at?: string | null;
          created_at?: string;
          updated_at?: string;
          created_by?: string | null;
          updated_by?: string | null;
        };
        Update: {
          attendance_percentage?: number | null;
          id?: string;
          student_id?: string;
          academic_year_id?: string;
          subject_id?: string;
          approved_rule_id?: string;
          final_score?: number | null;
          outcome?: string | null;
          publication_state?: string;
          version?: number;
          approved_by?: string | null;
          approved_at?: string | null;
          created_at?: string;
          updated_at?: string;
          created_by?: string | null;
          updated_by?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "annual_subject_results_academic_year_id_fkey";
            columns: ["academic_year_id"];
            isOneToOne: false;
            referencedRelation: "academic_years";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "annual_subject_results_approved_by_fkey";
            columns: ["approved_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "annual_subject_results_approved_rule_id_academic_year_id_fkey";
            columns: ["approved_rule_id", "academic_year_id"];
            isOneToOne: false;
            referencedRelation: "academic_rules";
            referencedColumns: ["id", "academic_year_id"];
          },
          {
            foreignKeyName: "annual_subject_results_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "annual_subject_results_student_id_fkey";
            columns: ["student_id"];
            isOneToOne: false;
            referencedRelation: "students";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "annual_subject_results_subject_id_fkey";
            columns: ["subject_id"];
            isOneToOne: false;
            referencedRelation: "subjects";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "annual_subject_results_updated_by_fkey";
            columns: ["updated_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      assignment_statuses: {
        Row: {
          assignment_id: string;
          enrollment_id: string;
          class_id: string;
          academic_year_id: string;
          status: string;
          checked_at: string | null;
          checked_by: string | null;
          created_at: string;
          updated_at: string;
          created_by: string | null;
          updated_by: string | null;
        };
        Insert: {
          assignment_id: string;
          enrollment_id: string;
          class_id: string;
          academic_year_id: string;
          status?: string;
          checked_at?: string | null;
          checked_by?: string | null;
          created_at?: string;
          updated_at?: string;
          created_by?: string | null;
          updated_by?: string | null;
        };
        Update: {
          assignment_id?: string;
          enrollment_id?: string;
          class_id?: string;
          academic_year_id?: string;
          status?: string;
          checked_at?: string | null;
          checked_by?: string | null;
          created_at?: string;
          updated_at?: string;
          created_by?: string | null;
          updated_by?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "assignment_statuses_assignment_id_class_id_academic_year_i_fkey";
            columns: ["assignment_id", "class_id", "academic_year_id"];
            isOneToOne: false;
            referencedRelation: "assignments";
            referencedColumns: ["id", "class_id", "academic_year_id"];
          },
          {
            foreignKeyName: "assignment_statuses_checked_by_fkey";
            columns: ["checked_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "assignment_statuses_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "assignment_statuses_enrollment_id_class_id_academic_year_i_fkey";
            columns: ["enrollment_id", "class_id", "academic_year_id"];
            isOneToOne: false;
            referencedRelation: "enrollments";
            referencedColumns: ["id", "class_id", "academic_year_id"];
          },
          {
            foreignKeyName: "assignment_statuses_updated_by_fkey";
            columns: ["updated_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      assignments: {
        Row: {
          id: string;
          class_id: string;
          academic_year_id: string;
          term_id: string;
          class_subject_id: string | null;
          lesson_plan_id: string | null;
          title: string;
          instructions: string;
          due_on: string;
          publication_state: string;
          published_at: string | null;
          created_at: string;
          updated_at: string;
          created_by: string | null;
          updated_by: string | null;
        };
        Insert: {
          id?: string;
          class_id: string;
          academic_year_id: string;
          term_id: string;
          class_subject_id?: string | null;
          lesson_plan_id?: string | null;
          title: string;
          instructions: string;
          due_on: string;
          publication_state?: string;
          published_at?: string | null;
          created_at?: string;
          updated_at?: string;
          created_by?: string | null;
          updated_by?: string | null;
        };
        Update: {
          id?: string;
          class_id?: string;
          academic_year_id?: string;
          term_id?: string;
          class_subject_id?: string | null;
          lesson_plan_id?: string | null;
          title?: string;
          instructions?: string;
          due_on?: string;
          publication_state?: string;
          published_at?: string | null;
          created_at?: string;
          updated_at?: string;
          created_by?: string | null;
          updated_by?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "assignments_class_id_academic_year_id_fkey";
            columns: ["class_id", "academic_year_id"];
            isOneToOne: false;
            referencedRelation: "classes";
            referencedColumns: ["id", "academic_year_id"];
          },
          {
            foreignKeyName: "assignments_class_subject_id_class_id_academic_year_id_fkey";
            columns: ["class_subject_id", "class_id", "academic_year_id"];
            isOneToOne: false;
            referencedRelation: "class_subjects";
            referencedColumns: ["id", "class_id", "academic_year_id"];
          },
          {
            foreignKeyName: "assignments_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "assignments_lesson_plan_id_class_id_academic_year_id_term__fkey";
            columns: ["lesson_plan_id", "class_id", "academic_year_id", "term_id"];
            isOneToOne: false;
            referencedRelation: "lesson_plans";
            referencedColumns: ["id", "class_id", "academic_year_id", "term_id"];
          },
          {
            foreignKeyName: "assignments_term_id_academic_year_id_fkey";
            columns: ["term_id", "academic_year_id"];
            isOneToOne: false;
            referencedRelation: "terms";
            referencedColumns: ["id", "academic_year_id"];
          },
          {
            foreignKeyName: "assignments_updated_by_fkey";
            columns: ["updated_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      attendance_records: {
        Row: {
          session_id: string;
          enrollment_id: string;
          class_id: string;
          academic_year_id: string;
          status: string;
          version: number;
          created_at: string;
          updated_at: string;
          created_by: string | null;
          updated_by: string | null;
        };
        Insert: {
          session_id: string;
          enrollment_id: string;
          class_id: string;
          academic_year_id: string;
          status: string;
          version?: number;
          created_at?: string;
          updated_at?: string;
          created_by?: string | null;
          updated_by?: string | null;
        };
        Update: {
          session_id?: string;
          enrollment_id?: string;
          class_id?: string;
          academic_year_id?: string;
          status?: string;
          version?: number;
          created_at?: string;
          updated_at?: string;
          created_by?: string | null;
          updated_by?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "attendance_records_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "attendance_records_enrollment_id_class_id_academic_year_id_fkey";
            columns: ["enrollment_id", "class_id", "academic_year_id"];
            isOneToOne: false;
            referencedRelation: "enrollments";
            referencedColumns: ["id", "class_id", "academic_year_id"];
          },
          {
            foreignKeyName: "attendance_records_session_id_class_id_academic_year_id_fkey";
            columns: ["session_id", "class_id", "academic_year_id"];
            isOneToOne: false;
            referencedRelation: "attendance_sessions";
            referencedColumns: ["id", "class_id", "academic_year_id"];
          },
          {
            foreignKeyName: "attendance_records_updated_by_fkey";
            columns: ["updated_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      attendance_sessions: {
        Row: {
          rule_id: string | null;
          id: string;
          class_id: string;
          academic_year_id: string;
          term_id: string;
          session_date: string;
          status: string;
          version: number;
          created_at: string;
          updated_at: string;
          created_by: string | null;
          updated_by: string | null;
        };
        Insert: {
          rule_id?: string | null;
          id?: string;
          class_id: string;
          academic_year_id: string;
          term_id: string;
          session_date: string;
          status?: string;
          version?: number;
          created_at?: string;
          updated_at?: string;
          created_by?: string | null;
          updated_by?: string | null;
        };
        Update: {
          rule_id?: string | null;
          id?: string;
          class_id?: string;
          academic_year_id?: string;
          term_id?: string;
          session_date?: string;
          status?: string;
          version?: number;
          created_at?: string;
          updated_at?: string;
          created_by?: string | null;
          updated_by?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "attendance_sessions_class_id_academic_year_id_fkey";
            columns: ["class_id", "academic_year_id"];
            isOneToOne: false;
            referencedRelation: "classes";
            referencedColumns: ["id", "academic_year_id"];
          },
          {
            foreignKeyName: "attendance_sessions_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "attendance_sessions_term_id_academic_year_id_fkey";
            columns: ["term_id", "academic_year_id"];
            isOneToOne: false;
            referencedRelation: "terms";
            referencedColumns: ["id", "academic_year_id"];
          },
          {
            foreignKeyName: "attendance_sessions_updated_by_fkey";
            columns: ["updated_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      calendar_events: {
        Row: {
          id: string;
          academic_year_id: string;
          term_id: string | null;
          class_id: string | null;
          starts_on: string;
          ends_on: string;
          type: string;
          title: string;
          description: string | null;
          publication_state: string;
          created_at: string;
          updated_at: string;
          created_by: string | null;
          updated_by: string | null;
        };
        Insert: {
          id?: string;
          academic_year_id: string;
          term_id?: string | null;
          class_id?: string | null;
          starts_on: string;
          ends_on: string;
          type: string;
          title: string;
          description?: string | null;
          publication_state?: string;
          created_at?: string;
          updated_at?: string;
          created_by?: string | null;
          updated_by?: string | null;
        };
        Update: {
          id?: string;
          academic_year_id?: string;
          term_id?: string | null;
          class_id?: string | null;
          starts_on?: string;
          ends_on?: string;
          type?: string;
          title?: string;
          description?: string | null;
          publication_state?: string;
          created_at?: string;
          updated_at?: string;
          created_by?: string | null;
          updated_by?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "calendar_events_academic_year_id_fkey";
            columns: ["academic_year_id"];
            isOneToOne: false;
            referencedRelation: "academic_years";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "calendar_events_class_id_academic_year_id_fkey";
            columns: ["class_id", "academic_year_id"];
            isOneToOne: false;
            referencedRelation: "classes";
            referencedColumns: ["id", "academic_year_id"];
          },
          {
            foreignKeyName: "calendar_events_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "calendar_events_term_id_academic_year_id_fkey";
            columns: ["term_id", "academic_year_id"];
            isOneToOne: false;
            referencedRelation: "terms";
            referencedColumns: ["id", "academic_year_id"];
          },
          {
            foreignKeyName: "calendar_events_updated_by_fkey";
            columns: ["updated_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      class_subjects: {
        Row: {
          id: string;
          class_id: string;
          academic_year_id: string;
          subject_id: string;
          created_at: string;
          updated_at: string;
          created_by: string | null;
          updated_by: string | null;
        };
        Insert: {
          id?: string;
          class_id: string;
          academic_year_id: string;
          subject_id: string;
          created_at?: string;
          updated_at?: string;
          created_by?: string | null;
          updated_by?: string | null;
        };
        Update: {
          id?: string;
          class_id?: string;
          academic_year_id?: string;
          subject_id?: string;
          created_at?: string;
          updated_at?: string;
          created_by?: string | null;
          updated_by?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "class_subjects_class_id_academic_year_id_fkey";
            columns: ["class_id", "academic_year_id"];
            isOneToOne: false;
            referencedRelation: "classes";
            referencedColumns: ["id", "academic_year_id"];
          },
          {
            foreignKeyName: "class_subjects_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "class_subjects_subject_id_fkey";
            columns: ["subject_id"];
            isOneToOne: false;
            referencedRelation: "subjects";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "class_subjects_updated_by_fkey";
            columns: ["updated_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      classes: {
        Row: {
          id: string;
          academic_year_id: string;
          grade_level_id: string;
          shift_id: string;
          name: string;
          status: string;
          created_at: string;
          updated_at: string;
          created_by: string | null;
          updated_by: string | null;
        };
        Insert: {
          id?: string;
          academic_year_id: string;
          grade_level_id: string;
          shift_id: string;
          name: string;
          status?: string;
          created_at?: string;
          updated_at?: string;
          created_by?: string | null;
          updated_by?: string | null;
        };
        Update: {
          id?: string;
          academic_year_id?: string;
          grade_level_id?: string;
          shift_id?: string;
          name?: string;
          status?: string;
          created_at?: string;
          updated_at?: string;
          created_by?: string | null;
          updated_by?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "classes_academic_year_id_fkey";
            columns: ["academic_year_id"];
            isOneToOne: false;
            referencedRelation: "academic_years";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "classes_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "classes_grade_level_id_fkey";
            columns: ["grade_level_id"];
            isOneToOne: false;
            referencedRelation: "grade_levels";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "classes_shift_id_fkey";
            columns: ["shift_id"];
            isOneToOne: false;
            referencedRelation: "shifts";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "classes_updated_by_fkey";
            columns: ["updated_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      enrollments: {
        Row: {
          id: string;
          student_id: string;
          class_id: string;
          academic_year_id: string;
          starts_on: string;
          ends_on: string;
          status: string;
          call_number: number | null;
          created_at: string;
          updated_at: string;
          created_by: string | null;
          updated_by: string | null;
        };
        Insert: {
          id?: string;
          student_id: string;
          class_id: string;
          academic_year_id: string;
          starts_on: string;
          ends_on: string;
          status?: string;
          call_number?: number | null;
          created_at?: string;
          updated_at?: string;
          created_by?: string | null;
          updated_by?: string | null;
        };
        Update: {
          id?: string;
          student_id?: string;
          class_id?: string;
          academic_year_id?: string;
          starts_on?: string;
          ends_on?: string;
          status?: string;
          call_number?: number | null;
          created_at?: string;
          updated_at?: string;
          created_by?: string | null;
          updated_by?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "enrollments_class_id_academic_year_id_fkey";
            columns: ["class_id", "academic_year_id"];
            isOneToOne: false;
            referencedRelation: "classes";
            referencedColumns: ["id", "academic_year_id"];
          },
          {
            foreignKeyName: "enrollments_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "enrollments_student_id_fkey";
            columns: ["student_id"];
            isOneToOne: false;
            referencedRelation: "students";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "enrollments_updated_by_fkey";
            columns: ["updated_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      grade_levels: {
        Row: {
          id: string;
          code: string;
          label: string;
          education_stage: string;
          evaluation_mode: string;
          sort_order: number;
          created_at: string;
          updated_at: string;
          created_by: string | null;
          updated_by: string | null;
        };
        Insert: {
          id?: string;
          code: string;
          label: string;
          education_stage: string;
          evaluation_mode: string;
          sort_order: number;
          created_at?: string;
          updated_at?: string;
          created_by?: string | null;
          updated_by?: string | null;
        };
        Update: {
          id?: string;
          code?: string;
          label?: string;
          education_stage?: string;
          evaluation_mode?: string;
          sort_order?: number;
          created_at?: string;
          updated_at?: string;
          created_by?: string | null;
          updated_by?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "grade_levels_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "grade_levels_updated_by_fkey";
            columns: ["updated_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      lesson_plans: {
        Row: {
          version: number;
          id: string;
          class_id: string;
          academic_year_id: string;
          term_id: string;
          class_subject_id: string | null;
          plan_date: string;
          title: string;
          description: string | null;
          kind: string;
          duration_minutes: number | null;
          objectives: string | null;
          materials: string | null;
          procedure: string | null;
          assessment: string | null;
          homework: string | null;
          notes: string | null;
          outcome: string | null;
          status: string;
          owner_teacher_id: string;
          created_at: string;
          updated_at: string;
          created_by: string | null;
          updated_by: string | null;
        };
        Insert: {
          version?: number;
          id?: string;
          class_id: string;
          academic_year_id: string;
          term_id: string;
          class_subject_id?: string | null;
          plan_date: string;
          title: string;
          description?: string | null;
          kind: string;
          duration_minutes?: number | null;
          objectives?: string | null;
          materials?: string | null;
          procedure?: string | null;
          assessment?: string | null;
          homework?: string | null;
          notes?: string | null;
          outcome?: string | null;
          status?: string;
          owner_teacher_id: string;
          created_at?: string;
          updated_at?: string;
          created_by?: string | null;
          updated_by?: string | null;
        };
        Update: {
          version?: number;
          id?: string;
          class_id?: string;
          academic_year_id?: string;
          term_id?: string;
          class_subject_id?: string | null;
          plan_date?: string;
          title?: string;
          description?: string | null;
          kind?: string;
          duration_minutes?: number | null;
          objectives?: string | null;
          materials?: string | null;
          procedure?: string | null;
          assessment?: string | null;
          homework?: string | null;
          notes?: string | null;
          outcome?: string | null;
          status?: string;
          owner_teacher_id?: string;
          created_at?: string;
          updated_at?: string;
          created_by?: string | null;
          updated_by?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "lesson_plans_class_id_academic_year_id_fkey";
            columns: ["class_id", "academic_year_id"];
            isOneToOne: false;
            referencedRelation: "classes";
            referencedColumns: ["id", "academic_year_id"];
          },
          {
            foreignKeyName: "lesson_plans_class_subject_id_class_id_academic_year_id_fkey";
            columns: ["class_subject_id", "class_id", "academic_year_id"];
            isOneToOne: false;
            referencedRelation: "class_subjects";
            referencedColumns: ["id", "class_id", "academic_year_id"];
          },
          {
            foreignKeyName: "lesson_plans_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "lesson_plans_owner_teacher_id_fkey";
            columns: ["owner_teacher_id"];
            isOneToOne: false;
            referencedRelation: "teachers";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "lesson_plans_term_id_academic_year_id_fkey";
            columns: ["term_id", "academic_year_id"];
            isOneToOne: false;
            referencedRelation: "terms";
            referencedColumns: ["id", "academic_year_id"];
          },
          {
            foreignKeyName: "lesson_plans_updated_by_fkey";
            columns: ["updated_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      profiles: {
        Row: {
          id: string;
          display_name: string;
          created_at: string;
          updated_at: string;
          created_by: string | null;
          updated_by: string | null;
        };
        Insert: {
          id: string;
          display_name: string;
          created_at?: string;
          updated_at?: string;
          created_by?: string | null;
          updated_by?: string | null;
        };
        Update: {
          id?: string;
          display_name?: string;
          created_at?: string;
          updated_at?: string;
          created_by?: string | null;
          updated_by?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "profiles_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "profiles_updated_by_fkey";
            columns: ["updated_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      shifts: {
        Row: {
          id: string;
          code: string;
          label: string;
          active: boolean;
          created_at: string;
          updated_at: string;
          created_by: string | null;
          updated_by: string | null;
        };
        Insert: {
          id?: string;
          code: string;
          label: string;
          active?: boolean;
          created_at?: string;
          updated_at?: string;
          created_by?: string | null;
          updated_by?: string | null;
        };
        Update: {
          id?: string;
          code?: string;
          label?: string;
          active?: boolean;
          created_at?: string;
          updated_at?: string;
          created_by?: string | null;
          updated_by?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "shifts_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "shifts_updated_by_fkey";
            columns: ["updated_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      students: {
        Row: {
          id: string;
          registration_number: string | null;
          full_name: string;
          birth_date: string;
          status: string;
          created_at: string;
          updated_at: string;
          created_by: string | null;
          updated_by: string | null;
        };
        Insert: {
          id?: string;
          registration_number?: string | null;
          full_name: string;
          birth_date: string;
          status?: string;
          created_at?: string;
          updated_at?: string;
          created_by?: string | null;
          updated_by?: string | null;
        };
        Update: {
          id?: string;
          registration_number?: string | null;
          full_name?: string;
          birth_date?: string;
          status?: string;
          created_at?: string;
          updated_at?: string;
          created_by?: string | null;
          updated_by?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "students_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "students_updated_by_fkey";
            columns: ["updated_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      subjects: {
        Row: {
          id: string;
          code: string;
          label: string;
          active: boolean;
          created_at: string;
          updated_at: string;
          created_by: string | null;
          updated_by: string | null;
        };
        Insert: {
          id?: string;
          code: string;
          label: string;
          active?: boolean;
          created_at?: string;
          updated_at?: string;
          created_by?: string | null;
          updated_by?: string | null;
        };
        Update: {
          id?: string;
          code?: string;
          label?: string;
          active?: boolean;
          created_at?: string;
          updated_at?: string;
          created_by?: string | null;
          updated_by?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "subjects_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "subjects_updated_by_fkey";
            columns: ["updated_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      teacher_class_assignments: {
        Row: {
          id: string;
          teacher_id: string;
          class_id: string;
          starts_on: string;
          ends_on: string;
          active: boolean;
          can_manage_students: boolean;
          can_record_attendance: boolean;
          can_edit_notes: boolean;
          all_subjects: boolean;
          created_at: string;
          updated_at: string;
          created_by: string | null;
          updated_by: string | null;
        };
        Insert: {
          id?: string;
          teacher_id: string;
          class_id: string;
          starts_on: string;
          ends_on: string;
          active?: boolean;
          can_manage_students?: boolean;
          can_record_attendance?: boolean;
          can_edit_notes?: boolean;
          all_subjects?: boolean;
          created_at?: string;
          updated_at?: string;
          created_by?: string | null;
          updated_by?: string | null;
        };
        Update: {
          id?: string;
          teacher_id?: string;
          class_id?: string;
          starts_on?: string;
          ends_on?: string;
          active?: boolean;
          can_manage_students?: boolean;
          can_record_attendance?: boolean;
          can_edit_notes?: boolean;
          all_subjects?: boolean;
          created_at?: string;
          updated_at?: string;
          created_by?: string | null;
          updated_by?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "teacher_class_assignments_class_id_fkey";
            columns: ["class_id"];
            isOneToOne: false;
            referencedRelation: "classes";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "teacher_class_assignments_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "teacher_class_assignments_teacher_id_fkey";
            columns: ["teacher_id"];
            isOneToOne: false;
            referencedRelation: "teachers";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "teacher_class_assignments_updated_by_fkey";
            columns: ["updated_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      teacher_subject_assignments: {
        Row: {
          teacher_class_assignment_id: string;
          class_subject_id: string;
          class_id: string;
          created_at: string;
          updated_at: string;
          created_by: string | null;
          updated_by: string | null;
        };
        Insert: {
          teacher_class_assignment_id: string;
          class_subject_id: string;
          class_id: string;
          created_at?: string;
          updated_at?: string;
          created_by?: string | null;
          updated_by?: string | null;
        };
        Update: {
          teacher_class_assignment_id?: string;
          class_subject_id?: string;
          class_id?: string;
          created_at?: string;
          updated_at?: string;
          created_by?: string | null;
          updated_by?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "teacher_subject_assignments_class_subject_id_class_id_fkey";
            columns: ["class_subject_id", "class_id"];
            isOneToOne: false;
            referencedRelation: "class_subjects";
            referencedColumns: ["id", "class_id"];
          },
          {
            foreignKeyName: "teacher_subject_assignments_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "teacher_subject_assignments_teacher_class_assignment_id_cl_fkey";
            columns: ["teacher_class_assignment_id", "class_id"];
            isOneToOne: false;
            referencedRelation: "teacher_class_assignments";
            referencedColumns: ["id", "class_id"];
          },
          {
            foreignKeyName: "teacher_subject_assignments_updated_by_fkey";
            columns: ["updated_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      teachers: {
        Row: {
          id: string;
          user_id: string | null;
          full_name: string;
          status: string;
          created_at: string;
          updated_at: string;
          created_by: string | null;
          updated_by: string | null;
        };
        Insert: {
          id?: string;
          user_id?: string | null;
          full_name: string;
          status?: string;
          created_at?: string;
          updated_at?: string;
          created_by?: string | null;
          updated_by?: string | null;
        };
        Update: {
          id?: string;
          user_id?: string | null;
          full_name?: string;
          status?: string;
          created_at?: string;
          updated_at?: string;
          created_by?: string | null;
          updated_by?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "teachers_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "teachers_updated_by_fkey";
            columns: ["updated_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "teachers_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: true;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      term_grades: {
        Row: {
          recovery_score: number | null;
          frozen_score: number | null;
          id: string;
          enrollment_id: string;
          class_id: string;
          academic_year_id: string;
          term_id: string;
          class_subject_id: string;
          activity_score: number | null;
          exam_score: number | null;
          version: number;
          publication_state: string;
          published_at: string | null;
          published_by: string | null;
          created_at: string;
          updated_at: string;
          created_by: string | null;
          updated_by: string | null;
        };
        Insert: {
          recovery_score?: number | null;
          frozen_score?: number | null;
          id?: string;
          enrollment_id: string;
          class_id: string;
          academic_year_id: string;
          term_id: string;
          class_subject_id: string;
          activity_score?: number | null;
          exam_score?: number | null;
          version?: number;
          publication_state?: string;
          published_at?: string | null;
          published_by?: string | null;
          created_at?: string;
          updated_at?: string;
          created_by?: string | null;
          updated_by?: string | null;
        };
        Update: {
          recovery_score?: number | null;
          frozen_score?: number | null;
          id?: string;
          enrollment_id?: string;
          class_id?: string;
          academic_year_id?: string;
          term_id?: string;
          class_subject_id?: string;
          activity_score?: number | null;
          exam_score?: number | null;
          version?: number;
          publication_state?: string;
          published_at?: string | null;
          published_by?: string | null;
          created_at?: string;
          updated_at?: string;
          created_by?: string | null;
          updated_by?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "term_grades_class_subject_id_class_id_academic_year_id_fkey";
            columns: ["class_subject_id", "class_id", "academic_year_id"];
            isOneToOne: false;
            referencedRelation: "class_subjects";
            referencedColumns: ["id", "class_id", "academic_year_id"];
          },
          {
            foreignKeyName: "term_grades_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "term_grades_enrollment_id_class_id_academic_year_id_fkey";
            columns: ["enrollment_id", "class_id", "academic_year_id"];
            isOneToOne: false;
            referencedRelation: "enrollments";
            referencedColumns: ["id", "class_id", "academic_year_id"];
          },
          {
            foreignKeyName: "term_grades_published_by_fkey";
            columns: ["published_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "term_grades_term_id_academic_year_id_fkey";
            columns: ["term_id", "academic_year_id"];
            isOneToOne: false;
            referencedRelation: "terms";
            referencedColumns: ["id", "academic_year_id"];
          },
          {
            foreignKeyName: "term_grades_updated_by_fkey";
            columns: ["updated_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      terms: {
        Row: {
          rule_id: string | null;
          published_at: string | null;
          id: string;
          academic_year_id: string;
          number: number;
          starts_on: string;
          ends_on: string;
          status: string;
          created_at: string;
          updated_at: string;
          created_by: string | null;
          updated_by: string | null;
        };
        Insert: {
          rule_id?: string | null;
          published_at?: string | null;
          id?: string;
          academic_year_id: string;
          number: number;
          starts_on: string;
          ends_on: string;
          status?: string;
          created_at?: string;
          updated_at?: string;
          created_by?: string | null;
          updated_by?: string | null;
        };
        Update: {
          rule_id?: string | null;
          published_at?: string | null;
          id?: string;
          academic_year_id?: string;
          number?: number;
          starts_on?: string;
          ends_on?: string;
          status?: string;
          created_at?: string;
          updated_at?: string;
          created_by?: string | null;
          updated_by?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "terms_academic_year_id_fkey";
            columns: ["academic_year_id"];
            isOneToOne: false;
            referencedRelation: "academic_years";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "terms_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "terms_updated_by_fkey";
            columns: ["updated_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
    };
    Views: Record<never, never>;
    Functions: {
      save_school_rule: { Args: { y:string; expected:number; activity:number; exam:number; minimum:number; attendance:number; recovery:string; justified:boolean; request:string }; Returns: Json };
      save_recovery: { Args: { gid:string; expected:number; value:number|null; request:string }; Returns: Json };
      reopen_school_call: { Args: { sid:string; expected:number; reason:string; request:string }; Returns: undefined };
      finalize_school_call: { Args: { sid:string; expected:number; request:string }; Returns: undefined };
      school_term_action: { Args: { tid:string; expected:string; action:string; reason:string|null; request:string }; Returns: undefined };
      publish_school_annual: { Args: { pupil:string; y:string; sub:string; rule:string; expected:number; request:string }; Returns: Json };
      school_rules_snapshot: { Args: { y:string }; Returns: Json };
      admin_snapshot: { Args: Record<never, never>; Returns: Json };
      admin_save: { Args: { kind: string; target: string; expected: string | null; payload: Json; request: string }; Returns: Json };
      admin_end: { Args: { kind: string; target: string; expected: string; payload: Json; request: string }; Returns: Json };
      my_teacher_classes: { Args: Record<never, never>; Returns: { id: string; name: string; academic_year_id: string; year: number; grade: string; shift: string }[] };
      my_teacher_terms: { Args: { c: string }; Returns: { id: string; number: number; starts_on: string; ends_on: string; status: string }[] };
      my_access: { Args: Record<never, never>; Returns: { role: string }[] };
      student_details: { Args: { e: string }; Returns: { student_id: string; full_name: string; birth_date: string; registration_number: string | null }[] };
      read_student_notes: { Args: { e: string }; Returns: { id: string; term_id: string | null; category: string; body: string; version: number; created_at: string }[] };
      read_justification: { Args: { s: string; e: string }; Returns: { reason: string; recorded_at: string }[] };
      provision_verified_account: { Args: { target: string; wanted: string; person: string; pupil: string | null; name: string }; Returns: undefined };
      revoke_account_role: { Args: { target: string; wanted: string }; Returns: undefined };
      revoke_guardian_link: { Args: { guardian: string; pupil: string }; Returns: undefined };
      get_family_students: { Args: { wanted: string }; Returns: { id: string; full_name: string }[] };
      get_family_summary: { Args: { s: string; wanted: string; wanted_term?: string | null }; Returns: Json };
      teacher_records: { Args: { c: string; t: string }; Returns: Json };
      teacher_attendance: { Args: { c: string; t: string; d: string }; Returns: Json };
      save_teacher_plan: { Args: { c: string; t: string; target: string; expected: number; payload: Json; request: string }; Returns: Json };
      save_grade_batch: { Args: { c: string; t: string; s: string; changes: Json; request: string }; Returns: Json };
      save_attendance_draft: { Args: { c: string; d: string; records: Json; expected: number; request: string }; Returns: Json };
    };
    Enums: Record<never, never>;
    CompositeTypes: Record<never, never>;
  };
  private: {
    Tables: {
      account_roles: {
        Row: {
          user_id: string;
          role: string;
          active: boolean;
          granted_by: string | null;
          granted_at: string;
          revoked_at: string | null;
          created_at: string;
          updated_at: string;
          created_by: string | null;
          updated_by: string | null;
        };
        Insert: {
          user_id: string;
          role: string;
          active?: boolean;
          granted_by?: string | null;
          granted_at?: string;
          revoked_at?: string | null;
          created_at?: string;
          updated_at?: string;
          created_by?: string | null;
          updated_by?: string | null;
        };
        Update: {
          user_id?: string;
          role?: string;
          active?: boolean;
          granted_by?: string | null;
          granted_at?: string;
          revoked_at?: string | null;
          created_at?: string;
          updated_at?: string;
          created_by?: string | null;
          updated_by?: string | null;
        };
        Relationships: [];
      };
      attendance_justifications: {
        Row: {
          session_id: string;
          enrollment_id: string;
          reason: string;
          recorded_by: string | null;
          recorded_at: string;
          created_at: string;
          updated_at: string;
          created_by: string | null;
          updated_by: string | null;
        };
        Insert: {
          session_id: string;
          enrollment_id: string;
          reason: string;
          recorded_by?: string | null;
          recorded_at?: string;
          created_at?: string;
          updated_at?: string;
          created_by?: string | null;
          updated_by?: string | null;
        };
        Update: {
          session_id?: string;
          enrollment_id?: string;
          reason?: string;
          recorded_by?: string | null;
          recorded_at?: string;
          created_at?: string;
          updated_at?: string;
          created_by?: string | null;
          updated_by?: string | null;
        };
        Relationships: [];
      };
      audit_events: {
        Row: {
          prior_values: Json | null;
          id: string;
          actor_id: string | null;
          action: string;
          entity_type: string;
          entity_id: string;
          academic_year_id: string | null;
          class_id: string | null;
          occurred_at: string;
          request_id: string | null;
          entity_version: number | null;
        };
        Insert: {
          prior_values?: Json | null;
          id?: string;
          actor_id?: string | null;
          action: string;
          entity_type: string;
          entity_id: string;
          academic_year_id?: string | null;
          class_id?: string | null;
          occurred_at?: string;
          request_id?: string | null;
          entity_version?: number | null;
        };
        Update: {
          prior_values?: Json | null;
          id?: string;
          actor_id?: string | null;
          action?: string;
          entity_type?: string;
          entity_id?: string;
          academic_year_id?: string | null;
          class_id?: string | null;
          occurred_at?: string;
          request_id?: string | null;
          entity_version?: number | null;
        };
        Relationships: [];
      };
      guardians: {
        Row: {
          id: string;
          user_id: string | null;
          full_name: string;
          contact_email: string | null;
          contact_phone: string | null;
          status: string;
          created_at: string;
          updated_at: string;
          created_by: string | null;
          updated_by: string | null;
        };
        Insert: {
          id?: string;
          user_id?: string | null;
          full_name: string;
          contact_email?: string | null;
          contact_phone?: string | null;
          status?: string;
          created_at?: string;
          updated_at?: string;
          created_by?: string | null;
          updated_by?: string | null;
        };
        Update: {
          id?: string;
          user_id?: string | null;
          full_name?: string;
          contact_email?: string | null;
          contact_phone?: string | null;
          status?: string;
          created_at?: string;
          updated_at?: string;
          created_by?: string | null;
          updated_by?: string | null;
        };
        Relationships: [];
      };
      student_accounts: {
        Row: {
          student_id: string;
          user_id: string;
          active: boolean;
          verified_at: string | null;
          verified_by: string | null;
          created_at: string;
          updated_at: string;
          created_by: string | null;
          updated_by: string | null;
        };
        Insert: {
          student_id: string;
          user_id: string;
          active?: boolean;
          verified_at?: string | null;
          verified_by?: string | null;
          created_at?: string;
          updated_at?: string;
          created_by?: string | null;
          updated_by?: string | null;
        };
        Update: {
          student_id?: string;
          user_id?: string;
          active?: boolean;
          verified_at?: string | null;
          verified_by?: string | null;
          created_at?: string;
          updated_at?: string;
          created_by?: string | null;
          updated_by?: string | null;
        };
        Relationships: [];
      };
      student_guardians: {
        Row: {
          student_id: string;
          guardian_id: string;
          relationship: string;
          access_status: string;
          verified_at: string | null;
          verified_by: string | null;
          revoked_at: string | null;
          effective_from: string;
          effective_to: string | null;
          created_at: string;
          updated_at: string;
          created_by: string | null;
          updated_by: string | null;
        };
        Insert: {
          student_id: string;
          guardian_id: string;
          relationship: string;
          access_status?: string;
          verified_at?: string | null;
          verified_by?: string | null;
          revoked_at?: string | null;
          effective_from: string;
          effective_to?: string | null;
          created_at?: string;
          updated_at?: string;
          created_by?: string | null;
          updated_by?: string | null;
        };
        Update: {
          student_id?: string;
          guardian_id?: string;
          relationship?: string;
          access_status?: string;
          verified_at?: string | null;
          verified_by?: string | null;
          revoked_at?: string | null;
          effective_from?: string;
          effective_to?: string | null;
          created_at?: string;
          updated_at?: string;
          created_by?: string | null;
          updated_by?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "student_guardians_guardian_id_fkey";
            columns: ["guardian_id"];
            isOneToOne: false;
            referencedRelation: "guardians";
            referencedColumns: ["id"];
          },
        ];
      };
      student_notes: {
        Row: {
          id: string;
          student_id: string;
          enrollment_id: string;
          academic_year_id: string;
          term_id: string | null;
          author_id: string;
          category: string;
          body: string;
          version: number;
          created_at: string;
          updated_at: string;
          created_by: string | null;
          updated_by: string | null;
        };
        Insert: {
          id?: string;
          student_id: string;
          enrollment_id: string;
          academic_year_id: string;
          term_id?: string | null;
          author_id: string;
          category: string;
          body: string;
          version?: number;
          created_at?: string;
          updated_at?: string;
          created_by?: string | null;
          updated_by?: string | null;
        };
        Update: {
          id?: string;
          student_id?: string;
          enrollment_id?: string;
          academic_year_id?: string;
          term_id?: string | null;
          author_id?: string;
          category?: string;
          body?: string;
          version?: number;
          created_at?: string;
          updated_at?: string;
          created_by?: string | null;
          updated_by?: string | null;
        };
        Relationships: [];
      };
    };
    Views: Record<never, never>;
    Functions: Record<never, never>;
    Enums: Record<never, never>;
    CompositeTypes: Record<never, never>;
  };
};
