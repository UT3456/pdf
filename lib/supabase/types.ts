export type Plan = 'free' | 'starter' | 'pro' | 'team'

export type Database = {
  public: {
    Tables: {
      users: {
        Row: {
          id: string
          email: string
          full_name: string | null
          avatar_url: string | null
          plan: Plan
          credits_remaining: number
          credits_reset_at: string | null
          created_at: string
        }
        Insert: {
          id: string
          email: string
          full_name?: string | null
          avatar_url?: string | null
          plan?: Plan
          credits_remaining?: number
          credits_reset_at?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          email?: string
          full_name?: string | null
          avatar_url?: string | null
          plan?: Plan
          credits_remaining?: number
          credits_reset_at?: string | null
          created_at?: string
        }
        Relationships: []
      }
      documents: {
        Row: {
          id: string
          user_id: string
          file_name: string
          storage_path: string
          page_count: number
          thumbnail_url: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          user_id: string
          file_name: string
          storage_path: string
          page_count?: number
          thumbnail_url?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          file_name?: string
          storage_path?: string
          page_count?: number
          thumbnail_url?: string | null
          created_at?: string
          updated_at?: string
        }
        Relationships: []
      }
      edits: {
        Row: {
          id: string
          document_id: string
          page_num: number
          canvas_json: Record<string, unknown>
          updated_at: string
        }
        Insert: {
          id?: string
          document_id: string
          page_num: number
          canvas_json: Record<string, unknown>
          updated_at?: string
        }
        Update: {
          id?: string
          document_id?: string
          page_num?: number
          canvas_json?: Record<string, unknown>
          updated_at?: string
        }
        Relationships: []
      }
      ai_sessions: {
        Row: {
          id: string
          user_id: string
          document_id: string
          prompt: string
          response: string
          model_used: string
          tokens_used: number
          created_at: string
        }
        Insert: {
          id?: string
          user_id: string
          document_id: string
          prompt: string
          response: string
          model_used: string
          tokens_used: number
          created_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          document_id?: string
          prompt?: string
          response?: string
          model_used?: string
          tokens_used?: number
          created_at?: string
        }
        Relationships: []
      }
      subscriptions: {
        Row: {
          id: string
          user_id: string
          stripe_subscription_id: string
          stripe_customer_id: string
          plan: Plan
          status: string
          current_period_end: string | null
          created_at: string
        }
        Insert: {
          id?: string
          user_id: string
          stripe_subscription_id: string
          stripe_customer_id: string
          plan: Plan
          status: string
          current_period_end?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          stripe_subscription_id?: string
          stripe_customer_id?: string
          plan?: Plan
          status?: string
          current_period_end?: string | null
          created_at?: string
        }
        Relationships: []
      }
    }
    Views: Record<string, never>
    Functions: Record<string, never>
    Enums: Record<string, never>
    CompositeTypes: Record<string, never>
  }
}

export type UserRow = Database['public']['Tables']['users']['Row']
export type DocumentRow = Database['public']['Tables']['documents']['Row']
export type EditRow = Database['public']['Tables']['edits']['Row']
export type AISessionRow = Database['public']['Tables']['ai_sessions']['Row']
export type SubscriptionRow = Database['public']['Tables']['subscriptions']['Row']
