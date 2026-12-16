/**
 * Types de la base MeepleTable.
 *
 * Ce fichier reproduit la sortie de `supabase gen types typescript`.
 * Pour le régénérer après une migration :
 *
 *   npm run db:types
 */

export type Json =
  string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  public: {
    Tables: {
      collection_items: {
        Row: {
          id: string;
          user_id: string;
          bgg_id: number | null;
          custom_name: string | null;
          custom_image_url: string | null;
          legacy_duration: Database["public"]["Enums"]["game_duration"] | null;
          notes: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          bgg_id?: number | null;
          custom_name?: string | null;
          custom_image_url?: string | null;
          legacy_duration?: Database["public"]["Enums"]["game_duration"] | null;
          notes?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          bgg_id?: number | null;
          custom_name?: string | null;
          custom_image_url?: string | null;
          legacy_duration?: Database["public"]["Enums"]["game_duration"] | null;
          notes?: string | null;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "collection_items_bgg_id_fkey";
            columns: ["bgg_id"];
            isOneToOne: false;
            referencedRelation: "games";
            referencedColumns: ["bgg_id"];
          },
          {
            foreignKeyName: "collection_items_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      game_options: {
        Row: {
          id: string;
          collection_item_id: string;
          label: string;
          kind: Database["public"]["Enums"]["game_option_kind"];
          choices: string[] | null;
          position: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          collection_item_id: string;
          label: string;
          kind?: Database["public"]["Enums"]["game_option_kind"];
          choices?: string[] | null;
          position?: number;
          created_at?: string;
        };
        Update: {
          id?: string;
          collection_item_id?: string;
          label?: string;
          kind?: Database["public"]["Enums"]["game_option_kind"];
          choices?: string[] | null;
          position?: number;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "game_options_collection_item_id_fkey";
            columns: ["collection_item_id"];
            isOneToOne: false;
            referencedRelation: "collection_items";
            referencedColumns: ["id"];
          },
        ];
      };
      game_expansions: {
        Row: {
          expansion_bgg_id: number;
          base_bgg_id: number;
          created_at: string;
        };
        Insert: {
          expansion_bgg_id: number;
          base_bgg_id: number;
          created_at?: string;
        };
        Update: {
          expansion_bgg_id?: number;
          base_bgg_id?: number;
          created_at?: string;
        };
        Relationships: [];
      };
      games: {
        Row: {
          bgg_id: number;
          name: string;
          type: string;
          year: number | null;
          description: string | null;
          image_url: string | null;
          thumbnail_url: string | null;
          rating: number | null;
          weight: number | null;
          min_age: number | null;
          min_players: number | null;
          max_players: number | null;
          playing_time: number | null;
          min_playtime: number | null;
          max_playtime: number | null;
          cached_at: string;
        };
        Insert: {
          bgg_id: number;
          name: string;
          type?: string;
          year?: number | null;
          description?: string | null;
          image_url?: string | null;
          thumbnail_url?: string | null;
          rating?: number | null;
          weight?: number | null;
          min_age?: number | null;
          min_players?: number | null;
          max_players?: number | null;
          playing_time?: number | null;
          min_playtime?: number | null;
          max_playtime?: number | null;
          cached_at?: string;
        };
        Update: {
          bgg_id?: number;
          name?: string;
          type?: string;
          year?: number | null;
          description?: string | null;
          image_url?: string | null;
          thumbnail_url?: string | null;
          rating?: number | null;
          weight?: number | null;
          min_age?: number | null;
          min_players?: number | null;
          max_players?: number | null;
          playing_time?: number | null;
          min_playtime?: number | null;
          max_playtime?: number | null;
          cached_at?: string;
        };
        Relationships: [];
      };
      matches: {
        Row: {
          id: string;
          tournament_id: string;
          collection_item_id: string | null;
          game_name: string;
          game_bgg_id: number | null;
          played_at: string;
          winner_player_id: string | null;
          settings: Json;
          is_finished: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          tournament_id: string;
          collection_item_id?: string | null;
          game_name: string;
          game_bgg_id?: number | null;
          played_at?: string;
          winner_player_id?: string | null;
          settings?: Json;
          is_finished?: boolean;
          created_at?: string;
        };
        Update: {
          id?: string;
          tournament_id?: string;
          collection_item_id?: string | null;
          game_name?: string;
          game_bgg_id?: number | null;
          played_at?: string;
          winner_player_id?: string | null;
          settings?: Json;
          is_finished?: boolean;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "matches_collection_item_id_fkey";
            columns: ["collection_item_id"];
            isOneToOne: false;
            referencedRelation: "collection_items";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "matches_tournament_id_fkey";
            columns: ["tournament_id"];
            isOneToOne: false;
            referencedRelation: "tournaments";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "matches_winner_same_tournament_fkey";
            columns: ["winner_player_id", "tournament_id"];
            isOneToOne: false;
            referencedRelation: "tournament_players";
            referencedColumns: ["id", "tournament_id"];
          },
        ];
      };
      profiles: {
        Row: {
          id: string;
          display_name: string;
          created_at: string;
        };
        Insert: {
          id: string;
          display_name?: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          display_name?: string;
          created_at?: string;
        };
        Relationships: [];
      };
      tournament_players: {
        Row: {
          id: string;
          tournament_id: string;
          display_name: string;
          user_id: string | null;
          is_owner: boolean;
          position: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          tournament_id: string;
          display_name: string;
          user_id?: string | null;
          is_owner?: boolean;
          position?: number;
          created_at?: string;
        };
        Update: {
          id?: string;
          tournament_id?: string;
          display_name?: string;
          user_id?: string | null;
          is_owner?: boolean;
          position?: number;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "tournament_players_tournament_id_fkey";
            columns: ["tournament_id"];
            isOneToOne: false;
            referencedRelation: "tournaments";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "tournament_players_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      tournaments: {
        Row: {
          id: string;
          owner_id: string;
          name: string;
          target_games: number;
          status: Database["public"]["Enums"]["tournament_status"];
          created_at: string;
          finished_at: string | null;
        };
        Insert: {
          id?: string;
          owner_id: string;
          name: string;
          target_games: number;
          status?: Database["public"]["Enums"]["tournament_status"];
          created_at?: string;
          finished_at?: string | null;
        };
        Update: {
          id?: string;
          owner_id?: string;
          name?: string;
          target_games?: number;
          status?: Database["public"]["Enums"]["tournament_status"];
          created_at?: string;
          finished_at?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "tournaments_owner_id_fkey";
            columns: ["owner_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      create_tournament: {
        Args: {
          p_name: string;
          p_target_games: number;
          p_player_names: string[];
        };
        Returns: string;
      };
      trending_app_games: {
        Args: { days?: number; lim?: number };
        Returns: {
          bgg_id: number;
          name: string;
          image_url: string | null;
          matches_count: number;
          collectors_count: number;
        }[];
      };
    };
    Enums: {
      game_duration: "fast" | "mid" | "big";
      game_option_kind: "boolean" | "choice";
      tournament_status: "active" | "finished";
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

export type Tables<T extends keyof Database["public"]["Tables"]> =
  Database["public"]["Tables"][T]["Row"];
export type TablesInsert<T extends keyof Database["public"]["Tables"]> =
  Database["public"]["Tables"][T]["Insert"];
export type TablesUpdate<T extends keyof Database["public"]["Tables"]> =
  Database["public"]["Tables"][T]["Update"];
export type Enums<T extends keyof Database["public"]["Enums"]> =
  Database["public"]["Enums"][T];
