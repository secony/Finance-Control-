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
      ajustes_saldo: {
        Row: {
          ano: number
          created_at: string
          diferenca: number
          id: string
          mes: string
          motivo: string | null
          user_id: string
          valor_calculado_na_hora: number
          valor_informado: number
        }
        Insert: {
          ano: number
          created_at?: string
          diferenca: number
          id?: string
          mes: string
          motivo?: string | null
          user_id: string
          valor_calculado_na_hora: number
          valor_informado: number
        }
        Update: {
          ano?: number
          created_at?: string
          diferenca?: number
          id?: string
          mes?: string
          motivo?: string | null
          user_id?: string
          valor_calculado_na_hora?: number
          valor_informado?: number
        }
        Relationships: []
      }
      config_interna: {
        Row: {
          chave: string
          created_at: string
          valor: string
        }
        Insert: {
          chave: string
          created_at?: string
          valor: string
        }
        Update: {
          chave?: string
          created_at?: string
          valor?: string
        }
        Relationships: []
      }
      contas_bancarias: {
        Row: {
          created_at: string
          id: string
          instituicao: string
          pluggy_account_id: string
          pluggy_item_id: string
          tipo_conta: string | null
          ultima_sincronizacao: string | null
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          instituicao: string
          pluggy_account_id: string
          pluggy_item_id: string
          tipo_conta?: string | null
          ultima_sincronizacao?: string | null
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          instituicao?: string
          pluggy_account_id?: string
          pluggy_item_id?: string
          tipo_conta?: string | null
          ultima_sincronizacao?: string | null
          user_id?: string
        }
        Relationships: []
      }
      lancamentos: {
        Row: {
          ano: number
          categoria: string | null
          created_at: string
          data: string
          descricao: string | null
          id: string
          mes: string
          origem: string
          pluggy_transaction_id: string | null
          recorrente_id: string | null
          semana: number | null
          tipo: Database["public"]["Enums"]["lancamento_tipo"]
          user_id: string
          valor: number
        }
        Insert: {
          ano: number
          categoria?: string | null
          created_at?: string
          data?: string
          descricao?: string | null
          id?: string
          mes: string
          origem?: string
          pluggy_transaction_id?: string | null
          recorrente_id?: string | null
          semana?: number | null
          tipo: Database["public"]["Enums"]["lancamento_tipo"]
          user_id: string
          valor: number
        }
        Update: {
          ano?: number
          categoria?: string | null
          created_at?: string
          data?: string
          descricao?: string | null
          id?: string
          mes?: string
          origem?: string
          pluggy_transaction_id?: string | null
          recorrente_id?: string | null
          semana?: number | null
          tipo?: Database["public"]["Enums"]["lancamento_tipo"]
          user_id?: string
          valor?: number
        }
        Relationships: [
          {
            foreignKeyName: "lancamentos_recorrente_id_fkey"
            columns: ["recorrente_id"]
            isOneToOne: false
            referencedRelation: "lancamentos_recorrentes"
            referencedColumns: ["id"]
          },
        ]
      }
      lancamentos_recorrentes: {
        Row: {
          ativo: boolean
          categoria: string | null
          created_at: string
          descricao: string
          id: string
          semana: number | null
          tipo: Database["public"]["Enums"]["lancamento_tipo"]
          user_id: string
          valor: number
        }
        Insert: {
          ativo?: boolean
          categoria?: string | null
          created_at?: string
          descricao?: string
          id?: string
          semana?: number | null
          tipo: Database["public"]["Enums"]["lancamento_tipo"]
          user_id: string
          valor: number
        }
        Update: {
          ativo?: boolean
          categoria?: string | null
          created_at?: string
          descricao?: string
          id?: string
          semana?: number | null
          tipo?: Database["public"]["Enums"]["lancamento_tipo"]
          user_id?: string
          valor?: number
        }
        Relationships: []
      }
      metas_categorias: {
        Row: {
          ano: number
          categoria: string
          created_at: string
          id: string
          mes: string
          user_id: string
          valor_limite: number
        }
        Insert: {
          ano: number
          categoria: string
          created_at?: string
          id?: string
          mes: string
          user_id: string
          valor_limite: number
        }
        Update: {
          ano?: number
          categoria?: string
          created_at?: string
          id?: string
          mes?: string
          user_id?: string
          valor_limite?: number
        }
        Relationships: []
      }
      metas_mensais: {
        Row: {
          ano: number
          created_at: string
          id: string
          mes: string
          user_id: string
          valor_meta: number
        }
        Insert: {
          ano: number
          created_at?: string
          id?: string
          mes: string
          user_id: string
          valor_meta: number
        }
        Update: {
          ano?: number
          created_at?: string
          id?: string
          mes?: string
          user_id?: string
          valor_meta?: number
        }
        Relationships: []
      }
      metas_nomeadas: {
        Row: {
          ano: number
          created_at: string
          id: string
          nome: string
          prazo_desejado: string | null
          usa_saldo_atual: boolean
          user_id: string
          valor_alvo: number
          valor_atual: number
        }
        Insert: {
          ano: number
          created_at?: string
          id?: string
          nome: string
          prazo_desejado?: string | null
          usa_saldo_atual?: boolean
          user_id: string
          valor_alvo: number
          valor_atual?: number
        }
        Update: {
          ano?: number
          created_at?: string
          id?: string
          nome?: string
          prazo_desejado?: string | null
          usa_saldo_atual?: boolean
          user_id?: string
          valor_alvo?: number
          valor_atual?: number
        }
        Relationships: []
      }
      saldos_iniciais: {
        Row: {
          ano: number
          created_at: string
          user_id: string
          valor_inicial: number
        }
        Insert: {
          ano: number
          created_at?: string
          user_id: string
          valor_inicial?: number
        }
        Update: {
          ano?: number
          created_at?: string
          user_id?: string
          valor_inicial?: number
        }
        Relationships: []
      }
      uso_ia: {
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
      visitas: {
        Row: {
          created_at: string
          ultima_visita: string
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          ultima_visita?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          ultima_visita?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      [_ in never]: never
    }
    Enums: {
      lancamento_tipo: "gasto" | "receita" | "rendimento"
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
      lancamento_tipo: ["gasto", "receita", "rendimento"],
    },
  },
} as const
