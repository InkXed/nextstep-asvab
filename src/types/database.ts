export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  public: {
    Tables: {
      admins: {
        Row: {
          auth_user_id: string | null
          created_at: string | null
          email: string | null
          id: string
          name: string | null
        }
        Insert: {
          auth_user_id?: string | null
          created_at?: string | null
          email?: string | null
          id?: string
          name?: string | null
        }
        Update: Partial<Database['public']['Tables']['admins']['Insert']>
        Relationships: []
      }
      afqt_percentile_map: {
        Row: {
          composite_max: number
          composite_min: number
          created_at: string | null
          id: string
          percentile_high: number
          percentile_low: number
          percentile_mid: number
        }
        Insert: {
          composite_max: number
          composite_min: number
          created_at?: string | null
          id?: string
          percentile_high: number
          percentile_low: number
          percentile_mid: number
        }
        Update: Partial<Database['public']['Tables']['afqt_percentile_map']['Insert']>
        Relationships: []
      }
      afqt_results: {
        Row: {
          afqt_composite: number
          afqt_percentile_high: number | null
          afqt_percentile_low: number | null
          afqt_percentile_mid: number | null
          ar_score: number
          attempt_id: string
          confidence: string | null
          created_at: string | null
          id: string
          mk_score: number
          pc_score: number
          study_plan: Json | null
          total_questions: number | null
          total_time_sec: number | null
          ve_score: number
          wk_score: number
        }
        Insert: {
          afqt_composite?: number
          afqt_percentile_high?: number | null
          afqt_percentile_low?: number | null
          afqt_percentile_mid?: number | null
          ar_score?: number
          attempt_id: string
          confidence?: string | null
          created_at?: string | null
          id?: string
          mk_score?: number
          pc_score?: number
          study_plan?: Json | null
          total_questions?: number | null
          total_time_sec?: number | null
          ve_score?: number
          wk_score?: number
        }
        Update: Partial<Database['public']['Tables']['afqt_results']['Insert']>
        Relationships: []
      }
      attempts: {
        Row: {
          applicant_email: string | null
          applicant_name: string | null
          applicant_phone: string | null
          completed_at: string | null
          created_at: string | null
          device_fingerprint: string | null
          guessing_flags: Json | null
          id: string
          prospect_id: string | null
          recruiter_code: string | null
          started_at: string | null
          status: string | null
          test_type: string
          time_limit_sec: number
          token: string
          total_time_sec: number | null
        }
        Insert: {
          applicant_email?: string | null
          applicant_name?: string | null
          applicant_phone?: string | null
          completed_at?: string | null
          created_at?: string | null
          device_fingerprint?: string | null
          guessing_flags?: Json | null
          id?: string
          prospect_id?: string | null
          recruiter_code?: string | null
          started_at?: string | null
          status?: string | null
          test_type: string
          time_limit_sec: number
          token?: string
          total_time_sec?: number | null
        }
        Update: Partial<Database['public']['Tables']['attempts']['Insert']>
        Relationships: []
      }
      floor_finder_results: {
        Row: {
          attempt_id: string
          created_at: string | null
          id: string
          priority_skills: Json
          skill_levels: Json
          total_questions: number | null
          total_time_sec: number | null
        }
        Insert: {
          attempt_id: string
          created_at?: string | null
          id?: string
          priority_skills: Json
          skill_levels: Json
          total_questions?: number | null
          total_time_sec?: number | null
        }
        Update: Partial<Database['public']['Tables']['floor_finder_results']['Insert']>
        Relationships: []
      }
      mst_config: {
        Row: {
          easy_threshold: number
          hard_threshold: number
          id: string
          is_active: boolean | null
          stage1_count: number
          stage2_count: number
          subtest: string
          updated_at: string | null
        }
        Insert: {
          easy_threshold?: number
          hard_threshold?: number
          id?: string
          is_active?: boolean | null
          stage1_count?: number
          stage2_count?: number
          subtest: string
          updated_at?: string | null
        }
        Update: Partial<Database['public']['Tables']['mst_config']['Insert']>
        Relationships: []
      }
      passages: {
        Row: {
          content: string
          created_at: string | null
          difficulty: number
          id: string
          is_active: boolean | null
          source: string | null
          title: string | null
          word_count: number | null
        }
        Insert: {
          content: string
          created_at?: string | null
          difficulty?: number
          id?: string
          is_active?: boolean | null
          source?: string | null
          title?: string | null
          word_count?: number | null
        }
        Update: Partial<Database['public']['Tables']['passages']['Insert']>
        Relationships: []
      }
      prospects: {
        Row: {
          actual_afqt_date: string | null
          actual_afqt_score: number | null
          created_at: string | null
          email: string | null
          id: string
          name: string | null
          notes: string | null
          phone: string | null
          recruiter_id: string
          status: string | null
          tracking_code: string
          updated_at: string | null
        }
        Insert: {
          actual_afqt_date?: string | null
          actual_afqt_score?: number | null
          created_at?: string | null
          email?: string | null
          id?: string
          name?: string | null
          notes?: string | null
          phone?: string | null
          recruiter_id: string
          status?: string | null
          tracking_code?: string
          updated_at?: string | null
        }
        Update: Partial<Database['public']['Tables']['prospects']['Insert']>
        Relationships: []
      }
      questions: {
        Row: {
          choices: Json
          correct_choice: number
          created_at: string | null
          difficulty: number
          distractor_tags: Json | null
          estimated_time_sec: number | null
          explanation: string | null
          id: string
          is_active: boolean | null
          item_code: string | null
          passage_id: string | null
          prompt: string
          prompt_image_url: string | null
          skill_id: string | null
          skill_tag: string | null
          subtest: string | null
          type: string
          updated_at: string | null
          variants: Json | null
          version: number | null
        }
        Insert: {
          choices: Json
          correct_choice: number
          created_at?: string | null
          difficulty: number
          distractor_tags?: Json | null
          estimated_time_sec?: number | null
          explanation?: string | null
          id?: string
          is_active?: boolean | null
          item_code?: string | null
          passage_id?: string | null
          prompt: string
          prompt_image_url?: string | null
          skill_id?: string | null
          skill_tag?: string | null
          subtest?: string | null
          type: string
          updated_at?: string | null
          variants?: Json | null
          version?: number | null
        }
        Update: Partial<Database['public']['Tables']['questions']['Insert']>
        Relationships: []
      }
      recruiter_invitations: {
        Row: {
          created_at: string | null
          created_by: string | null
          email: string | null
          expires_at: string
          id: string
          token: string
          used_at: string | null
        }
        Insert: {
          created_at?: string | null
          created_by?: string | null
          email?: string | null
          expires_at?: string
          id?: string
          token?: string
          used_at?: string | null
        }
        Update: Partial<Database['public']['Tables']['recruiter_invitations']['Insert']>
        Relationships: []
      }
      recruiter_requests: {
        Row: {
          created_at: string | null
          email: string | null
          id: string
          name: string
          notes: string | null
          phone: string | null
          status: string | null
          zip_code: string | null
        }
        Insert: {
          created_at?: string | null
          email?: string | null
          id?: string
          name: string
          notes?: string | null
          phone?: string | null
          status?: string | null
          zip_code?: string | null
        }
        Update: Partial<Database['public']['Tables']['recruiter_requests']['Insert']>
        Relationships: []
      }
      recruiters: {
        Row: {
          auth_user_id: string | null
          created_at: string | null
          email: string | null
          id: string
          is_active: boolean | null
          name: string | null
          organization: string | null
          phone: string | null
          updated_at: string | null
        }
        Insert: {
          auth_user_id?: string | null
          created_at?: string | null
          email?: string | null
          id?: string
          is_active?: boolean | null
          name?: string | null
          organization?: string | null
          phone?: string | null
          updated_at?: string | null
        }
        Update: Partial<Database['public']['Tables']['recruiters']['Insert']>
        Relationships: []
      }
      responses: {
        Row: {
          attempt_id: string
          block_number: number | null
          chose_trap: boolean | null
          chosen_answer: number
          created_at: string | null
          difficulty_at_presentation: number | null
          id: string
          is_correct: boolean
          question_id: string
          question_order: number
          question_snapshot: Json | null
          stage: number | null
          time_spent_sec: number | null
          trap_answer: number | null
        }
        Insert: {
          attempt_id: string
          block_number?: number | null
          chose_trap?: boolean | null
          chosen_answer: number
          created_at?: string | null
          difficulty_at_presentation?: number | null
          id?: string
          is_correct: boolean
          question_id: string
          question_order: number
          question_snapshot?: Json | null
          stage?: number | null
          time_spent_sec?: number | null
          trap_answer?: number | null
        }
        Update: Partial<Database['public']['Tables']['responses']['Insert']>
        Relationships: []
      }
      skills: {
        Row: {
          category: string
          created_at: string | null
          description: string | null
          id: string
          max_level: number
          name: string
          slug: string
          sort_order: number
        }
        Insert: {
          category?: string
          created_at?: string | null
          description?: string | null
          id?: string
          max_level?: number
          name: string
          slug: string
          sort_order?: number
        }
        Update: Partial<Database['public']['Tables']['skills']['Insert']>
        Relationships: []
      }
      study_modules: {
        Row: {
          content: Json | null
          created_at: string | null
          description: string | null
          id: string
          is_active: boolean | null
          level: number | null
          skill_id: string | null
          slug: string
          sort_order: number | null
          subtest: string | null
          title: string
        }
        Insert: {
          content?: Json | null
          created_at?: string | null
          description?: string | null
          id?: string
          is_active?: boolean | null
          level?: number | null
          skill_id?: string | null
          slug: string
          sort_order?: number | null
          subtest?: string | null
          title: string
        }
        Update: Partial<Database['public']['Tables']['study_modules']['Insert']>
        Relationships: []
      }
      study_progress: {
        Row: {
          completed_at: string | null
          id: string
          module_slug: string
          quiz_score: number | null
          quiz_total: number | null
          tracking_code: string
        }
        Insert: {
          completed_at?: string | null
          id?: string
          module_slug: string
          quiz_score?: number | null
          quiz_total?: number | null
          tracking_code: string
        }
        Update: Partial<Database['public']['Tables']['study_progress']['Insert']>
        Relationships: []
      }
    }
    Views: {
      item_stats: {
        Row: {
          assigned_difficulty: number | null
          avg_time_sec: number | null
          calibration_status: string | null
          correct_count: number | null
          item_code: string | null
          pct_correct: number | null
          prompt: string | null
          question_id: string | null
          subtest: string | null
          suggested_difficulty: number | null
          total_responses: number | null
          type: string | null
        }
        Relationships: []
      }
    }
    Functions: {
      generate_tracking_code: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      get_prospect_by_code: {
        Args: { p_code: string }
        Returns: { id: string; name: string }[]
      }
      link_attempt_to_prospect: {
        Args: { p_attempt_id: string; p_tracking_code: string }
        Returns: boolean
      }
    }
    Enums: Record<string, never>
    CompositeTypes: Record<string, never>
  }
}

type PublicSchema = Database['public']

export type Tables<T extends keyof PublicSchema['Tables']> =
  PublicSchema['Tables'][T]['Row']
export type TablesInsert<T extends keyof PublicSchema['Tables']> =
  PublicSchema['Tables'][T]['Insert']
export type TablesUpdate<T extends keyof PublicSchema['Tables']> =
  PublicSchema['Tables'][T]['Update']
export type Views<T extends keyof PublicSchema['Views']> =
  PublicSchema['Views'][T]['Row']
