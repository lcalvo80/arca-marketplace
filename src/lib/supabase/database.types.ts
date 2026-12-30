// Tipos de la base de datos (esquema public), generados desde Supabase.
// Regenerar con `pnpm db:types` tras cada migración y revisar el diff.

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "17.1";
  };
  public: {
    Tables: {
      artifact_media: {
        Row: {
          alt: string;
          artifact_id: string;
          id: string;
          path: string;
          sort_order: number;
          type: Database["public"]["Enums"]["media_type"];
        };
        ComputedFields: never;
        Insert: {
          alt?: string;
          artifact_id: string;
          id?: string;
          path: string;
          sort_order?: number;
          type?: Database["public"]["Enums"]["media_type"];
        };
        Update: {
          alt?: string;
          artifact_id?: string;
          id?: string;
          path?: string;
          sort_order?: number;
          type?: Database["public"]["Enums"]["media_type"];
        };
        Relationships: [
          {
            foreignKeyName: "artifact_media_artifact_id_fkey";
            columns: ["artifact_id"];
            isOneToOne: false;
            referencedRelation: "artifacts";
            referencedColumns: ["id"];
          },
        ];
      };
      artifact_version_events: {
        Row: {
          actor_id: string | null;
          artifact_id: string;
          created_at: string;
          from_status: Database["public"]["Enums"]["review_status"] | null;
          id: number;
          is_current: boolean;
          reason: string | null;
          to_status: Database["public"]["Enums"]["review_status"];
          version: string;
          version_id: string;
        };
        ComputedFields: never;
        Insert: {
          actor_id?: string | null;
          artifact_id?: string;
          created_at?: string;
          from_status?: Database["public"]["Enums"]["review_status"] | null;
          id?: number;
          is_current?: boolean;
          reason?: string | null;
          to_status?: Database["public"]["Enums"]["review_status"];
          version?: string;
          version_id?: string;
        };
        Update: {
          actor_id?: string | null;
          artifact_id?: string;
          created_at?: string;
          from_status?: Database["public"]["Enums"]["review_status"] | null;
          id?: number;
          is_current?: boolean;
          reason?: string | null;
          to_status?: Database["public"]["Enums"]["review_status"];
          version?: string;
          version_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "artifact_version_events_artifact_id_fkey";
            columns: ["artifact_id"];
            isOneToOne: false;
            referencedRelation: "artifacts";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "artifact_version_events_actor_id_fkey";
            columns: ["actor_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      artifact_versions: {
        Row: {
          artifact_id: string;
          changelog_md: string | null;
          created_at: string;
          file_path: string;
          file_size: number;
          id: string;
          instructions_md: string | null;
          is_current: boolean;
          manifest_json: Json | null;
          prompt_md: string | null;
          rejection_reason: string | null;
          review_status: Database["public"]["Enums"]["review_status"];
          reviewed_at: string | null;
          sha256: string;
          tests_md: string | null;
          version: string;
        };
        ComputedFields: never;
        Insert: {
          artifact_id: string;
          changelog_md?: string | null;
          created_at?: string;
          file_path: string;
          file_size: number;
          id?: string;
          instructions_md?: string | null;
          is_current?: boolean;
          manifest_json?: Json | null;
          prompt_md?: string | null;
          rejection_reason?: string | null;
          review_status?: Database["public"]["Enums"]["review_status"];
          reviewed_at?: string | null;
          sha256: string;
          tests_md?: string | null;
          version: string;
        };
        Update: {
          artifact_id?: string;
          changelog_md?: string | null;
          created_at?: string;
          file_path?: string;
          file_size?: number;
          id?: string;
          instructions_md?: string | null;
          is_current?: boolean;
          manifest_json?: Json | null;
          prompt_md?: string | null;
          rejection_reason?: string | null;
          review_status?: Database["public"]["Enums"]["review_status"];
          reviewed_at?: string | null;
          sha256?: string;
          tests_md?: string | null;
          version?: string;
        };
        Relationships: [
          {
            foreignKeyName: "artifact_versions_artifact_id_fkey";
            columns: ["artifact_id"];
            isOneToOne: false;
            referencedRelation: "artifacts";
            referencedColumns: ["id"];
          },
        ];
      };
      artifacts: {
        Row: {
          category_id: number | null;
          claude_share_url: string | null;
          cover_path: string | null;
          created_at: string;
          creator_id: string;
          currency: Database["public"]["Enums"]["currency_code"];
          demo_path: string | null;
          description_md: string | null;
          featured: boolean;
          id: string;
          license_type: Database["public"]["Enums"]["license_type"];
          price_cents: number;
          published_at: string | null;
          rating_avg: number;
          rating_count: number;
          rejection_reason: string | null;
          requirements_md: string | null;
          sales_count: number;
          search_vector: unknown;
          slug: string;
          status: Database["public"]["Enums"]["artifact_status"];
          tagline: string | null;
          tags: string[];
          title: string;
          updated_at: string;
          suspended_at: string | null;
          suspension_reason: string | null;
        };
        ComputedFields: never;
        Insert: {
          category_id?: number | null;
          claude_share_url?: string | null;
          cover_path?: string | null;
          created_at?: string;
          creator_id: string;
          currency?: Database["public"]["Enums"]["currency_code"];
          demo_path?: string | null;
          description_md?: string | null;
          featured?: boolean;
          id?: string;
          license_type?: Database["public"]["Enums"]["license_type"];
          price_cents?: number;
          published_at?: string | null;
          rating_avg?: number;
          rating_count?: number;
          rejection_reason?: string | null;
          requirements_md?: string | null;
          sales_count?: number;
          search_vector?: unknown;
          slug: string;
          status?: Database["public"]["Enums"]["artifact_status"];
          tagline?: string | null;
          tags?: string[];
          title: string;
          updated_at?: string;
          suspended_at?: string | null;
          suspension_reason?: string | null;
        };
        Update: {
          category_id?: number | null;
          claude_share_url?: string | null;
          cover_path?: string | null;
          created_at?: string;
          creator_id?: string;
          currency?: Database["public"]["Enums"]["currency_code"];
          demo_path?: string | null;
          description_md?: string | null;
          featured?: boolean;
          id?: string;
          license_type?: Database["public"]["Enums"]["license_type"];
          price_cents?: number;
          published_at?: string | null;
          rating_avg?: number;
          rating_count?: number;
          rejection_reason?: string | null;
          requirements_md?: string | null;
          sales_count?: number;
          search_vector?: unknown;
          slug?: string;
          status?: Database["public"]["Enums"]["artifact_status"];
          tagline?: string | null;
          tags?: string[];
          title?: string;
          updated_at?: string;
          suspended_at?: string | null;
          suspension_reason?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "artifacts_category_id_fkey";
            columns: ["category_id"];
            isOneToOne: false;
            referencedRelation: "categories";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "artifacts_creator_id_fkey";
            columns: ["creator_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      audit_log: {
        Row: {
          action: string;
          actor_id: string | null;
          created_at: string;
          entity: string;
          entity_id: string | null;
          id: number;
          metadata: NonNullable<Json>;
        };
        ComputedFields: never;
        Insert: {
          action: string;
          actor_id?: string | null;
          created_at?: string;
          entity: string;
          entity_id?: string | null;
          id?: never;
          metadata?: NonNullable<Json>;
        };
        Update: {
          action?: string;
          actor_id?: string | null;
          created_at?: string;
          entity?: string;
          entity_id?: string | null;
          id?: never;
          metadata?: NonNullable<Json>;
        };
        Relationships: [
          {
            foreignKeyName: "audit_log_actor_id_fkey";
            columns: ["actor_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      categories: {
        Row: {
          icon: string | null;
          id: number;
          name_en: string;
          name_es: string;
          slug: string;
          sort_order: number;
        };
        ComputedFields: never;
        Insert: {
          icon?: string | null;
          id?: never;
          name_en: string;
          name_es: string;
          slug: string;
          sort_order?: number;
        };
        Update: {
          icon?: string | null;
          id?: never;
          name_en?: string;
          name_es?: string;
          slug?: string;
          sort_order?: number;
        };
        Relationships: [];
      };
      checkout_quotes: {
        Row: {
          id: string;
          buyer_id: string;
          artifact_id: string;
          version_id: string | null;
          version: string | null;
          license: Database["public"]["Enums"]["license_type"];
          seller_id: string;
          country: string;
          amount_cents: number;
          currency: Database["public"]["Enums"]["currency_code"];
          fee_bps: number;
          created_at: string;
          expires_at: string;
          order_id: string | null;
        };
        Insert: {
          id?: string;
          buyer_id: string;
          artifact_id: string;
          version_id?: string | null;
          version?: string | null;
          license: Database["public"]["Enums"]["license_type"];
          seller_id: string;
          country?: string;
          amount_cents: number;
          currency: Database["public"]["Enums"]["currency_code"];
          fee_bps: number;
          created_at?: string;
          expires_at?: string;
          order_id?: string | null;
        };
        Update: {
          id?: string;
          buyer_id?: string;
          artifact_id?: string;
          version_id?: string | null;
          version?: string | null;
          license?: Database["public"]["Enums"]["license_type"];
          seller_id?: string;
          country?: string;
          amount_cents?: number;
          currency?: Database["public"]["Enums"]["currency_code"];
          fee_bps?: number;
          created_at?: string;
          expires_at?: string;
          order_id?: string | null;
        };
        Relationships: [];
      };
      compatibility_targets: {
        Row: {
          active: boolean;
          client: string;
          created_at: string;
          id: number;
          import_mode: string;
          plan: string;
          sort_order: number;
        };
        ComputedFields: never;
        Insert: {
          active?: boolean;
          client?: string;
          created_at?: string;
          id?: number;
          import_mode?: string;
          plan?: string;
          sort_order?: number;
        };
        Update: {
          active?: boolean;
          client?: string;
          created_at?: string;
          id?: number;
          import_mode?: string;
          plan?: string;
          sort_order?: number;
        };
        Relationships: [];
      };
      compatibility_tests: {
        Row: {
          evidence_url: string | null;
          id: number;
          minutes: number | null;
          notes: string | null;
          result: Database["public"]["Enums"]["compat_result"];
          target_id: number;
          tested_at: string;
          tester_id: string | null;
          version_id: string;
          zip_sha256: string;
        };
        ComputedFields: never;
        Insert: {
          evidence_url?: string | null;
          id?: number;
          minutes?: number | null;
          notes?: string | null;
          result?: Database["public"]["Enums"]["compat_result"];
          target_id?: number;
          tested_at?: string;
          tester_id?: string | null;
          version_id?: string;
          zip_sha256?: string;
        };
        Update: {
          evidence_url?: string | null;
          id?: number;
          minutes?: number | null;
          notes?: string | null;
          result?: Database["public"]["Enums"]["compat_result"];
          target_id?: number;
          tested_at?: string;
          tester_id?: string | null;
          version_id?: string;
          zip_sha256?: string;
        };
        Relationships: [
          {
            foreignKeyName: "compatibility_tests_version_id_fkey";
            columns: ["version_id"];
            isOneToOne: false;
            referencedRelation: "artifact_versions";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "compatibility_tests_target_id_fkey";
            columns: ["target_id"];
            isOneToOne: false;
            referencedRelation: "compatibility_targets";
            referencedColumns: ["id"];
          },
        ];
      };
      downloads: {
        Row: {
          artifact_version_id: string;
          created_at: string;
          id: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          artifact_version_id: string;
          created_at?: string;
          id?: string;
          user_id: string;
        };
        Update: {
          artifact_version_id?: string;
          created_at?: string;
          id?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "downloads_artifact_version_id_fkey";
            columns: ["artifact_version_id"];
            isOneToOne: false;
            referencedRelation: "artifact_versions";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "downloads_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      email_prefs: {
        Row: {
          updated_at: string;
          user_id: string;
          marketing: boolean;
          marketing_consent_at: string | null;
          product_updates: boolean;
          weekly_summary: boolean;
          welcome_sent_at: string | null;
        };
        ComputedFields: never;
        Insert: {
          updated_at?: string;
          user_id: string;
          marketing?: boolean;
          marketing_consent_at?: string | null;
          product_updates?: boolean;
          weekly_summary?: boolean;
          welcome_sent_at?: string | null;
        };
        Update: {
          updated_at?: string;
          user_id?: string;
          marketing?: boolean;
          marketing_consent_at?: string | null;
          product_updates?: boolean;
          weekly_summary?: boolean;
          welcome_sent_at?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "email_prefs_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: true;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      entitlements: {
        Row: {
          artifact_id: string;
          buyer_id: string;
          granted_at: string;
          order_id: string | null;
        };
        ComputedFields: never;
        Insert: {
          artifact_id: string;
          buyer_id: string;
          granted_at?: string;
          order_id?: string | null;
        };
        Update: {
          artifact_id?: string;
          buyer_id?: string;
          granted_at?: string;
          order_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "entitlements_artifact_id_fkey";
            columns: ["artifact_id"];
            isOneToOne: false;
            referencedRelation: "artifacts";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "entitlements_buyer_id_fkey";
            columns: ["buyer_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "entitlements_order_id_fkey";
            columns: ["order_id"];
            isOneToOne: false;
            referencedRelation: "orders";
            referencedColumns: ["id"];
          },
        ];
      };
      favorites: {
        Row: {
          artifact_id: string;
          created_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          artifact_id: string;
          created_at?: string;
          user_id: string;
        };
        Update: {
          artifact_id?: string;
          created_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "favorites_artifact_id_fkey";
            columns: ["artifact_id"];
            isOneToOne: false;
            referencedRelation: "artifacts";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "favorites_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      ledger_adjustments: {
        Row: {
          id: string;
          creator_id: string;
          amount_cents: number;
          reason: string;
          order_id: string | null;
          requested_by: string;
          requested_at: string;
          decided_by: string | null;
          decided_at: string | null;
          approved: boolean | null;
        };
        Insert: {
          id?: string;
          creator_id: string;
          amount_cents: number;
          reason: string;
          order_id?: string | null;
          requested_by: string;
          requested_at?: string;
          decided_by?: string | null;
          decided_at?: string | null;
          approved?: boolean | null;
        };
        Update: {
          id?: string;
          creator_id?: string;
          amount_cents?: number;
          reason?: string;
          order_id?: string | null;
          requested_by?: string;
          requested_at?: string;
          decided_by?: string | null;
          decided_at?: string | null;
          approved?: boolean | null;
        };
        Relationships: [];
      };
      ledger_entries: {
        Row: {
          id: number;
          event_key: string;
          kind: Database["public"]["Enums"]["ledger_kind"];
          order_id: string | null;
          creator_id: string | null;
          currency: Database["public"]["Enums"]["currency_code"];
          memo: string;
          provider_ref: string | null;
          created_by: string | null;
          created_at: string;
        };
        Insert: {
          event_key: string;
          kind: Database["public"]["Enums"]["ledger_kind"];
          order_id?: string | null;
          creator_id?: string | null;
          currency?: Database["public"]["Enums"]["currency_code"];
          memo?: string;
          provider_ref?: string | null;
          created_by?: string | null;
          created_at?: string;
        };
        Update: {
          id?: number;
          event_key?: string;
          kind?: Database["public"]["Enums"]["ledger_kind"];
          order_id?: string | null;
          creator_id?: string | null;
          currency?: Database["public"]["Enums"]["currency_code"];
          memo?: string;
          provider_ref?: string | null;
          created_by?: string | null;
          created_at?: string;
        };
        Relationships: [];
      };
      ledger_lines: {
        Row: {
          id: number;
          entry_id: number;
          account: Database["public"]["Enums"]["ledger_account"];
          creator_id: string | null;
          debit_cents: number;
          credit_cents: number;
        };
        Insert: {
          entry_id: number;
          account: Database["public"]["Enums"]["ledger_account"];
          creator_id?: string | null;
          debit_cents?: number;
          credit_cents?: number;
        };
        Update: {
          id?: number;
          entry_id?: number;
          account?: Database["public"]["Enums"]["ledger_account"];
          creator_id?: string | null;
          debit_cents?: number;
          credit_cents?: number;
        };
        Relationships: [];
      };
      package_uploads: {
        Row: {
          id: string;
          artifact_id: string | null;
          creator_id: string;
          file_name: string;
          file_size: number;
          sha256: string;
          path: string;
          new_version: string | null;
          changelog_md: string | null;
          instructions_md: string | null;
          status: string;
          attempts: number;
          locked_until: string | null;
          next_attempt_at: string | null;
          last_error: string | null;
          rejection_stage: string | null;
          findings: Json;
          version_id: string | null;
          package_sha256: string | null;
          created_at: string;
          finished_at: string | null;
          purged_at: string | null;
        };
        Insert: {
          id?: string;
          artifact_id?: string | null;
          creator_id: string;
          file_name: string;
          file_size: number;
          sha256: string;
          path: string;
          new_version?: string | null;
          changelog_md?: string | null;
          instructions_md?: string | null;
          status?: string;
          attempts?: number;
          locked_until?: string | null;
          next_attempt_at?: string | null;
          last_error?: string | null;
          rejection_stage?: string | null;
          findings?: Json;
          version_id?: string | null;
          package_sha256?: string | null;
          created_at?: string;
          finished_at?: string | null;
          purged_at?: string | null;
        };
        Update: {
          id?: string;
          artifact_id?: string | null;
          creator_id?: string;
          file_name?: string;
          file_size?: number;
          sha256?: string;
          path?: string;
          new_version?: string | null;
          changelog_md?: string | null;
          instructions_md?: string | null;
          status?: string;
          attempts?: number;
          locked_until?: string | null;
          next_attempt_at?: string | null;
          last_error?: string | null;
          rejection_stage?: string | null;
          findings?: Json;
          version_id?: string | null;
          package_sha256?: string | null;
          created_at?: string;
          finished_at?: string | null;
          purged_at?: string | null;
        };
        Relationships: [];
      };
      orders: {
        Row: {
          amount_cents: number;
          artifact_id: string;
          buyer_id: string;
          created_at: string;
          currency: Database["public"]["Enums"]["currency_code"];
          id: string;
          platform_fee_bps: number;
          platform_fee_cents: number;
          status: Database["public"]["Enums"]["order_status"];
          stripe_checkout_session_id: string | null;
          stripe_payment_intent_id: string | null;
          tax_cents: number;
          withdrawal_waiver_accepted_at: string | null;
          quote_id: string | null;
          version_id: string | null;
          license: Database["public"]["Enums"]["license_type"] | null;
          terms_version: string | null;
          refunds_version: string | null;
          consented_at: string | null;
          stripe_checkout_url: string | null;
          checkout_expires_at: string | null;
          status_changed_at: string;
          refunded_cents: number;
          dispute_due_by: string | null;
          order_transfer_reversal: number | null;
        };
        ComputedFields: "order_transfer_reversal";
        Insert: {
          amount_cents: number;
          artifact_id: string;
          buyer_id: string;
          created_at?: string;
          currency?: Database["public"]["Enums"]["currency_code"];
          id?: string;
          platform_fee_bps?: number;
          platform_fee_cents?: number;
          status?: Database["public"]["Enums"]["order_status"];
          stripe_checkout_session_id?: string | null;
          stripe_payment_intent_id?: string | null;
          tax_cents?: number;
          withdrawal_waiver_accepted_at?: string | null;
          quote_id?: string | null;
          version_id?: string | null;
          license?: Database["public"]["Enums"]["license_type"] | null;
          terms_version?: string | null;
          refunds_version?: string | null;
          consented_at?: string | null;
          stripe_checkout_url?: string | null;
          checkout_expires_at?: string | null;
          status_changed_at?: string;
          refunded_cents?: number;
          dispute_due_by?: string | null;
        };
        Update: {
          amount_cents?: number;
          artifact_id?: string;
          buyer_id?: string;
          created_at?: string;
          currency?: Database["public"]["Enums"]["currency_code"];
          id?: string;
          platform_fee_bps?: number;
          platform_fee_cents?: number;
          status?: Database["public"]["Enums"]["order_status"];
          stripe_checkout_session_id?: string | null;
          stripe_payment_intent_id?: string | null;
          tax_cents?: number;
          withdrawal_waiver_accepted_at?: string | null;
          quote_id?: string | null;
          version_id?: string | null;
          license?: Database["public"]["Enums"]["license_type"] | null;
          terms_version?: string | null;
          refunds_version?: string | null;
          consented_at?: string | null;
          stripe_checkout_url?: string | null;
          checkout_expires_at?: string | null;
          status_changed_at?: string;
          refunded_cents?: number;
          dispute_due_by?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "orders_artifact_id_fkey";
            columns: ["artifact_id"];
            isOneToOne: false;
            referencedRelation: "artifacts";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "orders_buyer_id_fkey";
            columns: ["buyer_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      install_reports: {
        Row: {
          artifact_id: string;
          created_at: string;
          result: Database["public"]["Enums"]["install_result"];
          updated_at: string;
          user_id: string;
          version_id: string;
        };
        ComputedFields: never;
        Insert: {
          artifact_id: string;
          created_at?: string;
          result: Database["public"]["Enums"]["install_result"];
          updated_at?: string;
          user_id: string;
          version_id: string;
        };
        Update: {
          artifact_id?: string;
          created_at?: string;
          result?: Database["public"]["Enums"]["install_result"];
          updated_at?: string;
          user_id?: string;
          version_id?: string;
        };
        Relationships: [];
      };
      platform_settings: {
        Row: {
          sales_paused: boolean;
          pilot_only: boolean;
          staff_mfa_required: boolean;
          compat_max_age_days: number;
          compat_required_for_sale: boolean;
          default_fee_bps: number;
          founding_creator_limit: number;
          founding_fee_bps: number;
          founding_period_days: number;
          founding_until: string | null;
          id: boolean;
          updated_at: string;
          updates_window_days: number | null;
        };
        ComputedFields: never;
        Insert: {
          sales_paused?: boolean;
          pilot_only?: boolean;
          staff_mfa_required?: boolean;
          compat_max_age_days?: number;
          compat_required_for_sale?: boolean;
          default_fee_bps?: number;
          founding_creator_limit?: number;
          founding_fee_bps?: number;
          founding_period_days?: number;
          founding_until?: string | null;
          id?: boolean;
          updated_at?: string;
          updates_window_days?: number | null;
        };
        Update: {
          sales_paused?: boolean;
          pilot_only?: boolean;
          staff_mfa_required?: boolean;
          compat_max_age_days?: number;
          compat_required_for_sale?: boolean;
          default_fee_bps?: number;
          founding_creator_limit?: number;
          founding_fee_bps?: number;
          founding_period_days?: number;
          founding_until?: string | null;
          id?: boolean;
          updated_at?: string;
          updates_window_days?: number | null;
        };
        Relationships: [];
      };
      profiles: {
        Row: {
          avatar_url: string | null;
          bio: string | null;
          closed_at: string | null;
          blocked_at: string | null;
          charges_enabled: boolean;
          country: string | null;
          created_at: string;
          creator_agreement_at: string | null;
          creator_since: string | null;
          custom_fee_bps: number | null;
          display_name: string | null;
          id: string;
          is_founding_creator: boolean;
          locale: string;
          payouts_enabled: boolean;
          referred_by: string | null;
          role: Database["public"]["Enums"]["user_role"];
          social_links: NonNullable<Json>;
          stripe_account_id: string | null;
          suspension_reason: string | null;
          updated_at: string;
          username: string;
          website: string | null;
        };
        ComputedFields: never;
        Insert: {
          avatar_url?: string | null;
          bio?: string | null;
          closed_at?: string | null;
          blocked_at?: string | null;
          charges_enabled?: boolean;
          country?: string | null;
          created_at?: string;
          creator_agreement_at?: string | null;
          creator_since?: string | null;
          custom_fee_bps?: number | null;
          display_name?: string | null;
          id: string;
          is_founding_creator?: boolean;
          locale?: string;
          payouts_enabled?: boolean;
          referred_by?: string | null;
          role?: Database["public"]["Enums"]["user_role"];
          social_links?: NonNullable<Json>;
          stripe_account_id?: string | null;
          suspension_reason?: string | null;
          updated_at?: string;
          username: string;
          website?: string | null;
        };
        Update: {
          avatar_url?: string | null;
          bio?: string | null;
          closed_at?: string | null;
          blocked_at?: string | null;
          charges_enabled?: boolean;
          country?: string | null;
          created_at?: string;
          creator_agreement_at?: string | null;
          creator_since?: string | null;
          custom_fee_bps?: number | null;
          display_name?: string | null;
          id?: string;
          is_founding_creator?: boolean;
          locale?: string;
          payouts_enabled?: boolean;
          referred_by?: string | null;
          role?: Database["public"]["Enums"]["user_role"];
          social_links?: NonNullable<Json>;
          stripe_account_id?: string | null;
          suspension_reason?: string | null;
          updated_at?: string;
          username?: string;
          website?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "profiles_referred_by_fkey";
            columns: ["referred_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      refund_operations: {
        Row: {
          id: string;
          order_id: string;
          request_id: string | null;
          amount_cents: number;
          creator_share_cents: number | null;
          status: Database["public"]["Enums"]["refund_operation_status"];
          stripe_refund_id: string | null;
          recovered_cents: number | null;
          attempts: number;
          created_at: string;
          updated_at: string;
        };
        Insert: never;
        Update: never;
        Relationships: [];
      };
      refund_requests: {
        Row: {
          id: string;
          order_id: string;
          buyer_id: string;
          ticket_id: string | null;
          reason: Database["public"]["Enums"]["refund_reason"];
          description: string;
          consent_given: boolean;
          within_withdrawal_period: boolean;
          status: Database["public"]["Enums"]["refund_request_status"];
          remedy: Database["public"]["Enums"]["refund_remedy"] | null;
          amount_cents: number | null;
          decision_reason: string | null;
          decided_by: string | null;
          decided_at: string | null;
          stripe_refund_id: string | null;
          created_at: string;
          due_at: string;
          updated_at: string;
        };
        Insert: never;
        Update: never;
        Relationships: [];
      };
      reports: {
        Row: {
          artifact_id: string;
          created_at: string;
          details: string | null;
          id: string;
          reason: string;
          reporter_id: string | null;
          resolved_by: string | null;
          status: Database["public"]["Enums"]["report_status"];
          contact_email: string | null;
          decided_at: string | null;
          decision: string | null;
          evidence_url: string | null;
          number: number;
          suspended: boolean;
          urgent: boolean;
          version_id: string | null;
          version_label: string | null;
          version_sha256: string | null;
        };
        ComputedFields: never;
        Insert: {
          artifact_id: string;
          created_at?: string;
          details?: string | null;
          id?: string;
          reason: string;
          reporter_id?: string | null;
          resolved_by?: string | null;
          status?: Database["public"]["Enums"]["report_status"];
          contact_email?: string | null;
          decided_at?: string | null;
          decision?: string | null;
          evidence_url?: string | null;
          number?: number;
          suspended?: boolean;
          urgent?: boolean;
          version_id?: string | null;
          version_label?: string | null;
          version_sha256?: string | null;
        };
        Update: {
          artifact_id?: string;
          created_at?: string;
          details?: string | null;
          id?: string;
          reason?: string;
          reporter_id?: string | null;
          resolved_by?: string | null;
          status?: Database["public"]["Enums"]["report_status"];
          contact_email?: string | null;
          decided_at?: string | null;
          decision?: string | null;
          evidence_url?: string | null;
          number?: number;
          suspended?: boolean;
          urgent?: boolean;
          version_id?: string | null;
          version_label?: string | null;
          version_sha256?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "reports_artifact_id_fkey";
            columns: ["artifact_id"];
            isOneToOne: false;
            referencedRelation: "artifacts";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "reports_reporter_id_fkey";
            columns: ["reporter_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "reports_resolved_by_fkey";
            columns: ["resolved_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      reviews: {
        Row: {
          artifact_id: string;
          body: string | null;
          buyer_id: string;
          created_at: string;
          creator_reply: string | null;
          creator_reply_at: string | null;
          id: string;
          rating: number;
          updated_at: string | null;
        };
        ComputedFields: never;
        Insert: {
          artifact_id: string;
          body?: string | null;
          buyer_id: string;
          created_at?: string;
          creator_reply?: string | null;
          creator_reply_at?: string | null;
          id?: string;
          rating: number;
          updated_at?: string | null;
        };
        Update: {
          artifact_id?: string;
          body?: string | null;
          buyer_id?: string;
          created_at?: string;
          creator_reply?: string | null;
          creator_reply_at?: string | null;
          id?: string;
          rating?: number;
          updated_at?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "reviews_artifact_id_fkey";
            columns: ["artifact_id"];
            isOneToOne: false;
            referencedRelation: "artifacts";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "reviews_buyer_id_fkey";
            columns: ["buyer_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      stripe_events: {
        Row: {
          id: string;
          processed_at: string;
          type: string;
        };
        ComputedFields: never;
        Insert: {
          id: string;
          processed_at?: string;
          type: string;
        };
        Update: {
          id?: string;
          processed_at?: string;
          type?: string;
        };
        Relationships: [];
      };
      version_alerts: {
        Row: {
          artifact_id: string;
          created_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          artifact_id: string;
          created_at?: string;
          user_id: string;
        };
        Update: {
          artifact_id?: string;
          created_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "version_alerts_artifact_id_fkey";
            columns: ["artifact_id"];
            isOneToOne: false;
            referencedRelation: "artifacts";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "version_alerts_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      waitlist: {
        Row: {
          created_at: string;
          email: string;
          role_interest: string | null;
          source: string | null;
          utm: NonNullable<Json>;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          email: string;
          role_interest?: string | null;
          source?: string | null;
          utm?: NonNullable<Json>;
        };
        Update: {
          created_at?: string;
          email?: string;
          role_interest?: string | null;
          source?: string | null;
          utm?: NonNullable<Json>;
        };
        Relationships: [];
      };
      waitlist_survey: {
        Row: {
          categories: string[];
          comment: string | null;
          created_at: string;
          id: number;
          price_band: string;
          role_interest: string;
          source: string | null;
        };
        ComputedFields: never;
        Insert: {
          categories?: string[];
          comment?: string | null;
          created_at?: string;
          id?: never;
          price_band: string;
          role_interest: string;
          source?: string | null;
        };
        Update: {
          categories?: string[];
          comment?: string | null;
          created_at?: string;
          id?: never;
          price_band?: string;
          role_interest?: string;
          source?: string | null;
        };
        Relationships: [];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      accept_creator_agreement: {
        Args: Record<PropertyKey, never>;
        Returns: {
          avatar_url: string | null;
          bio: string | null;
          blocked_at: string | null;
          charges_enabled: boolean;
          country: string | null;
          created_at: string;
          creator_agreement_at: string | null;
          creator_since: string | null;
          custom_fee_bps: number | null;
          display_name: string | null;
          id: string;
          is_founding_creator: boolean;
          payouts_enabled: boolean;
          referred_by: string | null;
          role: Database["public"]["Enums"]["user_role"];
          social_links: NonNullable<Json>;
          stripe_account_id: string | null;
          updated_at: string;
          username: string;
          website: string | null;
        };
        SetofOptions: {
          from: "*";
          to: "profiles";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      admin_delete_category: { Args: { target: number }; Returns: undefined };
      admin_list_orders: {
        Args: { max_count?: number; search?: string };
        Returns: {
          amount_cents: number;
          artifact_slug: string;
          artifact_title: string;
          buyer_email: string;
          buyer_username: string;
          created_at: string;
          currency: Database["public"]["Enums"]["currency_code"];
          has_payment: boolean;
          id: string;
          platform_fee_cents: number;
          status: Database["public"]["Enums"]["order_status"];
          tax_cents: number;
        }[];
      };
      admin_list_users: {
        Args: { max_count?: number; search?: string };
        Returns: {
          artifact_count: number;
          blocked_at: string;
          closed_at: string;
          created_at: string;
          creator_agreement_at: string;
          creator_since: string;
          custom_fee_bps: number;
          display_name: string;
          id: string;
          is_founding_creator: boolean;
          role: Database["public"]["Enums"]["user_role"];
          suspension_reason: string;
          username: string;
        }[];
      };
      admin_refund_order: {
        Args: { reason: string; target: string };
        Returns: {
          amount_cents: number;
          currency: Database["public"]["Enums"]["currency_code"];
          payment_intent: string;
        }[];
      };
      admin_decide_report: {
        Args: {
          target: string;
          new_status: Database["public"]["Enums"]["report_status"];
          note?: string | null;
          suspend?: boolean;
        };
        Returns: Database["public"]["Tables"]["reports"]["Row"];
      };
      admin_lift_suspension: {
        Args: { target: string; reason: string };
        Returns: undefined;
      };
      submit_report: {
        Args: {
          artifact: string;
          why: string;
          msg: string;
          evidence?: string | null;
        };
        Returns: { id: string; number: number }[];
      };
      submit_public_report: {
        Args: {
          email: string;
          artifact: string;
          why: string;
          msg: string;
          evidence?: string | null;
        };
        Returns: { id: string; number: number }[];
      };
      my_reports: {
        Args: Record<PropertyKey, never>;
        Returns: {
          id: string;
          number: number;
          artifact_title: string | null;
          reason: string;
          status: Database["public"]["Enums"]["report_status"];
          decision: string | null;
          created_at: string;
          decided_at: string | null;
        }[];
      };
      report_notify_target: {
        Args: { target: string };
        Returns: {
          number: number;
          status: Database["public"]["Enums"]["report_status"];
          reason: string;
          decision: string | null;
          suspended: boolean;
          artifact_title: string;
          reporter_email: string | null;
          creator_email: string | null;
        }[];
      };
      admin_resolve_report: {
        Args: {
          new_status: Database["public"]["Enums"]["report_status"];
          target: string;
        };
        Returns: undefined;
      };
      admin_save_category: {
        Args: {
          new_icon: string;
          new_name_en: string;
          new_name_es: string;
          new_slug: string;
          new_sort_order: number;
          target: number;
        };
        Returns: number;
      };
      admin_review_artifact: {
        Args: { approve: boolean; reason?: string; target: string };
        Returns: {
          category_id: number | null;
          claude_share_url: string | null;
          cover_path: string | null;
          created_at: string;
          creator_id: string;
          currency: Database["public"]["Enums"]["currency_code"];
          demo_path: string | null;
          description_md: string | null;
          featured: boolean;
          id: string;
          license_type: Database["public"]["Enums"]["license_type"];
          price_cents: number;
          published_at: string | null;
          rating_avg: number;
          rating_count: number;
          rejection_reason: string | null;
          requirements_md: string | null;
          sales_count: number;
          search_vector: unknown;
          slug: string;
          status: Database["public"]["Enums"]["artifact_status"];
          tagline: string | null;
          tags: string[];
          title: string;
          updated_at: string;
          suspended_at: string | null;
          suspension_reason: string | null;
        };
        SetofOptions: {
          from: "*";
          to: "artifacts";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      admin_move_version: {
        Args: {
          reason: string;
          target: string;
          to_status: Database["public"]["Enums"]["review_status"];
        };
        Returns: Database["public"]["Tables"]["artifact_versions"]["Row"];
      };
      admin_review_version: {
        Args: { approve: boolean; reason?: string; target: string };
        Returns: {
          artifact_id: string;
          changelog_md: string | null;
          created_at: string;
          file_path: string;
          file_size: number;
          id: string;
          instructions_md: string | null;
          is_current: boolean;
          manifest_json: Json | null;
          prompt_md: string | null;
          rejection_reason: string | null;
          review_status: Database["public"]["Enums"]["review_status"];
          reviewed_at: string | null;
          sha256: string;
          tests_md: string | null;
          version: string;
        };
        SetofOptions: {
          from: "*";
          to: "artifact_versions";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      admin_set_featured: {
        Args: { target: string; value: boolean };
        Returns: undefined;
      };
      admin_set_suspension: {
        Args: { reason?: string; suspended: boolean; target: string };
        Returns: undefined;
      };
      admin_update_settings: {
        Args: { default_fee: number; founding_fee: number };
        Returns: undefined;
      };
      admin_update_user: {
        Args: { blocked: boolean; fee_bps: number; target: string };
        Returns: undefined;
      };
      create_package_upload: {
        Args: {
          changelog_md?: string;
          file_name: string;
          file_size: number;
          instructions_md?: string;
          new_version?: string;
          sha256: string;
          target: string;
        };
        Returns: { upload_id: string; upload_path: string }[];
      };
      finalize_package_upload: {
        Args: { upload: string };
        Returns: string;
      };
      claim_package_upload: {
        Args: { upload?: string };
        Returns: Json;
      };
      complete_package_upload: {
        Args: {
          attempt: number;
          file_path: string;
          file_size: number;
          findings: Json;
          manifest: Json;
          package_sha256: string;
          prompt_md: string;
          tests_md: string;
          upload: string;
          version: string;
        };
        Returns: string[] | null;
      };
      reject_package_upload: {
        Args: {
          actual_sha256: string;
          actual_size: number;
          attempt: number;
          findings: Json;
          stage: string;
          upload: string;
        };
        Returns: boolean;
      };
      retry_package_upload: {
        Args: { attempt: number; error: string; upload: string };
        Returns: string | null;
      };
      package_uploads_to_purge: {
        Args: never;
        Returns: { id: string; path: string }[];
      };
      package_uploads_purged: {
        Args: { ids: string[] };
        Returns: undefined;
      };
      package_rejections_for: {
        Args: { target: string };
        Returns: {
          created_at: string;
          file_name: string;
          file_size: number;
          findings: Json;
          id: number;
          sha256: string;
          stage: string;
        }[];
      };
      version_private_fields: {
        Args: { artifacts: string[] };
        Returns: {
          file_path: string;
          id: string;
          instructions_md: string | null;
          manifest_json: Json | null;
          prompt_md: string | null;
          tests_md: string | null;
        }[];
      };
      version_compatibility: {
        Args: { target: string };
        Returns: {
          client: string;
          import_mode: string;
          notes: string | null;
          plan: string;
          state: string;
          target_id: number;
          tested_at: string | null;
        }[];
      };
      admin_save_compat_target: {
        Args: {
          active: boolean;
          client: string;
          import_mode: string;
          plan: string;
          sort_order: number;
          target: number | null;
        };
        Returns: Database["public"]["Tables"]["compatibility_targets"]["Row"];
      };
      admin_record_compat_test: {
        Args: {
          evidence_url?: string;
          minutes?: number;
          notes?: string;
          result: Database["public"]["Enums"]["compat_result"];
          target: string;
          target_combo: number;
        };
        Returns: Database["public"]["Tables"]["compatibility_tests"]["Row"];
      };
      admin_update_compat_settings: {
        Args: { max_age_days: number; required_for_sale: boolean };
        Returns: undefined;
      };
      admin_update_library_settings: {
        Args: { window_days: number | null };
        Returns: undefined;
      };
      artifact_has_valid_compat: { Args: { target: string }; Returns: boolean };
      artifact_purchasable: { Args: { target: string }; Returns: boolean };
      audit: {
        Args: {
          action: string;
          entity: string;
          entity_id: string;
          metadata?: Json;
        };
        Returns: undefined;
      };
      become_creator: {
        Args: Record<PropertyKey, never>;
        Returns: {
          avatar_url: string | null;
          bio: string | null;
          blocked_at: string | null;
          charges_enabled: boolean;
          country: string | null;
          created_at: string;
          creator_agreement_at: string | null;
          creator_since: string | null;
          custom_fee_bps: number | null;
          display_name: string | null;
          id: string;
          is_founding_creator: boolean;
          payouts_enabled: boolean;
          referred_by: string | null;
          role: Database["public"]["Enums"]["user_role"];
          social_links: NonNullable<Json>;
          stripe_account_id: string | null;
          updated_at: string;
          username: string;
          website: string | null;
        };
        SetofOptions: {
          from: "*";
          to: "profiles";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      can_publish: { Args: Record<PropertyKey, never>; Returns: boolean };
      can_view_artifact: { Args: { target: string }; Returns: boolean };
      catalog_tsquery: { Args: { raw: string }; Returns: unknown };
      claim_free_artifact: {
        Args: { target: string };
        Returns: {
          artifact_id: string;
          buyer_id: string;
          granted_at: string;
          order_id: string | null;
        };
        SetofOptions: {
          from: "*";
          to: "entitlements";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      claim_welcome_email: { Args: { target: string }; Returns: boolean };
      admin_decide_adjustment: {
        Args: { target: string; approve: boolean };
        Returns: undefined;
      };
      admin_ledger_balances: {
        Args: never;
        Returns: {
          account: Database["public"]["Enums"]["ledger_account"];
          currency: Database["public"]["Enums"]["currency_code"];
          balance_cents: number;
        }[];
      };
      admin_ledger_entries: {
        Args: { max_count?: number };
        Returns: {
          id: number;
          created_at: string;
          kind: Database["public"]["Enums"]["ledger_kind"];
          event_key: string;
          memo: string;
          order_id: string | null;
          creator_username: string | null;
          currency: Database["public"]["Enums"]["currency_code"];
          amount_cents: number;
        }[];
      };
      admin_list_adjustments: {
        Args: never;
        Returns: {
          id: string;
          creator_username: string;
          amount_cents: number;
          reason: string;
          requested_by: string;
          requested_at: string;
          decided_by: string | null;
          approved: boolean | null;
          mine: boolean;
        }[];
      };
      admin_request_adjustment: {
        Args: {
          creator: string;
          amount: number;
          reason: string;
          target_order?: string;
        };
        Returns: string;
      };
      reconciliation_start: {
        Args: { since: string };
        Returns: string;
      };
      reconciliation_stuck_orders: {
        Args: { max_count?: number };
        Returns: {
          id: string;
          status: Database["public"]["Enums"]["order_status"];
          session_id: string | null;
          status_changed_at: string;
        }[];
      };
      reconciliation_refs: {
        Args: { since: string };
        Returns: string[];
      };
      reconciliation_orders: {
        Args: { refs: string[] };
        Returns: {
          order_id: string;
          payment_intent: string;
          status: Database["public"]["Enums"]["order_status"];
          amount_cents: number;
          currency: Database["public"]["Enums"]["currency_code"];
          refunded_cents: number;
          status_changed_at: string;
          ledger_sale_cents: number;
          ledger_refund_cents: number;
          ledger_transfer_cents: number;
          ledger_disputes: string[];
        }[];
      };
      reconciliation_finish: {
        Args: {
          run: string;
          findings: Json;
          checked_refs: string[];
          recovered_count?: number;
          failure?: string;
        };
        Returns: number;
      };
      admin_reconciliation: {
        Args: { only_active?: boolean };
        Returns: {
          id: string;
          kind: string;
          status: Database["public"]["Enums"]["reconciliation_status"];
          order_id: string | null;
          provider_ref: string;
          expected_cents: number | null;
          actual_cents: number | null;
          detail: string;
          first_seen_at: string;
          last_seen_at: string;
          assigned_to: string | null;
          assigned_to_me: boolean;
          resolved_at: string | null;
          closed_by: string | null;
          resolution: string | null;
        }[];
      };
      admin_reconciliation_runs: {
        Args: { max_count?: number };
        Returns: {
          id: string;
          started_at: string;
          finished_at: string | null;
          window_start: string;
          checked: number;
          recovered: number;
          found_count: number;
          error: string | null;
        }[];
      };
      admin_assign_reconciliation: {
        Args: { target: string };
        Returns: undefined;
      };
      admin_close_reconciliation: {
        Args: { target: string; evidence: string };
        Returns: undefined;
      };
      admin_ledger_periods: {
        Args: Record<PropertyKey, never>;
        Returns: {
          period: string;
          closed_at: string;
          closed_by: string | null;
          entries: number;
          totals: Json;
        }[];
      };
      admin_next_ledger_period: {
        Args: Record<PropertyKey, never>;
        Returns: { period: string; entries: number; blockers: string[] }[];
      };
      admin_close_ledger_period: {
        Args: { target: string };
        Returns: undefined;
      };
      dispute_facts: {
        Args: { dispute: string };
        Returns: Json;
      };
      dispute_case_open: {
        Args: {
          dispute: string;
          payment_intent: string;
          amount: number;
          due_by?: string;
        };
        Returns: boolean;
      };
      dispute_case_prepared: {
        Args: { dispute: string; failure?: string };
        Returns: undefined;
      };
      dispute_case_closed: {
        Args: { dispute: string; won: boolean };
        Returns: undefined;
      };
      admin_disputes: {
        Args: { only_active?: boolean };
        Returns: {
          dispute_id: string;
          order_id: string;
          status: string;
          amount_cents: number;
          currency: Database["public"]["Enums"]["currency_code"];
          due_by: string | null;
          prepared_at: string | null;
          submitted_at: string | null;
          submitted_by: string | null;
          error: string | null;
          created_at: string;
          facts: Json;
        }[];
      };
      admin_dispute_to_submit: {
        Args: { dispute: string };
        Returns: Json;
      };
      admin_dispute_submitted: {
        Args: { dispute: string };
        Returns: undefined;
      };
      email_locales: {
        Args: { emails: string[] };
        Returns: { email: string; locale: string }[];
      };
      my_appeal: {
        Args: { target: string };
        Returns: {
          number: number;
          artifact_title: string | null;
          status: Database["public"]["Enums"]["report_status"];
          decision: string | null;
          decided_at: string | null;
          suspended: boolean;
          can_appeal: boolean;
          role: string | null;
          appeal_status: Database["public"]["Enums"]["appeal_status"] | null;
          appeal_decision: string | null;
          appeal_due_at: string | null;
        }[];
      };
      appeal_report: {
        Args: { target: string; msg: string };
        Returns: string;
      };
      admin_report_appeals: {
        Args: never;
        Returns: {
          id: string;
          report_id: string;
          report_number: number;
          artifact_title: string | null;
          appellant_role: string;
          message: string;
          report_reason: string;
          report_decision: string | null;
          suspended: boolean;
          status: Database["public"]["Enums"]["appeal_status"];
          created_at: string;
          due_at: string;
        }[];
      };
      admin_decide_appeal: {
        Args: { target: string; overturn: boolean; note: string };
        Returns: undefined;
      };
      appeal_notify_target: {
        Args: { target: string };
        Returns: {
          report_id: string;
          number: number;
          artifact_title: string | null;
          status: Database["public"]["Enums"]["appeal_status"];
          decision: string | null;
          role: string;
          email: string | null;
        }[];
      };
      report_affected_buyers: {
        Args: { target: string };
        Returns: {
          user_id: string;
          email: string;
          order_id: string | null;
          artifact_title: string;
          reason: string;
        }[];
      };
      request_refund: {
        Args: {
          target: string;
          why: Database["public"]["Enums"]["refund_reason"];
          details: string;
        };
        Returns: {
          request_id: string;
          ticket_id: string;
          ticket_number: number;
        }[];
      };
      my_refund_requests: {
        Args: { target: string };
        Returns: {
          id: string;
          reason: Database["public"]["Enums"]["refund_reason"];
          status: Database["public"]["Enums"]["refund_request_status"];
          remedy: Database["public"]["Enums"]["refund_remedy"] | null;
          amount_cents: number | null;
          decision_reason: string | null;
          ticket_id: string | null;
          created_at: string;
          decided_at: string | null;
        }[];
      };
      admin_refund_requests: {
        Args: { only_open?: boolean };
        Returns: {
          id: string;
          order_id: string;
          buyer_username: string;
          artifact_title: string;
          reason: Database["public"]["Enums"]["refund_reason"];
          description: string;
          consent_given: boolean;
          within_withdrawal_period: boolean;
          status: Database["public"]["Enums"]["refund_request_status"];
          remedy: Database["public"]["Enums"]["refund_remedy"] | null;
          amount_cents: number | null;
          refundable_cents: number;
          currency: Database["public"]["Enums"]["currency_code"];
          order_amount_cents: number;
          ticket_id: string | null;
          ticket_number: number | null;
          created_at: string;
          due_at: string;
        }[];
      };
      admin_decide_refund: {
        Args: {
          target: string;
          choice: Database["public"]["Enums"]["refund_remedy"];
          amount?: number;
          note?: string;
        };
        Returns: {
          payment_intent: string;
          refund_cents: number;
          creator_share_cents: number;
          currency: Database["public"]["Enums"]["currency_code"];
          order_id: string;
        }[];
      };
      artifact_private_fields: {
        Args: { artifacts: string[] };
        Returns: {
          id: string;
          claude_share_url: string | null;
          rejection_reason: string | null;
        }[];
      };
      free_share_link: {
        Args: { target: string };
        Returns: string | null;
      };
      my_sales: {
        Args: { since: string };
        Returns: {
          id: string;
          artifact_id: string;
          artifact_title: string;
          amount_cents: number;
          tax_cents: number;
          platform_fee_cents: number;
          refunded_cents: number;
          currency: Database["public"]["Enums"]["currency_code"];
          status: Database["public"]["Enums"]["order_status"];
          created_at: string;
        }[];
      };
      storage_file_deletable: {
        Args: { bucket: string; object_name: string };
        Returns: boolean;
      };
      refund_operation_open: {
        Args: {
          target_order: string;
          target_request: string | null;
          amount: number;
          share: number | null;
        };
        Returns: Database["public"]["Tables"]["refund_operations"]["Row"];
      };
      refund_operation_sent: {
        Args: { target: string; refund: string };
        Returns: undefined;
      };
      refund_operation_rejected: {
        Args: { target: string };
        Returns: undefined;
      };
      refund_operation_done: {
        Args: { target: string; cents: number };
        Returns: undefined;
      };
      refund_operation_failed: {
        Args: { target: string };
        Returns: undefined;
      };
      refund_operations_open: {
        Args: never;
        Returns: {
          id: string;
          order_id: string;
          request_id: string | null;
          amount_cents: number;
          creator_share_cents: number | null;
          status: Database["public"]["Enums"]["refund_operation_status"];
          stripe_refund_id: string | null;
          payment_intent: string;
        }[];
      };
      admin_refund_operations: {
        Args: never;
        Returns: {
          id: string;
          order_id: string;
          artifact_title: string;
          amount_cents: number;
          currency: Database["public"]["Enums"]["currency_code"];
          status: Database["public"]["Enums"]["refund_operation_status"];
          attempts: number;
          created_at: string;
        }[];
      };
      admin_refund_operation_retry: {
        Args: { target: string };
        Returns: {
          id: string;
          order_id: string;
          request_id: string | null;
          amount_cents: number;
          creator_share_cents: number | null;
          status: Database["public"]["Enums"]["refund_operation_status"];
          stripe_refund_id: string | null;
          payment_intent: string;
        }[];
      };
      refund_request_sent: {
        Args: { target: string; refund: string; ok: boolean };
        Returns: undefined;
      };
      dispute_recovery: {
        Args: { dispute: string };
        Returns: { order_id: string; cents: number }[];
      };
      ledger_dispute_reversed: {
        Args: { dispute: string; cents: number };
        Returns: boolean;
      };
      ledger_transfer_reversed: {
        Args: { target: string; cents: number; ref: string };
        Returns: boolean;
      };
      my_ledger_summary: {
        Args: never;
        Returns: {
          sales_net_cents: number;
          transferred_cents: number;
          recovered_cents: number;
          refunded_cents: number;
          adjustments_cents: number;
          balance_cents: number;
        }[];
      };
      stripe_dispute_closed: {
        Args: { payment_intent: string; dispute: string; won: boolean };
        Returns: boolean;
      };
      stripe_dispute_opened: {
        Args: {
          payment_intent: string;
          dispute: string;
          amount: number;
          due_by?: string;
        };
        Returns: boolean;
      };
      attach_checkout_session: {
        Args: {
          target: string;
          session_id: string;
          url: string;
          expires: string;
        };
        Returns: undefined;
      };
      create_checkout_order: {
        Args: {
          buyer: string;
          quote: string;
          waiver_accepted: boolean;
          terms: string;
          refunds: string;
        };
        Returns: {
          amount_cents: number;
          currency: Database["public"]["Enums"]["currency_code"];
          destination: string;
          fee_cents: number;
          order_id: string;
          slug: string;
          tagline: string;
          title: string;
          checkout_url: string | null;
          checkout_expires_at: string | null;
        }[];
      };
      create_checkout_quote: {
        Args: { buyer: string; target: string };
        Returns: {
          quote_id: string;
          amount_cents: number;
          currency: Database["public"]["Enums"]["currency_code"];
          license: Database["public"]["Enums"]["license_type"];
          version: string | null;
          expires_at: string;
          open_order_id: string | null;
        }[];
      };
      creator_fee_bps: { Args: { creator: string }; Returns: number };
      featured_creators: {
        Args: { max_count?: number };
        Returns: {
          artifact_count: number;
          avatar_url: string;
          bio: string;
          display_name: string;
          is_founding_creator: boolean;
          sales_total: number;
          username: string;
        }[];
      };
      has_entitlement: { Args: { target: string }; Returns: boolean };
      install_stats: {
        Args: { target: string };
        Returns: {
          downloaders: number;
          installed: number;
          needs_help: number;
          version: string;
        }[];
      };
      open_ticket: {
        Args: {
          cat: Database["public"]["Enums"]["ticket_category"];
          subj: string;
          msg: string;
          artifact?: string | null;
          version?: string | null;
          ord?: string | null;
        };
        Returns: { id: string; number: number }[];
      };
      open_contact_ticket: {
        Args: {
          email: string;
          cat: Database["public"]["Enums"]["ticket_category"];
          subj: string;
          msg: string;
        };
        Returns: { id: string; number: number }[];
      };
      my_tickets: {
        Args: Record<PropertyKey, never>;
        Returns: {
          id: string;
          number: number;
          subject: string;
          category: Database["public"]["Enums"]["ticket_category"];
          status: Database["public"]["Enums"]["ticket_status"];
          updated_at: string;
          artifact_title: string | null;
        }[];
      };
      creator_tickets: {
        Args: Record<PropertyKey, never>;
        Returns: {
          id: string;
          number: number;
          subject: string;
          category: Database["public"]["Enums"]["ticket_category"];
          status: Database["public"]["Enums"]["ticket_status"];
          creator_due_at: string | null;
          updated_at: string;
          artifact_title: string | null;
        }[];
      };
      admin_tickets: {
        Args: {
          only_status?: Database["public"]["Enums"]["ticket_status"] | null;
        };
        Returns: {
          id: string;
          number: number;
          subject: string;
          category: Database["public"]["Enums"]["ticket_category"];
          priority: Database["public"]["Enums"]["ticket_priority"];
          status: Database["public"]["Enums"]["ticket_status"];
          due_at: string;
          escalated_at: string | null;
          updated_at: string;
          artifact_title: string | null;
          assignee_name: string | null;
          overdue: boolean;
        }[];
      };
      ticket_detail: {
        Args: { target: string };
        Returns: {
          id: string;
          number: number;
          subject: string;
          category: Database["public"]["Enums"]["ticket_category"];
          priority: Database["public"]["Enums"]["ticket_priority"];
          status: Database["public"]["Enums"]["ticket_status"];
          viewer: Database["public"]["Enums"]["ticket_author"];
          requester_name: string | null;
          contact_email: string | null;
          artifact_id: string | null;
          artifact_title: string | null;
          artifact_slug: string | null;
          version: string | null;
          order_id: string | null;
          shared_with_creator: boolean;
          assignee_name: string | null;
          due_at: string | null;
          creator_due_at: string | null;
          escalated_at: string | null;
          created_at: string;
          closed_at: string | null;
          messages: Json;
        }[];
      };
      reply_ticket: {
        Args: { target: string; msg: string; internal_note?: boolean };
        Returns: undefined;
      };
      admin_update_ticket: {
        Args: {
          target: string;
          new_status: Database["public"]["Enums"]["ticket_status"];
          new_priority: Database["public"]["Enums"]["ticket_priority"];
          assign_to_me: boolean;
          share: boolean;
        };
        Returns: undefined;
      };
      escalate_overdue_tickets: {
        Args: Record<PropertyKey, never>;
        Returns: number;
      };
      ticket_notify_target: {
        Args: { target: string };
        Returns: {
          email: string | null;
          number: number;
          has_account: boolean;
          creator_email: string | null;
        }[];
      };
      my_purchase_gate: { Args: { paid: boolean }; Returns: string };
      my_creator_gate: { Args: Record<PropertyKey, never>; Returns: boolean };
      admin_set_sales_paused: {
        Args: { paused: boolean; reason: string };
        Returns: undefined;
      };
      admin_set_pilot_only: { Args: { enabled: boolean }; Returns: undefined };
      admin_invite_pilot: {
        Args: { emails: string[]; creators: boolean };
        Returns: number;
      };
      admin_remove_pilot_invite: {
        Args: { target: string };
        Returns: undefined;
      };
      admin_list_pilot_invites: {
        Args: Record<PropertyKey, never>;
        Returns: {
          email: string;
          as_creator: boolean;
          created_at: string;
          username: string | null;
          is_creator: boolean;
        }[];
      };
      admin_work_queues: {
        Args: Record<PropertyKey, never>;
        Returns: {
          queue: string;
          total: number;
          late: number;
          oldest: string | null;
        }[];
      };
      admin_finance_kpis: {
        Args: { month_count?: number };
        Returns: {
          month: string;
          gross_cents: number;
          refunded_cents: number;
          lost_disputes_cents: number;
          net_cents: number;
          vat_cents: number;
          fee_cents: number;
          sales: number;
          refunded_orders: number;
          disputes: number;
          checkouts: number;
          checkouts_paid: number;
          period_closed: boolean;
        }[];
      };
      admin_business_kpis: {
        Args: { month_count?: number };
        Returns: {
          month: string;
          signups: number;
          published: number;
          free_claims: number;
          installs_ok: number;
          installs_answered: number;
          downloads: number;
          tickets: number;
        }[];
      };
      admin_catalog_kpis: {
        Args: Record<PropertyKey, never>;
        Returns: {
          active_products: number;
          active_free_products: number;
          active_categories: number;
          active_creators: number;
          buyers: number;
          repeat_buyers: number;
          waitlist: number;
        }[];
      };
      admin_log_kpi_export: {
        Args: Record<PropertyKey, never>;
        Returns: undefined;
      };
      my_staff_access: {
        Args: Record<PropertyKey, never>;
        Returns: {
          is_admin: boolean;
          roles: Database["public"]["Enums"]["staff_role"][];
          mfa_required: boolean;
          mfa_ok: boolean;
        }[];
      };
      has_staff: {
        Args: { wanted: Database["public"]["Enums"]["staff_role"] };
        Returns: boolean;
      };
      admin_list_staff: {
        Args: Record<PropertyKey, never>;
        Returns: {
          user_id: string;
          username: string;
          display_name: string | null;
          email: string | null;
          role: Database["public"]["Enums"]["staff_role"];
          granted_at: string;
          expires_at: string | null;
          granted_by_name: string | null;
        }[];
      };
      admin_grant_staff: {
        Args: {
          target: string;
          wanted: Database["public"]["Enums"]["staff_role"];
          expires?: string | null;
        };
        Returns: string;
      };
      admin_revoke_staff: {
        Args: {
          target: string;
          wanted: Database["public"]["Enums"]["staff_role"];
        };
        Returns: undefined;
      };
      admin_set_staff_mfa: {
        Args: { required: boolean };
        Returns: undefined;
      };
      close_my_account: {
        Args: Record<PropertyKey, never>;
        Returns: undefined;
      };
      is_admin: { Args: Record<PropertyKey, never>; Returns: boolean };
      is_blocked: { Args: Record<PropertyKey, never>; Returns: boolean };
      is_creator: { Args: Record<PropertyKey, never>; Returns: boolean };
      my_account: {
        Args: Record<PropertyKey, never>;
        Returns: {
          bio: string;
          blocked_at: string;
          closed_at: string;
          country: string;
          created_at: string;
          display_name: string;
          email: string;
          id: string;
          locale: string;
          marketing: boolean;
          product_updates: boolean;
          role: Database["public"]["Enums"]["user_role"];
          suspension_reason: string;
          username: string;
          website: string;
          weekly_summary: boolean;
        }[];
      };
      my_data_export: { Args: Record<PropertyKey, never>; Returns: Json };
      my_library: {
        Args: Record<PropertyKey, never>;
        Returns: {
          artifact_id: string;
          changelog_md: string;
          claude_share_url: string;
          cover_path: string;
          creator_name: string;
          current_version: string;
          current_version_at: string;
          file_size: number;
          granted_at: string;
          instructions_md: string;
          last_downloaded_at: string;
          last_downloaded_version: string;
          license: Database["public"]["Enums"]["license_type"];
          newer_not_included: boolean;
          order_id: string;
          sha256: string;
          slug: string;
          status: Database["public"]["Enums"]["artifact_status"];
          tagline: string;
          title: string;
          version_id: string;
          withdrawn_reason: string;
          withdrawn_version: string;
        }[];
      };
      my_library_item: {
        Args: { target: string };
        Returns: {
          access: string;
          changelog_md: string;
          downloaded: boolean;
          file_size: number;
          install_result: string;
          instructions_md: string;
          is_current: boolean;
          prompt_md: string;
          released_at: string;
          review_status: Database["public"]["Enums"]["review_status"];
          sha256: string;
          tests_md: string;
          version: string;
          version_id: string;
        }[];
      };
      my_license: {
        Args: { target: string };
        Returns: {
          buyer_email: string;
          buyer_name: string;
          creator_name: string;
          granted_at: string;
          license: Database["public"]["Enums"]["license_type"];
          order_id: string;
          slug: string;
          title: string;
        }[];
      };
      my_payout_status: {
        Args: Record<PropertyKey, never>;
        Returns: {
          charges_enabled: boolean;
          fee_bps: number;
          has_account: boolean;
          payouts_enabled: boolean;
        }[];
      };
      my_referrals: {
        Args: Record<PropertyKey, never>;
        Returns: {
          signups: number;
          waitlist: number;
        }[];
      };
      order_transfer_reversal: {
        Args: {
          o: Omit<
            Database["public"]["Tables"]["orders"]["Row"],
            Database["public"]["Tables"]["orders"]["ComputedFields"]
          >;
        };
        Returns: number;
      };
      owns_artifact: { Args: { target: string }; Returns: boolean };
      promote_latest_version: { Args: { target: string }; Returns: undefined };
      reply_to_review: {
        Args: { reply: string; target: string };
        Returns: undefined;
      };
      report_install: {
        Args: {
          outcome: Database["public"]["Enums"]["install_result"];
          target: string;
        };
        Returns: undefined;
      };
      request_download: {
        Args: { target: string; wanted?: string };
        Returns: {
          file_path: string;
          file_size: number;
          sha256: string;
          slug: string;
          version: string;
        }[];
      };
      require_admin: { Args: Record<PropertyKey, never>; Returns: string };
      search_artifacts: {
        Args: {
          category?: string;
          creator?: string;
          featured_only?: boolean;
          license?: Database["public"]["Enums"]["license_type"];
          min_rating?: number;
          page_offset?: number;
          page_size?: number;
          price?: string;
          q?: string;
          sort?: string;
        };
        Returns: {
          category_name: string;
          category_slug: string;
          cover_path: string;
          creator_name: string;
          creator_username: string;
          currency: Database["public"]["Enums"]["currency_code"];
          id: string;
          license_type: Database["public"]["Enums"]["license_type"];
          price_cents: number;
          published_at: string;
          rating_avg: number;
          rating_count: number;
          sales_count: number;
          slug: string;
          tagline: string;
          title: string;
          total_count: number;
        }[];
      };
      set_referrer: {
        Args: { ref_username: string; target: string };
        Returns: boolean;
      };
      set_stripe_account: {
        Args: { account: string; creator: string };
        Returns: undefined;
      };
      storage_download_allowed: {
        Args: { object_name: string };
        Returns: boolean;
      };
      storage_owner_folder: { Args: { object_name: string }; Returns: boolean };
      stripe_account_updated: {
        Args: { account: string; charges: boolean; payouts: boolean };
        Returns: boolean;
      };
      stripe_charge_refunded: {
        Args: {
          fully: boolean;
          payment_intent: string;
          refunded_total?: number;
        };
        Returns: boolean;
      };
      stripe_checkout_completed: {
        Args: {
          amount_total: number;
          payment_intent: string;
          session_id: string;
          target: string;
          tax: number;
        };
        Returns: {
          newly_paid: boolean;
          transfer_reversal_cents: number;
        }[];
      };
      stripe_checkout_expired: { Args: { target: string }; Returns: boolean };
      stripe_checkout_failed: { Args: { target: string }; Returns: boolean };
      stripe_checkout_processing: {
        Args: { target: string; session_id: string };
        Returns: boolean;
      };
      stripe_payout_failed: {
        Args: { account: string; payout: string; reason: string };
        Returns: undefined;
      };
      version_alert_recipients: {
        Args: { target: string };
        Returns: {
          email: string;
        }[];
      };
      waitlist_count: { Args: Record<PropertyKey, never>; Returns: number };
      waitlist_survey_summary: {
        Args: Record<PropertyKey, never>;
        Returns: Json;
      };
      weekly_creator_summaries: {
        Args: { since: string };
        Returns: {
          creator_id: string;
          email: string;
          name: string;
          net_by_currency: Json;
          reviews: number;
          sales: number;
        }[];
      };
    };
    Enums: {
      appeal_status: "open" | "upheld" | "overturned";
      artifact_status:
        "draft" | "pending_review" | "approved" | "rejected" | "archived";
      compat_result: "tested" | "failed";
      currency_code: "EUR" | "USD";
      install_result: "installed" | "needs_help";
      license_type: "personal" | "commercial";
      media_type: "image" | "video";
      ledger_account:
        | "stripe_balance"
        | "vat_payable"
        | "fee_revenue"
        | "creator_payable"
        | "dispute_hold"
        | "adjustments";
      ledger_kind:
        | "sale"
        | "transfer"
        | "refund"
        | "transfer_reversal"
        | "dispute_opened"
        | "dispute_won"
        | "dispute_lost"
        | "adjustment";
      order_status:
        | "pending"
        | "paid"
        | "refunded"
        | "failed"
        | "requires_action"
        | "processing"
        | "expired"
        | "canceled"
        | "refund_pending"
        | "disputed";
      refund_reason:
        | "not_supplied"
        | "not_conforming"
        | "incompatible"
        | "withdrawal"
        | "other";
      refund_remedy:
        | "correction"
        | "price_reduction"
        | "termination"
        | "withdrawal"
        | "rejected";
      reconciliation_status: "pending" | "open" | "resolved" | "closed";
      refund_operation_status: "sending" | "recovering" | "done" | "rejected";
      refund_request_status:
        "open" | "correcting" | "approved" | "refunded" | "rejected" | "failed";
      report_status: "open" | "reviewing" | "resolved" | "dismissed";
      review_status:
        | "pending"
        | "approved"
        | "rejected"
        | "quarantined"
        | "withdrawn"
        | "superseded";
      user_role: "buyer" | "creator" | "admin";
      staff_role: "moderator" | "support" | "finance";
      ticket_author: "requester" | "creator" | "support" | "system";
      ticket_category:
        | "purchase"
        | "download"
        | "compatibility"
        | "security"
        | "tax"
        | "withdrawal"
        | "refund"
        | "other";
      ticket_priority: "low" | "normal" | "high" | "urgent";
      ticket_status: "open" | "assigned" | "waiting" | "resolved" | "closed";
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">;

type DefaultSchema = DatabaseWithoutInternals[Extract<
  keyof Database,
  "public"
>];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    keyof DefaultSchema["Enums"] | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  public: {
    Enums: {
      appeal_status: ["open", "upheld", "overturned"],
      artifact_status: [
        "draft",
        "pending_review",
        "approved",
        "rejected",
        "archived",
      ],
      compat_result: ["tested", "failed"],
      currency_code: ["EUR", "USD"],
      install_result: ["installed", "needs_help"],
      license_type: ["personal", "commercial"],
      media_type: ["image", "video"],
      ledger_account: [
        "stripe_balance",
        "vat_payable",
        "fee_revenue",
        "creator_payable",
        "dispute_hold",
        "adjustments",
      ],
      ledger_kind: [
        "sale",
        "transfer",
        "refund",
        "transfer_reversal",
        "dispute_opened",
        "dispute_won",
        "dispute_lost",
        "adjustment",
      ],
      order_status: [
        "pending",
        "paid",
        "refunded",
        "failed",
        "requires_action",
        "processing",
        "expired",
        "canceled",
        "refund_pending",
        "disputed",
      ],
      refund_reason: [
        "not_supplied",
        "not_conforming",
        "incompatible",
        "withdrawal",
        "other",
      ],
      refund_remedy: [
        "correction",
        "price_reduction",
        "termination",
        "withdrawal",
        "rejected",
      ],
      reconciliation_status: ["pending", "open", "resolved", "closed"],
      refund_operation_status: ["sending", "recovering", "done", "rejected"],
      refund_request_status: [
        "open",
        "correcting",
        "approved",
        "refunded",
        "rejected",
        "failed",
      ],
      report_status: ["open", "reviewing", "resolved", "dismissed"],
      review_status: [
        "pending",
        "approved",
        "rejected",
        "quarantined",
        "withdrawn",
        "superseded",
      ],
      user_role: ["buyer", "creator", "admin"],
      staff_role: ["moderator", "support", "finance"],
      ticket_author: ["requester", "creator", "support", "system"],
      ticket_category: [
        "purchase",
        "download",
        "compatibility",
        "security",
        "tax",
        "withdrawal",
        "refund",
        "other",
      ],
      ticket_priority: ["low", "normal", "high", "urgent"],
      ticket_status: ["open", "assigned", "waiting", "resolved", "closed"],
    },
  },
} as const;
