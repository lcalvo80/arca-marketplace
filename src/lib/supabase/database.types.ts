// Tipos de la base de datos (esquema public).
// Generado a partir de supabase/migrations. Cuando exista el proyecto en Supabase,
// regenerar con `pnpm db:types` y revisar el diff.

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type Database = {
  public: {
    Tables: {
      artifact_media: {
        Row: {
          id: string;
          artifact_id: string;
          type: Database["public"]["Enums"]["media_type"];
          path: string;
          alt: string;
          sort_order: number;
        };
        Insert: {
          id?: string;
          artifact_id: string;
          type?: Database["public"]["Enums"]["media_type"];
          path: string;
          alt?: string;
          sort_order?: number;
        };
        Update: {
          id?: string;
          artifact_id?: string;
          type?: Database["public"]["Enums"]["media_type"];
          path?: string;
          alt?: string;
          sort_order?: number;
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
      artifact_versions: {
        Row: {
          id: string;
          artifact_id: string;
          version: string;
          file_path: string;
          file_size: number;
          sha256: string;
          changelog_md: string | null;
          instructions_md: string | null;
          is_current: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          artifact_id: string;
          version: string;
          file_path: string;
          file_size: number;
          sha256: string;
          changelog_md?: string | null;
          instructions_md?: string | null;
          is_current?: boolean;
          created_at?: string;
        };
        Update: {
          id?: string;
          artifact_id?: string;
          version?: string;
          file_path?: string;
          file_size?: number;
          sha256?: string;
          changelog_md?: string | null;
          instructions_md?: string | null;
          is_current?: boolean;
          created_at?: string;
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
          id: string;
          creator_id: string;
          slug: string;
          title: string;
          tagline: string | null;
          description_md: string | null;
          category_id: number | null;
          tags: string[];
          price_cents: number;
          currency: Database["public"]["Enums"]["currency_code"];
          license_type: Database["public"]["Enums"]["license_type"];
          requirements_md: string | null;
          status: Database["public"]["Enums"]["artifact_status"];
          rejection_reason: string | null;
          cover_path: string | null;
          demo_path: string | null;
          featured: boolean;
          claude_share_url: string | null;
          search_vector: unknown | null;
          rating_avg: number;
          rating_count: number;
          sales_count: number;
          published_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          creator_id: string;
          slug: string;
          title: string;
          tagline?: string | null;
          description_md?: string | null;
          category_id?: number | null;
          tags?: string[];
          price_cents?: number;
          currency?: Database["public"]["Enums"]["currency_code"];
          license_type?: Database["public"]["Enums"]["license_type"];
          requirements_md?: string | null;
          status?: Database["public"]["Enums"]["artifact_status"];
          rejection_reason?: string | null;
          cover_path?: string | null;
          demo_path?: string | null;
          featured?: boolean;
          claude_share_url?: string | null;
          search_vector?: unknown | null;
          rating_avg?: number;
          rating_count?: number;
          sales_count?: number;
          published_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          creator_id?: string;
          slug?: string;
          title?: string;
          tagline?: string | null;
          description_md?: string | null;
          category_id?: number | null;
          tags?: string[];
          price_cents?: number;
          currency?: Database["public"]["Enums"]["currency_code"];
          license_type?: Database["public"]["Enums"]["license_type"];
          requirements_md?: string | null;
          status?: Database["public"]["Enums"]["artifact_status"];
          rejection_reason?: string | null;
          cover_path?: string | null;
          demo_path?: string | null;
          featured?: boolean;
          claude_share_url?: string | null;
          search_vector?: unknown | null;
          rating_avg?: number;
          rating_count?: number;
          sales_count?: number;
          published_at?: string | null;
          created_at?: string;
          updated_at?: string;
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
          id: number;
          actor_id: string | null;
          action: string;
          entity: string;
          entity_id: string | null;
          metadata: Json;
          created_at: string;
        };
        Insert: {
          id?: number;
          actor_id?: string | null;
          action: string;
          entity: string;
          entity_id?: string | null;
          metadata?: Json;
          created_at?: string;
        };
        Update: {
          id?: number;
          actor_id?: string | null;
          action?: string;
          entity?: string;
          entity_id?: string | null;
          metadata?: Json;
          created_at?: string;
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
          id: number;
          slug: string;
          name_es: string;
          name_en: string;
          icon: string | null;
          sort_order: number;
        };
        Insert: {
          id?: number;
          slug: string;
          name_es: string;
          name_en: string;
          icon?: string | null;
          sort_order?: number;
        };
        Update: {
          id?: number;
          slug?: string;
          name_es?: string;
          name_en?: string;
          icon?: string | null;
          sort_order?: number;
        };
        Relationships: [];
      };
      downloads: {
        Row: {
          id: string;
          user_id: string;
          artifact_version_id: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          artifact_version_id: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          artifact_version_id?: string;
          created_at?: string;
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
      entitlements: {
        Row: {
          buyer_id: string;
          artifact_id: string;
          order_id: string | null;
          granted_at: string;
        };
        Insert: {
          buyer_id: string;
          artifact_id: string;
          order_id?: string | null;
          granted_at?: string;
        };
        Update: {
          buyer_id?: string;
          artifact_id?: string;
          order_id?: string | null;
          granted_at?: string;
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
          user_id: string;
          artifact_id: string;
          created_at: string;
        };
        Insert: {
          user_id: string;
          artifact_id: string;
          created_at?: string;
        };
        Update: {
          user_id?: string;
          artifact_id?: string;
          created_at?: string;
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
      orders: {
        Row: {
          id: string;
          buyer_id: string;
          artifact_id: string;
          amount_cents: number;
          platform_fee_cents: number;
          tax_cents: number;
          currency: Database["public"]["Enums"]["currency_code"];
          stripe_checkout_session_id: string | null;
          stripe_payment_intent_id: string | null;
          status: Database["public"]["Enums"]["order_status"];
          withdrawal_waiver_accepted_at: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          buyer_id: string;
          artifact_id: string;
          amount_cents: number;
          platform_fee_cents?: number;
          tax_cents?: number;
          currency?: Database["public"]["Enums"]["currency_code"];
          stripe_checkout_session_id?: string | null;
          stripe_payment_intent_id?: string | null;
          status?: Database["public"]["Enums"]["order_status"];
          withdrawal_waiver_accepted_at?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          buyer_id?: string;
          artifact_id?: string;
          amount_cents?: number;
          platform_fee_cents?: number;
          tax_cents?: number;
          currency?: Database["public"]["Enums"]["currency_code"];
          stripe_checkout_session_id?: string | null;
          stripe_payment_intent_id?: string | null;
          status?: Database["public"]["Enums"]["order_status"];
          withdrawal_waiver_accepted_at?: string | null;
          created_at?: string;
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
      platform_settings: {
        Row: {
          id: boolean;
          default_fee_bps: number;
          founding_fee_bps: number;
          founding_creator_limit: number;
          founding_period_days: number;
          founding_until: string | null;
          updated_at: string;
        };
        Insert: {
          id?: boolean;
          default_fee_bps?: number;
          founding_fee_bps?: number;
          founding_creator_limit?: number;
          founding_period_days?: number;
          founding_until?: string | null;
          updated_at?: string;
        };
        Update: {
          id?: boolean;
          default_fee_bps?: number;
          founding_fee_bps?: number;
          founding_creator_limit?: number;
          founding_period_days?: number;
          founding_until?: string | null;
          updated_at?: string;
        };
        Relationships: [];
      };
      profiles: {
        Row: {
          id: string;
          username: string;
          display_name: string | null;
          avatar_url: string | null;
          bio: string | null;
          website: string | null;
          social_links: Json;
          role: Database["public"]["Enums"]["user_role"];
          country: string | null;
          stripe_account_id: string | null;
          payouts_enabled: boolean;
          charges_enabled: boolean;
          custom_fee_bps: number | null;
          is_founding_creator: boolean;
          creator_since: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          username: string;
          display_name?: string | null;
          avatar_url?: string | null;
          bio?: string | null;
          website?: string | null;
          social_links?: Json;
          role?: Database["public"]["Enums"]["user_role"];
          country?: string | null;
          stripe_account_id?: string | null;
          payouts_enabled?: boolean;
          charges_enabled?: boolean;
          custom_fee_bps?: number | null;
          is_founding_creator?: boolean;
          creator_since?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          username?: string;
          display_name?: string | null;
          avatar_url?: string | null;
          bio?: string | null;
          website?: string | null;
          social_links?: Json;
          role?: Database["public"]["Enums"]["user_role"];
          country?: string | null;
          stripe_account_id?: string | null;
          payouts_enabled?: boolean;
          charges_enabled?: boolean;
          custom_fee_bps?: number | null;
          is_founding_creator?: boolean;
          creator_since?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      reports: {
        Row: {
          id: string;
          reporter_id: string | null;
          artifact_id: string;
          reason: string;
          details: string | null;
          status: Database["public"]["Enums"]["report_status"];
          resolved_by: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          reporter_id?: string | null;
          artifact_id: string;
          reason: string;
          details?: string | null;
          status?: Database["public"]["Enums"]["report_status"];
          resolved_by?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          reporter_id?: string | null;
          artifact_id?: string;
          reason?: string;
          details?: string | null;
          status?: Database["public"]["Enums"]["report_status"];
          resolved_by?: string | null;
          created_at?: string;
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
          id: string;
          artifact_id: string;
          buyer_id: string;
          rating: number;
          body: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          artifact_id: string;
          buyer_id: string;
          rating: number;
          body?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          artifact_id?: string;
          buyer_id?: string;
          rating?: number;
          body?: string | null;
          created_at?: string;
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
      waitlist: {
        Row: {
          email: string;
          role_interest: string | null;
          source: string | null;
          utm: Json;
          created_at: string;
        };
        Insert: {
          email: string;
          role_interest?: string | null;
          source?: string | null;
          utm?: Json;
          created_at?: string;
        };
        Update: {
          email?: string;
          role_interest?: string | null;
          source?: string | null;
          utm?: Json;
          created_at?: string;
        };
        Relationships: [];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      become_creator: {
        Args: Record<PropertyKey, never>;
        Returns: Database["public"]["Tables"]["profiles"]["Row"];
      };
      can_view_artifact: { Args: { target: string }; Returns: boolean };
      claim_free_artifact: {
        Args: { target: string };
        Returns: Database["public"]["Tables"]["entitlements"]["Row"];
      };
      has_entitlement: { Args: { target: string }; Returns: boolean };
      is_admin: { Args: Record<PropertyKey, never>; Returns: boolean };
      is_creator: { Args: Record<PropertyKey, never>; Returns: boolean };
      owns_artifact: { Args: { target: string }; Returns: boolean };
      catalog_tsquery: { Args: { raw: string }; Returns: unknown };
      featured_creators: {
        Args: { max_count?: number };
        Returns: {
          username: string;
          display_name: string;
          avatar_url: string | null;
          bio: string | null;
          is_founding_creator: boolean;
          artifact_count: number;
          sales_total: number;
        }[];
      };
      search_artifacts: {
        Args: {
          q?: string | null;
          category?: string | null;
          price?: string;
          min_rating?: number | null;
          license?: Database["public"]["Enums"]["license_type"] | null;
          sort?: string;
          featured_only?: boolean;
          creator?: string | null;
          page_size?: number;
          page_offset?: number;
        };
        Returns: {
          id: string;
          slug: string;
          title: string;
          tagline: string | null;
          price_cents: number;
          currency: Database["public"]["Enums"]["currency_code"];
          license_type: Database["public"]["Enums"]["license_type"];
          cover_path: string | null;
          rating_avg: number;
          rating_count: number;
          sales_count: number;
          published_at: string | null;
          category_slug: string | null;
          category_name: string | null;
          creator_username: string;
          creator_name: string;
          total_count: number;
        }[];
      };
    };
    Enums: {
      artifact_status:
        "draft" | "pending_review" | "approved" | "rejected" | "archived";
      currency_code: "EUR" | "USD";
      license_type: "personal" | "commercial";
      media_type: "image" | "video";
      order_status: "pending" | "paid" | "refunded" | "failed";
      report_status: "open" | "reviewing" | "resolved" | "dismissed";
      user_role: "buyer" | "creator" | "admin";
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type PublicSchema = Database["public"];

export type Tables<T extends keyof PublicSchema["Tables"]> =
  PublicSchema["Tables"][T]["Row"];
export type TablesInsert<T extends keyof PublicSchema["Tables"]> =
  PublicSchema["Tables"][T]["Insert"];
export type TablesUpdate<T extends keyof PublicSchema["Tables"]> =
  PublicSchema["Tables"][T]["Update"];
export type Enums<T extends keyof PublicSchema["Enums"]> =
  PublicSchema["Enums"][T];
