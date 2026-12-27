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
      appointment_digest_events: {
        Row: {
          appointment_date: string
          appointment_id: string
          appointment_time: string
          changed_at: string
          doctor: string
          id: string
          name: string
          source: string
          type: string
        }
        ComputedFields: never
        Insert: {
          appointment_date: string
          appointment_id: string
          appointment_time: string
          changed_at?: string
          doctor: string
          id?: string
          name: string
          source?: string
          type: string
        }
        Update: {
          appointment_date?: string
          appointment_id?: string
          appointment_time?: string
          changed_at?: string
          doctor?: string
          id?: string
          name?: string
          source?: string
          type?: string
        }
        Relationships: [
          {
            foreignKeyName: "appointment_digest_events_appointment_id_fkey"
            columns: ["appointment_id"]
            isOneToOne: false
            referencedRelation: "appointments"
            referencedColumns: ["id"]
          },
        ]
      }
      appointment_status_log: {
        Row: {
          appointment_id: string
          changed_at: string
          changed_by: string
          id: string
          new_doctor: string | null
          new_status: string
          old_doctor: string | null
          old_status: string | null
          via: string
        }
        ComputedFields: never
        Insert: {
          appointment_id: string
          changed_at?: string
          changed_by: string
          id?: string
          new_doctor?: string | null
          new_status: string
          old_doctor?: string | null
          old_status?: string | null
          via: string
        }
        Update: {
          appointment_id?: string
          changed_at?: string
          changed_by?: string
          id?: string
          new_doctor?: string | null
          new_status?: string
          old_doctor?: string | null
          old_status?: string | null
          via?: string
        }
        Relationships: [
          {
            foreignKeyName: "appointment_status_log_appointment_id_fkey"
            columns: ["appointment_id"]
            isOneToOne: false
            referencedRelation: "appointments"
            referencedColumns: ["id"]
          },
        ]
      }
      appointments: {
        Row: {
          appointment_date: string
          appointment_time: string
          archived_at: string | null
          change_source: string
          created_at: string
          doctor: string
          email: string | null
          followup_attempts: number
          followup_claimed_at: string | null
          followup_sent_at: string | null
          google_event_id: string | null
          id: string
          name: string
          notes: string | null
          phone: string
          phone_e164: string | null
          reminder_1h_claimed_at: string | null
          reminder_1h_sent_at: string | null
          service: string
          source: string
          status: string
        }
        ComputedFields: never
        Insert: {
          appointment_date: string
          appointment_time: string
          archived_at?: string | null
          change_source?: string
          created_at?: string
          doctor: string
          email?: string | null
          followup_attempts?: number
          followup_claimed_at?: string | null
          followup_sent_at?: string | null
          google_event_id?: string | null
          id?: string
          name: string
          notes?: string | null
          phone: string
          phone_e164?: string | null
          reminder_1h_claimed_at?: string | null
          reminder_1h_sent_at?: string | null
          service: string
          source: string
          status?: string
        }
        Update: {
          appointment_date?: string
          appointment_time?: string
          archived_at?: string | null
          change_source?: string
          created_at?: string
          doctor?: string
          email?: string | null
          followup_attempts?: number
          followup_claimed_at?: string | null
          followup_sent_at?: string | null
          google_event_id?: string | null
          id?: string
          name?: string
          notes?: string | null
          phone?: string
          phone_e164?: string | null
          reminder_1h_claimed_at?: string | null
          reminder_1h_sent_at?: string | null
          service?: string
          source?: string
          status?: string
        }
        Relationships: []
      }
      contact_submissions: {
        Row: {
          created_at: string
          id: string
          message: string
          name: string
          phone: string
          resolved: boolean
          subject: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          message: string
          name: string
          phone: string
          resolved?: boolean
          subject: string
        }
        Update: {
          created_at?: string
          id?: string
          message?: string
          name?: string
          phone?: string
          resolved?: boolean
          subject?: string
        }
        Relationships: []
      }
      doctor_availability_log: {
        Row: {
          action: string
          changed_at: string
          changed_by: string
          date: string | null
          doctor_id: string
          end_time: string | null
          id: string
          start_time: string | null
          status: string | null
          via: string
        }
        ComputedFields: never
        Insert: {
          action: string
          changed_at?: string
          changed_by: string
          date?: string | null
          doctor_id: string
          end_time?: string | null
          id?: string
          start_time?: string | null
          status?: string | null
          via: string
        }
        Update: {
          action?: string
          changed_at?: string
          changed_by?: string
          date?: string | null
          doctor_id?: string
          end_time?: string | null
          id?: string
          start_time?: string | null
          status?: string | null
          via?: string
        }
        Relationships: [
          {
            foreignKeyName: "doctor_availability_log_doctor_id_fkey"
            columns: ["doctor_id"]
            isOneToOne: false
            referencedRelation: "doctors"
            referencedColumns: ["id"]
          },
        ]
      }
      doctor_day_status: {
        Row: {
          confirmed_at: string
          date: string
          doctor_id: string
          status: string
        }
        ComputedFields: never
        Insert: {
          confirmed_at?: string
          date: string
          doctor_id: string
          status: string
        }
        Update: {
          confirmed_at?: string
          date?: string
          doctor_id?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "doctor_day_status_doctor_id_fkey"
            columns: ["doctor_id"]
            isOneToOne: false
            referencedRelation: "doctors"
            referencedColumns: ["id"]
          },
        ]
      }
      doctor_unavailability: {
        Row: {
          all_day: boolean
          created_at: string
          date: string
          doctor_id: string
          end_time: string | null
          id: string
          internal_note: string | null
          start_time: string | null
        }
        ComputedFields: never
        Insert: {
          all_day?: boolean
          created_at?: string
          date: string
          doctor_id: string
          end_time?: string | null
          id?: string
          internal_note?: string | null
          start_time?: string | null
        }
        Update: {
          all_day?: boolean
          created_at?: string
          date?: string
          doctor_id?: string
          end_time?: string | null
          id?: string
          internal_note?: string | null
          start_time?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "doctor_unavailability_doctor_id_fkey"
            columns: ["doctor_id"]
            isOneToOne: false
            referencedRelation: "doctors"
            referencedColumns: ["id"]
          },
        ]
      }
      doctors: {
        Row: {
          active: boolean
          created_at: string
          id: string
          name: string
          whatsapp_number: string | null
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          created_at?: string
          id?: string
          name: string
          whatsapp_number?: string | null
        }
        Update: {
          active?: boolean
          created_at?: string
          id?: string
          name?: string
          whatsapp_number?: string | null
        }
        Relationships: []
      }
      notification_log: {
        Row: {
          appointment_id: string
          channel: string
          created_at: string
          id: string
          kind: string
          provider_message_id: string | null
          sent_at: string
        }
        ComputedFields: never
        Insert: {
          appointment_id: string
          channel?: string
          created_at?: string
          id?: string
          kind: string
          provider_message_id?: string | null
          sent_at?: string
        }
        Update: {
          appointment_id?: string
          channel?: string
          created_at?: string
          id?: string
          kind?: string
          provider_message_id?: string | null
          sent_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "notification_log_appointment_id_fkey"
            columns: ["appointment_id"]
            isOneToOne: false
            referencedRelation: "appointments"
            referencedColumns: ["id"]
          },
        ]
      }
      reviews: {
        Row: {
          approved: boolean
          created_at: string
          id: string
          location: string | null
          message: string
          name: string
          rating: number
          treatment: string | null
        }
        ComputedFields: never
        Insert: {
          approved?: boolean
          created_at?: string
          id?: string
          location?: string | null
          message: string
          name: string
          rating: number
          treatment?: string | null
        }
        Update: {
          approved?: boolean
          created_at?: string
          id?: string
          location?: string | null
          message?: string
          name?: string
          rating?: number
          treatment?: string | null
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      whatsapp_sessions: {
        Row: {
          conversation_history: NonNullable<Json>
          created_at: string
          last_message_at: string
          phone_number: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          conversation_history?: NonNullable<Json>
          created_at?: string
          last_message_at?: string
          phone_number: string
          updated_at?: string
        }
        Update: {
          conversation_history?: NonNullable<Json>
          created_at?: string
          last_message_at?: string
          phone_number?: string
          updated_at?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      appointment_doctor_is_out: {
        Args: { p_date: string; p_doctor: string; p_time: string }
        Returns: boolean
      }
      appointment_is_due_for_1h_reminder: {
        Args: {
          p_claimed_at: string
          p_created_at: string
          p_date: string
          p_now: string
          p_sent_at: string
          p_status: string
          p_time: string
        }
        Returns: boolean
      }
      claim_due_1h_reminders: {
        Args: Record<PropertyKey, never>
        Returns: {
          appointment_time: string
          doctor: string
          id: string
          name: string
          phone_e164: string
        }[]
      }
      claim_due_followups: {
        Args: { max_rows?: number }
        Returns: {
          appointment_date: string
          appointment_id: string
          appointment_time: string
          date_label: string
          doctor: string
          patient_name: string
          phone: string
          service: string
        }[]
      }
      followup_candidates: {
        Args: { p_now?: string }
        Returns: {
          appointment_date: string
          appointment_time: string
          archived_at: string | null
          change_source: string
          created_at: string
          doctor: string
          email: string | null
          followup_attempts: number
          followup_claimed_at: string | null
          followup_sent_at: string | null
          google_event_id: string | null
          id: string
          name: string
          notes: string | null
          phone: string
          phone_e164: string | null
          reminder_1h_claimed_at: string | null
          reminder_1h_sent_at: string | null
          service: string
          source: string
          status: string
        }[]
        SetofOptions: {
          from: "*"
          to: "appointments"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_admin: { Args: Record<PropertyKey, never>; Returns: boolean }
      normalize_phone_e164: { Args: { _phone: string }; Returns: string }
      record_1h_reminder_result: {
        Args: { p_id: string; p_sent: boolean }
        Returns: {
          id: string
          reminder_1h_claimed_at: string
          reminder_1h_sent_at: string
        }[]
      }
      record_followup_result: {
        Args: { p_id: string; p_success: boolean }
        Returns: {
          followup_attempts: number
          followup_sent_at: string
          id: string
        }[]
      }
    }
    Enums: {
      app_role: "admin" | "user"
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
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
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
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
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: ["admin", "user"],
    },
  },
} as const
