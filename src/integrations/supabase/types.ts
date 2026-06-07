export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      app_errors: {
        Row: {
          context: string | null
          created_at: string
          id: string
          message: string
          stack: string | null
          tenant_id: string | null
          url: string | null
          user_agent: string | null
          user_id: string | null
        }
        Insert: {
          context?: string | null
          created_at?: string
          id?: string
          message: string
          stack?: string | null
          tenant_id?: string | null
          url?: string | null
          user_agent?: string | null
          user_id?: string | null
        }
        Update: {
          context?: string | null
          created_at?: string
          id?: string
          message?: string
          stack?: string | null
          tenant_id?: string | null
          url?: string | null
          user_agent?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "app_errors_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      audit_logs: {
        Row: {
          action: string
          actor_user_id: string | null
          created_at: string
          details: Json | null
          id: string
          ip: unknown
          resource: string | null
          resource_id: string | null
          tenant_id: string | null
          user_agent: string | null
        }
        Insert: {
          action: string
          actor_user_id?: string | null
          created_at?: string
          details?: Json | null
          id?: string
          ip?: unknown
          resource?: string | null
          resource_id?: string | null
          tenant_id?: string | null
          user_agent?: string | null
        }
        Update: {
          action?: string
          actor_user_id?: string | null
          created_at?: string
          details?: Json | null
          id?: string
          ip?: unknown
          resource?: string | null
          resource_id?: string | null
          tenant_id?: string | null
          user_agent?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "audit_logs_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      feature_flags: {
        Row: {
          created_at: string
          enabled: boolean
          feature: string
          id: string
          limit_value: number | null
          plan: string
        }
        Insert: {
          created_at?: string
          enabled?: boolean
          feature: string
          id?: string
          limit_value?: number | null
          plan: string
        }
        Update: {
          created_at?: string
          enabled?: boolean
          feature?: string
          id?: string
          limit_value?: number | null
          plan?: string
        }
        Relationships: []
      }
      login_failures: {
        Row: {
          created_at: string
          email: string | null
          id: string
          ip: unknown
          reason: string | null
          user_agent: string | null
        }
        Insert: {
          created_at?: string
          email?: string | null
          id?: string
          ip?: unknown
          reason?: string | null
          user_agent?: string | null
        }
        Update: {
          created_at?: string
          email?: string | null
          id?: string
          ip?: unknown
          reason?: string | null
          user_agent?: string | null
        }
        Relationships: []
      }
      lojas: {
        Row: {
          ativa: boolean
          created_at: string
          endereco: Json | null
          id: string
          is_principal: boolean
          nome: string
          slug: string
          tenant_id: string
        }
        Insert: {
          ativa?: boolean
          created_at?: string
          endereco?: Json | null
          id?: string
          is_principal?: boolean
          nome: string
          slug: string
          tenant_id: string
        }
        Update: {
          ativa?: boolean
          created_at?: string
          endereco?: Json | null
          id?: string
          is_principal?: boolean
          nome?: string
          slug?: string
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "lojas_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      mfa_backup_codes: {
        Row: {
          code_hash: string
          created_at: string
          id: string
          used_at: string | null
          user_id: string
        }
        Insert: {
          code_hash: string
          created_at?: string
          id?: string
          used_at?: string | null
          user_id: string
        }
        Update: {
          code_hash?: string
          created_at?: string
          id?: string
          used_at?: string | null
          user_id?: string
        }
        Relationships: []
      }
      migration_jobs: {
        Row: {
          arquivo_url: string | null
          created_at: string
          criado_por: string | null
          erros: number | null
          id: string
          importadas: number | null
          mapeamento: Json | null
          relatorio: Json | null
          status: string
          tenant_id: string
          tipo: string
          total_linhas: number | null
          updated_at: string
        }
        Insert: {
          arquivo_url?: string | null
          created_at?: string
          criado_por?: string | null
          erros?: number | null
          id?: string
          importadas?: number | null
          mapeamento?: Json | null
          relatorio?: Json | null
          status?: string
          tenant_id: string
          tipo: string
          total_linhas?: number | null
          updated_at?: string
        }
        Update: {
          arquivo_url?: string | null
          created_at?: string
          criado_por?: string | null
          erros?: number | null
          id?: string
          importadas?: number | null
          mapeamento?: Json | null
          relatorio?: Json | null
          status?: string
          tenant_id?: string
          tipo?: string
          total_linhas?: number | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "migration_jobs_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      migration_rows: {
        Row: {
          created_at: string
          dados_mapeados: Json | null
          dados_originais: Json | null
          erro_msg: string | null
          id: string
          job_id: string
          linha: number | null
          status: string
          tenant_id: string
        }
        Insert: {
          created_at?: string
          dados_mapeados?: Json | null
          dados_originais?: Json | null
          erro_msg?: string | null
          id?: string
          job_id: string
          linha?: number | null
          status?: string
          tenant_id: string
        }
        Update: {
          created_at?: string
          dados_mapeados?: Json | null
          dados_originais?: Json | null
          erro_msg?: string | null
          id?: string
          job_id?: string
          linha?: number | null
          status?: string
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "migration_rows_job_id_fkey"
            columns: ["job_id"]
            isOneToOne: false
            referencedRelation: "migration_jobs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "migration_rows_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      onboarding_steps: {
        Row: {
          completed_at: string
          id: string
          step: string
          tenant_id: string
        }
        Insert: {
          completed_at?: string
          id?: string
          step: string
          tenant_id: string
        }
        Update: {
          completed_at?: string
          id?: string
          step?: string
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "onboarding_steps_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      payment_events: {
        Row: {
          created_at: string
          event_type: string
          external_id: string | null
          id: string
          payload: Json | null
          processed: boolean
          processed_at: string | null
          provider: string
          tenant_id: string
        }
        Insert: {
          created_at?: string
          event_type: string
          external_id?: string | null
          id?: string
          payload?: Json | null
          processed?: boolean
          processed_at?: string | null
          provider: string
          tenant_id: string
        }
        Update: {
          created_at?: string
          event_type?: string
          external_id?: string | null
          id?: string
          payload?: Json | null
          processed?: boolean
          processed_at?: string | null
          provider?: string
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "payment_events_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      plan_prices: {
        Row: {
          ativo: boolean | null
          billing_cycle: string
          created_at: string
          external_plan_id: string | null
          id: string
          plan: string
          price_cents: number
          provider: string
        }
        Insert: {
          ativo?: boolean | null
          billing_cycle: string
          created_at?: string
          external_plan_id?: string | null
          id?: string
          plan: string
          price_cents: number
          provider?: string
        }
        Update: {
          ativo?: boolean | null
          billing_cycle?: string
          created_at?: string
          external_plan_id?: string | null
          id?: string
          plan?: string
          price_cents?: number
          provider?: string
        }
        Relationships: []
      }
      platform_admins: {
        Row: {
          created_at: string
          id: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          user_id?: string
        }
        Relationships: []
      }
      public_rate_limits: {
        Row: {
          action: string
          attempts: number
          id: string
          ip: unknown
          window_start: string
        }
        Insert: {
          action: string
          attempts?: number
          id?: string
          ip: unknown
          window_start?: string
        }
        Update: {
          action?: string
          attempts?: number
          id?: string
          ip?: unknown
          window_start?: string
        }
        Relationships: []
      }
      referrals: {
        Row: {
          converted_at: string | null
          created_at: string
          id: string
          referral_code: string
          referred_discount_pct: number | null
          referred_tenant_id: string | null
          referrer_tenant_id: string
          reward_months: number | null
          rewarded_at: string | null
          status: string
        }
        Insert: {
          converted_at?: string | null
          created_at?: string
          id?: string
          referral_code: string
          referred_discount_pct?: number | null
          referred_tenant_id?: string | null
          referrer_tenant_id: string
          reward_months?: number | null
          rewarded_at?: string | null
          status?: string
        }
        Update: {
          converted_at?: string | null
          created_at?: string
          id?: string
          referral_code?: string
          referred_discount_pct?: number | null
          referred_tenant_id?: string | null
          referrer_tenant_id?: string
          reward_months?: number | null
          rewarded_at?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "referrals_referred_tenant_id_fkey"
            columns: ["referred_tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "referrals_referrer_tenant_id_fkey"
            columns: ["referrer_tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      security_events: {
        Row: {
          created_at: string
          details: Json | null
          event_type: string
          id: string
          ip: unknown
          tenant_id: string | null
          user_id: string | null
        }
        Insert: {
          created_at?: string
          details?: Json | null
          event_type: string
          id?: string
          ip?: unknown
          tenant_id?: string | null
          user_id?: string | null
        }
        Update: {
          created_at?: string
          details?: Json | null
          event_type?: string
          id?: string
          ip?: unknown
          tenant_id?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "security_events_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      subscriptions: {
        Row: {
          abacatepay_charge_id: string | null
          abacatepay_subscription_id: string | null
          billing_cycle: string
          cancel_feedback: string | null
          cancel_reason: string | null
          canceled_at: string | null
          created_at: string
          current_period_end: string | null
          current_period_start: string | null
          discount_pct: number | null
          id: string
          payment_provider: string
          plan: string
          price_cents: number
          referral_code: string | null
          status: string
          stripe_subscription_id: string | null
          tenant_id: string
          updated_at: string
        }
        Insert: {
          abacatepay_charge_id?: string | null
          abacatepay_subscription_id?: string | null
          billing_cycle?: string
          cancel_feedback?: string | null
          cancel_reason?: string | null
          canceled_at?: string | null
          created_at?: string
          current_period_end?: string | null
          current_period_start?: string | null
          discount_pct?: number | null
          id?: string
          payment_provider?: string
          plan: string
          price_cents?: number
          referral_code?: string | null
          status?: string
          stripe_subscription_id?: string | null
          tenant_id: string
          updated_at?: string
        }
        Update: {
          abacatepay_charge_id?: string | null
          abacatepay_subscription_id?: string | null
          billing_cycle?: string
          cancel_feedback?: string | null
          cancel_reason?: string | null
          canceled_at?: string | null
          created_at?: string
          current_period_end?: string | null
          current_period_start?: string | null
          discount_pct?: number | null
          id?: string
          payment_provider?: string
          plan?: string
          price_cents?: number
          referral_code?: string | null
          status?: string
          stripe_subscription_id?: string | null
          tenant_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "subscriptions_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      tenant_members: {
        Row: {
          ativo: boolean
          avatar_url: string | null
          created_at: string
          id: string
          invited_by: string | null
          nome: string | null
          role: string
          tenant_id: string
          user_id: string
        }
        Insert: {
          ativo?: boolean
          avatar_url?: string | null
          created_at?: string
          id?: string
          invited_by?: string | null
          nome?: string | null
          role?: string
          tenant_id: string
          user_id: string
        }
        Update: {
          ativo?: boolean
          avatar_url?: string | null
          created_at?: string
          id?: string
          invited_by?: string | null
          nome?: string | null
          role?: string
          tenant_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "tenant_members_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      tenants: {
        Row: {
          abacatepay_customer_id: string | null
          abacatepay_subscription_id: string | null
          address: Json | null
          contract_ip: unknown
          contract_signed_at: string | null
          contract_user_agent: string | null
          created_at: string
          deleted_at: string | null
          document: string | null
          id: string
          logo_url: string | null
          onboarding_completed_at: string | null
          plan: string
          settings: Json | null
          slug: string
          status: string
          store_name: string
          stripe_customer_id: string | null
          stripe_subscription_id: string | null
          trial_ends_at: string | null
          updated_at: string
          whatsapp_phone: string | null
          zapi_client_token_encrypted: string | null
          zapi_instance_id: string | null
          zapi_token_encrypted: string | null
        }
        Insert: {
          abacatepay_customer_id?: string | null
          abacatepay_subscription_id?: string | null
          address?: Json | null
          contract_ip?: unknown
          contract_signed_at?: string | null
          contract_user_agent?: string | null
          created_at?: string
          deleted_at?: string | null
          document?: string | null
          id?: string
          logo_url?: string | null
          onboarding_completed_at?: string | null
          plan?: string
          settings?: Json | null
          slug: string
          status?: string
          store_name: string
          stripe_customer_id?: string | null
          stripe_subscription_id?: string | null
          trial_ends_at?: string | null
          updated_at?: string
          whatsapp_phone?: string | null
          zapi_client_token_encrypted?: string | null
          zapi_instance_id?: string | null
          zapi_token_encrypted?: string | null
        }
        Update: {
          abacatepay_customer_id?: string | null
          abacatepay_subscription_id?: string | null
          address?: Json | null
          contract_ip?: unknown
          contract_signed_at?: string | null
          contract_user_agent?: string | null
          created_at?: string
          deleted_at?: string | null
          document?: string | null
          id?: string
          logo_url?: string | null
          onboarding_completed_at?: string | null
          plan?: string
          settings?: Json | null
          slug?: string
          status?: string
          store_name?: string
          stripe_customer_id?: string | null
          stripe_subscription_id?: string | null
          trial_ends_at?: string | null
          updated_at?: string
          whatsapp_phone?: string | null
          zapi_client_token_encrypted?: string | null
          zapi_instance_id?: string | null
          zapi_token_encrypted?: string | null
        }
        Relationships: []
      }
      trial_feedback: {
        Row: {
          created_at: string
          feedback: string | null
          id: string
          rating: number | null
          tenant_id: string
        }
        Insert: {
          created_at?: string
          feedback?: string | null
          id?: string
          rating?: number | null
          tenant_id: string
        }
        Update: {
          created_at?: string
          feedback?: string | null
          id?: string
          rating?: number | null
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "trial_feedback_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      waitlist: {
        Row: {
          created_at: string
          email: string
          id: string
          nome: string
          notificado: boolean | null
          segmento: string | null
          whatsapp: string | null
        }
        Insert: {
          created_at?: string
          email: string
          id?: string
          nome: string
          notificado?: boolean | null
          segmento?: string | null
          whatsapp?: string | null
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          nome?: string
          notificado?: boolean | null
          segmento?: string | null
          whatsapp?: string | null
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      check_feature: {
        Args: { _feature: string; _tenant_id: string }
        Returns: boolean
      }
      get_active_tenant_count: { Args: never; Returns: number }
      get_feature_limit: {
        Args: { _feature: string; _tenant_id: string }
        Returns: number
      }
      is_superadmin: { Args: never; Returns: boolean }
      my_role: { Args: never; Returns: string }
      my_tenant_id: { Args: never; Returns: string }
      show_limit: { Args: never; Returns: number }
      show_trgm: { Args: { "": string }; Returns: string[] }
      unaccent: { Args: { "": string }; Returns: string }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {},
  },
} as const
