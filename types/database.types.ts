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
    PostgrestVersion: '13.0.5'
  }
  public: {
    Tables: {
      profile: {
        Row: {
          created_at: string
          id: string
          name: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id: string
          name?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          name?: string | null
        }
        Relationships: []
      }
      profile_card: {
        Row: {
          about: string | null
          birthday_day: number | null
          birthday_month: number | null
          created_at: string
          dislikes: string[]
          dislikes_note: string | null
          id: string
          is_self: boolean
          likes: NonNullable<Json>
          likes_note: string | null
          name: string | null
          order: number
          public: boolean
          show_birthday: boolean
          show_dislikes: boolean
          show_likes: boolean
          show_sizes: boolean
          sizes: NonNullable<Json>
          updated_at: string
          user: string
        }
        ComputedFields: never
        Insert: {
          about?: string | null
          birthday_day?: number | null
          birthday_month?: number | null
          created_at?: string
          dislikes?: string[]
          dislikes_note?: string | null
          id?: string
          is_self?: boolean
          likes?: NonNullable<Json>
          likes_note?: string | null
          name?: string | null
          order?: number
          public?: boolean
          show_birthday?: boolean
          show_dislikes?: boolean
          show_likes?: boolean
          show_sizes?: boolean
          sizes?: NonNullable<Json>
          updated_at?: string
          user?: string
        }
        Update: {
          about?: string | null
          birthday_day?: number | null
          birthday_month?: number | null
          created_at?: string
          dislikes?: string[]
          dislikes_note?: string | null
          id?: string
          is_self?: boolean
          likes?: NonNullable<Json>
          likes_note?: string | null
          name?: string | null
          order?: number
          public?: boolean
          show_birthday?: boolean
          show_dislikes?: boolean
          show_likes?: boolean
          show_sizes?: boolean
          sizes?: NonNullable<Json>
          updated_at?: string
          user?: string
        }
        Relationships: []
      }
      wishlist: {
        Row: {
          created_at: string
          id: string
          name: string | null
          order: number
          profile_card: string | null
          public: boolean
          show_profile: boolean
          slug: string | null
          user: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          name?: string | null
          order?: number
          profile_card?: string | null
          public?: boolean
          show_profile?: boolean
          slug?: string | null
          user?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          name?: string | null
          order?: number
          profile_card?: string | null
          public?: boolean
          show_profile?: boolean
          slug?: string | null
          user?: string | null
        }
        Relationships: [
          {
            foreignKeyName: 'wishlist_profile_card_fkey'
            columns: ['profile_card']
            isOneToOne: false
            referencedRelation: 'profile_card'
            referencedColumns: ['id']
          },
        ]
      }
      wishlist_invite: {
        Row: {
          accepted_at: string | null
          accepted_by: string | null
          created_at: string
          created_by: string
          expires_at: string
          token: string
          wishlist: string
        }
        ComputedFields: never
        Insert: {
          accepted_at?: string | null
          accepted_by?: string | null
          created_at?: string
          created_by?: string
          expires_at?: string
          token?: string
          wishlist: string
        }
        Update: {
          accepted_at?: string | null
          accepted_by?: string | null
          created_at?: string
          created_by?: string
          expires_at?: string
          token?: string
          wishlist?: string
        }
        Relationships: [
          {
            foreignKeyName: 'wishlist_invite_wishlist_fkey'
            columns: ['wishlist']
            isOneToOne: false
            referencedRelation: 'wishlist'
            referencedColumns: ['id']
          },
        ]
      }
      wishlist_item: {
        Row: {
          brand: string | null
          completed: boolean
          created_at: string
          currency: string | null
          description: string | null
          group_gift: boolean
          id: string
          level: number | null
          link: string | null
          name: string | null
          order: number | null
          picture: Json[] | null
          picture_remove_background: boolean
          price: number | null
          quantity: number | null
          reserve: string | null
          reserve_message: string | null
          reserved_amount: number | null
          reserved_quantity: number
          tag: string[] | null
          user: string
          wishlist: string
        }
        ComputedFields: never
        Insert: {
          brand?: string | null
          completed?: boolean
          created_at?: string
          currency?: string | null
          description?: string | null
          group_gift?: boolean
          id?: string
          level?: number | null
          link?: string | null
          name?: string | null
          order?: number | null
          picture?: Json[] | null
          picture_remove_background?: boolean
          price?: number | null
          quantity?: number | null
          reserve?: string | null
          reserve_message?: string | null
          reserved_amount?: number | null
          reserved_quantity?: number
          tag?: string[] | null
          user?: string
          wishlist?: string
        }
        Update: {
          brand?: string | null
          completed?: boolean
          created_at?: string
          currency?: string | null
          description?: string | null
          group_gift?: boolean
          id?: string
          level?: number | null
          link?: string | null
          name?: string | null
          order?: number | null
          picture?: Json[] | null
          picture_remove_background?: boolean
          price?: number | null
          quantity?: number | null
          reserve?: string | null
          reserve_message?: string | null
          reserved_amount?: number | null
          reserved_quantity?: number
          tag?: string[] | null
          user?: string
          wishlist?: string
        }
        Relationships: [
          {
            foreignKeyName: 'wishlist_item_wishlist_fkey'
            columns: ['wishlist']
            isOneToOne: false
            referencedRelation: 'wishlist'
            referencedColumns: ['id']
          },
        ]
      }
      wishlist_item_reservation_key: {
        Row: {
          created_at: string
          item: string
          token_hash: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          item: string
          token_hash: string
        }
        Update: {
          created_at?: string
          item?: string
          token_hash?: string
        }
        Relationships: [
          {
            foreignKeyName: 'wishlist_item_reservation_key_item_fkey'
            columns: ['item']
            isOneToOne: true
            referencedRelation: 'wishlist_item'
            referencedColumns: ['id']
          },
        ]
      }
      wishlist_item_share: {
        Row: {
          amount: number | null
          created_at: string
          id: string
          item: string
          message: string | null
          quantity: number
          token_hash: string | null
          user: string | null
        }
        ComputedFields: never
        Insert: {
          amount?: number | null
          created_at?: string
          id?: string
          item: string
          message?: string | null
          quantity?: number
          token_hash?: string | null
          user?: string | null
        }
        Update: {
          amount?: number | null
          created_at?: string
          id?: string
          item?: string
          message?: string | null
          quantity?: number
          token_hash?: string | null
          user?: string | null
        }
        Relationships: [
          {
            foreignKeyName: 'wishlist_item_share_item_fkey'
            columns: ['item']
            isOneToOne: false
            referencedRelation: 'wishlist_item'
            referencedColumns: ['id']
          },
        ]
      }
      wishlist_member: {
        Row: {
          created_at: string
          user: string
          wishlist: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          user: string
          wishlist: string
        }
        Update: {
          created_at?: string
          user?: string
          wishlist?: string
        }
        Relationships: [
          {
            foreignKeyName: 'wishlist_member_wishlist_fkey'
            columns: ['wishlist']
            isOneToOne: false
            referencedRelation: 'wishlist'
            referencedColumns: ['id']
          },
        ]
      }
      wishlist_saved: {
        Row: {
          created_at: string
          id: string
          user: string
          wishlist: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          user?: string
          wishlist: string
        }
        Update: {
          created_at?: string
          id?: string
          user?: string
          wishlist?: string
        }
        Relationships: [
          {
            foreignKeyName: 'wishlist_saved_wishlist_fkey'
            columns: ['wishlist']
            isOneToOne: false
            referencedRelation: 'wishlist'
            referencedColumns: ['id']
          },
        ]
      }
      wishlist_tag: {
        Row: {
          created_at: string
          id: string
          name: string | null
          order: number
          user: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          name?: string | null
          order?: number
          user?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          name?: string | null
          order?: number
          user?: string | null
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      accept_wishlist_invite: { Args: { p_token: string }; Returns: string }
      can_edit_wishlist: { Args: { p_wishlist: string }; Returns: boolean }
      claim_guest_reservations: { Args: { p_token: string }; Returns: string[] }
      first_name: { Args: { meta: Json }; Returns: string }
      get_wishlist_invite: { Args: { p_token: string }; Returns: Json }
      item_shares: {
        Args: { p_token?: string; p_wishlist: string }
        Returns: {
          amount: number
          created_at: string
          id: string
          item: string
          message: string
          mine: boolean
          quantity: number
        }[]
      }
      item_takes_shares: {
        Args: { p_group_gift: boolean; p_quantity: number }
        Returns: boolean
      }
      list_profile_card: { Args: { p_wishlist: string }; Returns: Json }
      my_item_shares: {
        Args: { p_token?: string }
        Returns: {
          amount: number
          item: string
          quantity: number
        }[]
      }
      my_reserved_items: { Args: { p_token?: string }; Returns: string[] }
      refresh_item_shares: { Args: { p_item: string }; Returns: undefined }
      reservation_token_hash: { Args: { p_token: string }; Returns: string }
      reserve_wishlist_item: {
        Args: {
          p_amount?: number
          p_item: string
          p_message?: string
          p_quantity?: number
          p_token?: string
        }
        Returns: {
          brand: string | null
          completed: boolean
          created_at: string
          currency: string | null
          description: string | null
          group_gift: boolean
          id: string
          level: number | null
          link: string | null
          name: string | null
          order: number | null
          picture: Json[] | null
          picture_remove_background: boolean
          price: number | null
          quantity: number | null
          reserve: string | null
          reserve_message: string | null
          reserved_amount: number | null
          reserved_quantity: number
          tag: string[] | null
          user: string
          wishlist: string
        }[]
        SetofOptions: {
          from: '*'
          to: 'wishlist_item'
          isOneToOne: false
          isSetofReturn: true
        }
      }
      unreserve_wishlist_item: {
        Args: { p_item: string; p_token?: string }
        Returns: {
          brand: string | null
          completed: boolean
          created_at: string
          currency: string | null
          description: string | null
          group_gift: boolean
          id: string
          level: number | null
          link: string | null
          name: string | null
          order: number | null
          picture: Json[] | null
          picture_remove_background: boolean
          price: number | null
          quantity: number | null
          reserve: string | null
          reserve_message: string | null
          reserved_amount: number | null
          reserved_quantity: number
          tag: string[] | null
          user: string
          wishlist: string
        }[]
        SetofOptions: {
          from: '*'
          to: 'wishlist_item'
          isOneToOne: false
          isSetofReturn: true
        }
      }
      wishlist_owner_names: {
        Args: { p_wishlists: string[] }
        Returns: {
          name: string
          wishlist: string
        }[]
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, 'public'>]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema['Tables'] & DefaultSchema['Views'])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Views'])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Views'])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema['Tables'] &
        DefaultSchema['Views'])
    ? (DefaultSchema['Tables'] &
        DefaultSchema['Views'])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema['Tables']
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables']
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema['Tables']
    ? DefaultSchema['Tables'][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema['Tables']
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables']
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema['Tables']
    ? DefaultSchema['Tables'][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema['Enums']
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions['schema']]['Enums']
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions['schema']]['Enums'][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema['Enums']
    ? DefaultSchema['Enums'][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema['CompositeTypes']
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions['schema']]['CompositeTypes']
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions['schema']]['CompositeTypes'][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema['CompositeTypes']
    ? DefaultSchema['CompositeTypes'][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {},
  },
} as const
