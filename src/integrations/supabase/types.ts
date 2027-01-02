export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "17.2";
  };
  public: {
    Tables: {
      _deprecated_estoque_movimentacoes: {
        Row: {
          created_at: string;
          id: string;
          loja_destino_id: string | null;
          loja_origem_id: string | null;
          motivo: string | null;
          quantidade: number;
          tipo: string;
          usuario_id: string | null;
          variante_id: string | null;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: string;
          loja_destino_id?: string | null;
          loja_origem_id?: string | null;
          motivo?: string | null;
          quantidade: number;
          tipo: string;
          usuario_id?: string | null;
          variante_id?: string | null;
        };
        Update: {
          created_at?: string;
          id?: string;
          loja_destino_id?: string | null;
          loja_origem_id?: string | null;
          motivo?: string | null;
          quantidade?: number;
          tipo?: string;
          usuario_id?: string | null;
          variante_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "estoque_movimentacoes_loja_destino_id_fkey";
            columns: ["loja_destino_id"];
            isOneToOne: false;
            referencedRelation: "lojas";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "estoque_movimentacoes_loja_origem_id_fkey";
            columns: ["loja_origem_id"];
            isOneToOne: false;
            referencedRelation: "lojas";
            referencedColumns: ["id"];
          },
        ];
      };
      _deprecated_fidelidade_config: {
        Row: {
          ativa: boolean | null;
          created_at: string;
          id: string;
          tenant_id: string;
          tipo: string;
          validade_dias: number | null;
          valor_por_real: number | null;
        };
        ComputedFields: never;
        Insert: {
          ativa?: boolean | null;
          created_at?: string;
          id?: string;
          tenant_id: string;
          tipo: string;
          validade_dias?: number | null;
          valor_por_real?: number | null;
        };
        Update: {
          ativa?: boolean | null;
          created_at?: string;
          id?: string;
          tenant_id?: string;
          tipo?: string;
          validade_dias?: number | null;
          valor_por_real?: number | null;
        };
        Relationships: [
          {
            foreignKeyName: "fidelidade_config_tenant_id_fkey";
            columns: ["tenant_id"];
            isOneToOne: false;
            referencedRelation: "tenants";
            referencedColumns: ["id"];
          },
        ];
      };
      _deprecated_maquininhas_taxas: {
        Row: {
          ativa: boolean | null;
          created_at: string | null;
          credito_avista_taxa: number | null;
          credito_parcelado_taxa: Json | null;
          debito_taxa: number | null;
          id: string;
          nome: string;
          pix_taxa: number | null;
          tenant_id: string;
        };
        ComputedFields: never;
        Insert: {
          ativa?: boolean | null;
          created_at?: string | null;
          credito_avista_taxa?: number | null;
          credito_parcelado_taxa?: Json | null;
          debito_taxa?: number | null;
          id?: string;
          nome: string;
          pix_taxa?: number | null;
          tenant_id: string;
        };
        Update: {
          ativa?: boolean | null;
          created_at?: string | null;
          credito_avista_taxa?: number | null;
          credito_parcelado_taxa?: Json | null;
          debito_taxa?: number | null;
          id?: string;
          nome?: string;
          pix_taxa?: number | null;
          tenant_id?: string;
        };
        Relationships: [];
      };
      admin_audit_log: {
        Row: {
          admin_user_id: string;
          criado_em: string;
          descricao: string;
          id: string;
          ip_address: string | null;
          payload: Json | null;
          tenant_id: string | null;
          tipo_acao: string;
        };
        ComputedFields: never;
        Insert: {
          admin_user_id: string;
          criado_em?: string;
          descricao: string;
          id?: string;
          ip_address?: string | null;
          payload?: Json | null;
          tenant_id?: string | null;
          tipo_acao: string;
        };
        Update: {
          admin_user_id?: string;
          criado_em?: string;
          descricao?: string;
          id?: string;
          ip_address?: string | null;
          payload?: Json | null;
          tenant_id?: string | null;
          tipo_acao?: string;
        };
        Relationships: [
          {
            foreignKeyName: "admin_audit_log_tenant_id_fkey";
            columns: ["tenant_id"];
            isOneToOne: false;
            referencedRelation: "tenants";
            referencedColumns: ["id"];
          },
        ];
      };
      admin_broadcast_log: {
        Row: {
          admin_user_id: string;
          agendado_para: string | null;
          assunto_email: string | null;
          canal: string;
          concluido_em: string | null;
          criado_em: string;
          enviados: number;
          falhas: number;
          id: string;
          iniciado_em: string | null;
          mensagem: string;
          segmento: NonNullable<Json>;
          status: string;
          total_destinatarios: number;
        };
        ComputedFields: never;
        Insert: {
          admin_user_id: string;
          agendado_para?: string | null;
          assunto_email?: string | null;
          canal: string;
          concluido_em?: string | null;
          criado_em?: string;
          enviados?: number;
          falhas?: number;
          id?: string;
          iniciado_em?: string | null;
          mensagem: string;
          segmento: NonNullable<Json>;
          status?: string;
          total_destinatarios?: number;
        };
        Update: {
          admin_user_id?: string;
          agendado_para?: string | null;
          assunto_email?: string | null;
          canal?: string;
          concluido_em?: string | null;
          criado_em?: string;
          enviados?: number;
          falhas?: number;
          id?: string;
          iniciado_em?: string | null;
          mensagem?: string;
          segmento?: NonNullable<Json>;
          status?: string;
          total_destinatarios?: number;
        };
        Relationships: [];
      };
      admin_followups: {
        Row: {
          admin_user_id: string;
          agendado_para: string;
          criado_em: string;
          descricao: string | null;
          feito_em: string | null;
          id: string;
          tenant_id: string;
          tipo: string;
        };
        ComputedFields: never;
        Insert: {
          admin_user_id: string;
          agendado_para: string;
          criado_em?: string;
          descricao?: string | null;
          feito_em?: string | null;
          id?: string;
          tenant_id: string;
          tipo: string;
        };
        Update: {
          admin_user_id?: string;
          agendado_para?: string;
          criado_em?: string;
          descricao?: string | null;
          feito_em?: string | null;
          id?: string;
          tenant_id?: string;
          tipo?: string;
        };
        Relationships: [
          {
            foreignKeyName: "admin_followups_tenant_id_fkey";
            columns: ["tenant_id"];
            isOneToOne: false;
            referencedRelation: "tenants";
            referencedColumns: ["id"];
          },
        ];
      };
      admin_impersonation_log: {
        Row: {
          admin_user_id: string;
          duracao_segundos: number | null;
          encerrado_em: string | null;
          ended_reason: string | null;
          expires_em: string | null;
          id: string;
          iniciado_em: string;
          tenant_id: string;
        };
        ComputedFields: never;
        Insert: {
          admin_user_id: string;
          duracao_segundos?: number | null;
          encerrado_em?: string | null;
          ended_reason?: string | null;
          expires_em?: string | null;
          id?: string;
          iniciado_em?: string;
          tenant_id: string;
        };
        Update: {
          admin_user_id?: string;
          duracao_segundos?: number | null;
          encerrado_em?: string | null;
          ended_reason?: string | null;
          expires_em?: string | null;
          id?: string;
          iniciado_em?: string;
          tenant_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "admin_impersonation_log_tenant_id_fkey";
            columns: ["tenant_id"];
            isOneToOne: false;
            referencedRelation: "tenants";
            referencedColumns: ["id"];
          },
        ];
      };
      admin_notas: {
        Row: {
          admin_user_id: string;
          criado_em: string;
          id: string;
          tenant_id: string;
          texto: string;
        };
        ComputedFields: never;
        Insert: {
          admin_user_id: string;
          criado_em?: string;
          id?: string;
          tenant_id: string;
          texto: string;
        };
        Update: {
          admin_user_id?: string;
          criado_em?: string;
          id?: string;
          tenant_id?: string;
          texto?: string;
        };
        Relationships: [
          {
            foreignKeyName: "admin_notas_tenant_id_fkey";
            columns: ["tenant_id"];
            isOneToOne: false;
            referencedRelation: "tenants";
            referencedColumns: ["id"];
          },
        ];
      };
      admin_nudge_log: {
        Row: {
          admin_user_id: string;
          enviado_em: string;
          id: string;
          mensagem: string;
          tenant_id: string;
        };
        ComputedFields: never;
        Insert: {
          admin_user_id: string;
          enviado_em?: string;
          id?: string;
          mensagem: string;
          tenant_id: string;
        };
        Update: {
          admin_user_id?: string;
          enviado_em?: string;
          id?: string;
          mensagem?: string;
          tenant_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "admin_nudge_log_tenant_id_fkey";
            columns: ["tenant_id"];
            isOneToOne: false;
            referencedRelation: "tenants";
            referencedColumns: ["id"];
          },
        ];
      };
      admin_tenant_tags: {
        Row: {
          created_at: string;
          tag: string;
          tenant_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          tag: string;
          tenant_id: string;
        };
        Update: {
          created_at?: string;
          tag?: string;
          tenant_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "admin_tenant_tags_tenant_id_fkey";
            columns: ["tenant_id"];
            isOneToOne: false;
            referencedRelation: "tenants";
            referencedColumns: ["id"];
          },
        ];
      };
      alertas_cliente: {
        Row: {
          cliente_id: string;
          created_at: string;
          id: string;
          mensagem: string | null;
          resolvido: boolean | null;
          resolvido_em: string | null;
          tenant_id: string;
          titulo: string;
        };
        ComputedFields: never;
        Insert: {
          cliente_id: string;
          created_at?: string;
          id?: string;
          mensagem?: string | null;
          resolvido?: boolean | null;
          resolvido_em?: string | null;
          tenant_id: string;
          titulo: string;
        };
        Update: {
          cliente_id?: string;
          created_at?: string;
          id?: string;
          mensagem?: string | null;
          resolvido?: boolean | null;
          resolvido_em?: string | null;
          tenant_id?: string;
          titulo?: string;
        };
        Relationships: [
          {
            foreignKeyName: "alertas_cliente_cliente_id_fkey";
            columns: ["cliente_id"];
            isOneToOne: false;
            referencedRelation: "clientes";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "alertas_cliente_tenant_id_fkey";
            columns: ["tenant_id"];
            isOneToOne: false;
            referencedRelation: "tenants";
            referencedColumns: ["id"];
          },
        ];
      };
      alertas_fiscais: {
        Row: {
          alertar_dias_antes: number | null;
          created_at: string;
          descricao: string;
          dia_vencimento: number | null;
          id: string;
          recorrente: boolean | null;
          status: string;
          tenant_id: string;
          tipo: string;
          ultimo_alerta: string | null;
          valor_estimado: number | null;
          vencimento: string;
        };
        ComputedFields: never;
        Insert: {
          alertar_dias_antes?: number | null;
          created_at?: string;
          descricao: string;
          dia_vencimento?: number | null;
          id?: string;
          recorrente?: boolean | null;
          status?: string;
          tenant_id: string;
          tipo: string;
          ultimo_alerta?: string | null;
          valor_estimado?: number | null;
          vencimento: string;
        };
        Update: {
          alertar_dias_antes?: number | null;
          created_at?: string;
          descricao?: string;
          dia_vencimento?: number | null;
          id?: string;
          recorrente?: boolean | null;
          status?: string;
          tenant_id?: string;
          tipo?: string;
          ultimo_alerta?: string | null;
          valor_estimado?: number | null;
          vencimento?: string;
        };
        Relationships: [
          {
            foreignKeyName: "alertas_fiscais_tenant_id_fkey";
            columns: ["tenant_id"];
            isOneToOne: false;
            referencedRelation: "tenants";
            referencedColumns: ["id"];
          },
        ];
      };
      alertas_impostos_historico: {
        Row: {
          destinatario: string;
          dias_antes: number;
          enviado_em: string | null;
          id: string;
          tenant_id: string;
          tipo_alerta: string;
          vencimento_id: string | null;
        };
        ComputedFields: never;
        Insert: {
          destinatario: string;
          dias_antes: number;
          enviado_em?: string | null;
          id?: string;
          tenant_id: string;
          tipo_alerta: string;
          vencimento_id?: string | null;
        };
        Update: {
          destinatario?: string;
          dias_antes?: number;
          enviado_em?: string | null;
          id?: string;
          tenant_id?: string;
          tipo_alerta?: string;
          vencimento_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "alertas_impostos_historico_tenant_id_fkey";
            columns: ["tenant_id"];
            isOneToOne: false;
            referencedRelation: "tenants";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "alertas_impostos_historico_vencimento_id_fkey";
            columns: ["vencimento_id"];
            isOneToOne: false;
            referencedRelation: "impostos_vencimentos";
            referencedColumns: ["id"];
          },
        ];
      };
      app_errors: {
        Row: {
          context: string | null;
          created_at: string;
          id: string;
          message: string;
          stack: string | null;
          tenant_id: string | null;
          url: string | null;
          user_agent: string | null;
          user_id: string | null;
        };
        ComputedFields: never;
        Insert: {
          context?: string | null;
          created_at?: string;
          id?: string;
          message: string;
          stack?: string | null;
          tenant_id?: string | null;
          url?: string | null;
          user_agent?: string | null;
          user_id?: string | null;
        };
        Update: {
          context?: string | null;
          created_at?: string;
          id?: string;
          message?: string;
          stack?: string | null;
          tenant_id?: string | null;
          url?: string | null;
          user_agent?: string | null;
          user_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "app_errors_tenant_id_fkey";
            columns: ["tenant_id"];
            isOneToOne: false;
            referencedRelation: "tenants";
            referencedColumns: ["id"];
          },
        ];
      };
      artigos_feedback: {
        Row: {
          artigo_id: string;
          created_at: string;
          id: string;
          tenant_id: string;
          updated_at: string;
          user_id: string;
          util: boolean;
        };
        ComputedFields: never;
        Insert: {
          artigo_id: string;
          created_at?: string;
          id?: string;
          tenant_id: string;
          updated_at?: string;
          user_id: string;
          util: boolean;
        };
        Update: {
          artigo_id?: string;
          created_at?: string;
          id?: string;
          tenant_id?: string;
          updated_at?: string;
          user_id?: string;
          util?: boolean;
        };
        Relationships: [];
      };
      audit_logs: {
        Row: {
          action: string;
          actor_user_id: string | null;
          created_at: string;
          details: Json | null;
          id: string;
          ip: unknown;
          resource: string | null;
          resource_id: string | null;
          tenant_id: string | null;
          user_agent: string | null;
        };
        ComputedFields: never;
        Insert: {
          action: string;
          actor_user_id?: string | null;
          created_at?: string;
          details?: Json | null;
          id?: string;
          ip?: unknown;
          resource?: string | null;
          resource_id?: string | null;
          tenant_id?: string | null;
          user_agent?: string | null;
        };
        Update: {
          action?: string;
          actor_user_id?: string | null;
          created_at?: string;
          details?: Json | null;
          id?: string;
          ip?: unknown;
          resource?: string | null;
          resource_id?: string | null;
          tenant_id?: string | null;
          user_agent?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "audit_logs_tenant_id_fkey";
            columns: ["tenant_id"];
            isOneToOne: false;
            referencedRelation: "tenants";
            referencedColumns: ["id"];
          },
        ];
      };
      auditoria_estoque: {
        Row: {
          created_at: string | null;
          id: string;
          loja_id: string;
          produto_id: string;
          quantidade: number;
          referencia_id: string | null;
          saldo_anterior: number;
          saldo_posterior: number;
          tenant_id: string;
          tipo: string;
          usuario_id: string | null;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string | null;
          id?: string;
          loja_id: string;
          produto_id: string;
          quantidade: number;
          referencia_id?: string | null;
          saldo_anterior: number;
          saldo_posterior: number;
          tenant_id: string;
          tipo: string;
          usuario_id?: string | null;
        };
        Update: {
          created_at?: string | null;
          id?: string;
          loja_id?: string;
          produto_id?: string;
          quantidade?: number;
          referencia_id?: string | null;
          saldo_anterior?: number;
          saldo_posterior?: number;
          tenant_id?: string;
          tipo?: string;
          usuario_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "auditoria_estoque_loja_id_fkey";
            columns: ["loja_id"];
            isOneToOne: false;
            referencedRelation: "lojas";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "auditoria_estoque_produto_id_fkey";
            columns: ["produto_id"];
            isOneToOne: false;
            referencedRelation: "produtos";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "auditoria_estoque_tenant_id_fkey";
            columns: ["tenant_id"];
            isOneToOne: false;
            referencedRelation: "tenants";
            referencedColumns: ["id"];
          },
        ];
      };
      automacao_envios: {
        Row: {
          automacao_id: string | null;
          chave: string;
          cliente_id: string | null;
          created_at: string;
          gatilho: string;
          id: string;
          tenant_id: string;
        };
        ComputedFields: never;
        Insert: {
          automacao_id?: string | null;
          chave: string;
          cliente_id?: string | null;
          created_at?: string;
          gatilho: string;
          id?: string;
          tenant_id: string;
        };
        Update: {
          automacao_id?: string | null;
          chave?: string;
          cliente_id?: string | null;
          created_at?: string;
          gatilho?: string;
          id?: string;
          tenant_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "automacao_envios_automacao_id_fkey";
            columns: ["automacao_id"];
            isOneToOne: false;
            referencedRelation: "automacoes";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "automacao_envios_cliente_id_fkey";
            columns: ["cliente_id"];
            isOneToOne: false;
            referencedRelation: "clientes";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "automacao_envios_tenant_id_fkey";
            columns: ["tenant_id"];
            isOneToOne: false;
            referencedRelation: "tenants";
            referencedColumns: ["id"];
          },
        ];
      };
      automacoes: {
        Row: {
          ativa: boolean | null;
          created_at: string;
          delay_dias: number | null;
          gatilho: string;
          id: string;
          mensagem: string;
          nome: string;
          tenant_id: string;
        };
        ComputedFields: never;
        Insert: {
          ativa?: boolean | null;
          created_at?: string;
          delay_dias?: number | null;
          gatilho: string;
          id?: string;
          mensagem: string;
          nome: string;
          tenant_id: string;
        };
        Update: {
          ativa?: boolean | null;
          created_at?: string;
          delay_dias?: number | null;
          gatilho?: string;
          id?: string;
          mensagem?: string;
          nome?: string;
          tenant_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "automacoes_tenant_id_fkey";
            columns: ["tenant_id"];
            isOneToOne: false;
            referencedRelation: "tenants";
            referencedColumns: ["id"];
          },
        ];
      };
      automacoes_marketing: {
        Row: {
          config: Json | null;
          created_at: string | null;
          gatilho: string;
          id: string;
          is_active: boolean | null;
          mensagem_template: string;
          tenant_id: string;
          updated_at: string | null;
        };
        ComputedFields: never;
        Insert: {
          config?: Json | null;
          created_at?: string | null;
          gatilho: string;
          id?: string;
          is_active?: boolean | null;
          mensagem_template: string;
          tenant_id: string;
          updated_at?: string | null;
        };
        Update: {
          config?: Json | null;
          created_at?: string | null;
          gatilho?: string;
          id?: string;
          is_active?: boolean | null;
          mensagem_template?: string;
          tenant_id?: string;
          updated_at?: string | null;
        };
        Relationships: [];
      };
      backup_logs: {
        Row: {
          arquivo_url: string | null;
          created_at: string;
          id: string;
          status: string;
          tamanho_bytes: number | null;
          tenant_id: string;
          tipo: string;
        };
        ComputedFields: never;
        Insert: {
          arquivo_url?: string | null;
          created_at?: string;
          id?: string;
          status?: string;
          tamanho_bytes?: number | null;
          tenant_id: string;
          tipo: string;
        };
        Update: {
          arquivo_url?: string | null;
          created_at?: string;
          id?: string;
          status?: string;
          tamanho_bytes?: number | null;
          tenant_id?: string;
          tipo?: string;
        };
        Relationships: [
          {
            foreignKeyName: "backup_logs_tenant_id_fkey";
            columns: ["tenant_id"];
            isOneToOne: false;
            referencedRelation: "tenants";
            referencedColumns: ["id"];
          },
        ];
      };
      bonus_apurados: {
        Row: {
          bonus_centavos: number;
          created_at: string;
          id: string;
          pago_em: string | null;
          periodo_fim: string;
          periodo_inicio: string;
          regra_id: string;
          status: string;
          tenant_id: string;
          valor_metrica: number;
          vendedor_id: string;
        };
        ComputedFields: never;
        Insert: {
          bonus_centavos: number;
          created_at?: string;
          id?: string;
          pago_em?: string | null;
          periodo_fim: string;
          periodo_inicio: string;
          regra_id: string;
          status?: string;
          tenant_id: string;
          valor_metrica?: number;
          vendedor_id: string;
        };
        Update: {
          bonus_centavos?: number;
          created_at?: string;
          id?: string;
          pago_em?: string | null;
          periodo_fim?: string;
          periodo_inicio?: string;
          regra_id?: string;
          status?: string;
          tenant_id?: string;
          valor_metrica?: number;
          vendedor_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "bonus_apurados_regra_id_fkey";
            columns: ["regra_id"];
            isOneToOne: false;
            referencedRelation: "bonus_regras";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "bonus_apurados_tenant_id_fkey";
            columns: ["tenant_id"];
            isOneToOne: false;
            referencedRelation: "tenants";
            referencedColumns: ["id"];
          },
        ];
      };
      bonus_regras: {
        Row: {
          ativo: boolean;
          bonus_centavos: number;
          created_at: string;
          id: string;
          limite: number;
          metrica: string;
          nome: string;
          periodo: string;
          tenant_id: string;
        };
        ComputedFields: never;
        Insert: {
          ativo?: boolean;
          bonus_centavos: number;
          created_at?: string;
          id?: string;
          limite: number;
          metrica: string;
          nome: string;
          periodo: string;
          tenant_id: string;
        };
        Update: {
          ativo?: boolean;
          bonus_centavos?: number;
          created_at?: string;
          id?: string;
          limite?: number;
          metrica?: string;
          nome?: string;
          periodo?: string;
          tenant_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "bonus_regras_tenant_id_fkey";
            columns: ["tenant_id"];
            isOneToOne: false;
            referencedRelation: "tenants";
            referencedColumns: ["id"];
          },
        ];
      };
      caixa_movimentacoes: {
        Row: {
          created_at: string;
          descricao: string | null;
          id: string;
          loja_id: string;
          sessao_id: string;
          tenant_id: string;
          tipo: string;
          valor: number;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          descricao?: string | null;
          id?: string;
          loja_id: string;
          sessao_id: string;
          tenant_id: string;
          tipo: string;
          valor: number;
        };
        Update: {
          created_at?: string;
          descricao?: string | null;
          id?: string;
          loja_id?: string;
          sessao_id?: string;
          tenant_id?: string;
          tipo?: string;
          valor?: number;
        };
        Relationships: [
          {
            foreignKeyName: "caixa_movimentacoes_loja_id_fkey";
            columns: ["loja_id"];
            isOneToOne: false;
            referencedRelation: "lojas";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "caixa_movimentacoes_sessao_id_fkey";
            columns: ["sessao_id"];
            isOneToOne: false;
            referencedRelation: "caixa_sessoes";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "caixa_movimentacoes_tenant_id_fkey";
            columns: ["tenant_id"];
            isOneToOne: false;
            referencedRelation: "tenants";
            referencedColumns: ["id"];
          },
        ];
      };
      caixa_sessoes: {
        Row: {
          aberto_em: string;
          audit_log: Json | null;
          created_at: string;
          diferenca: number | null;
          fechado_em: string | null;
          id: string;
          loja_id: string;
          reaberto_em: string | null;
          reaberto_por: string | null;
          saldo_declarado: number | null;
          saldo_final: number | null;
          saldo_inicial: number;
          status: string;
          tenant_id: string;
          usuario_id: string;
        };
        ComputedFields: never;
        Insert: {
          aberto_em?: string;
          audit_log?: Json | null;
          created_at?: string;
          diferenca?: number | null;
          fechado_em?: string | null;
          id?: string;
          loja_id: string;
          reaberto_em?: string | null;
          reaberto_por?: string | null;
          saldo_declarado?: number | null;
          saldo_final?: number | null;
          saldo_inicial?: number;
          status?: string;
          tenant_id: string;
          usuario_id: string;
        };
        Update: {
          aberto_em?: string;
          audit_log?: Json | null;
          created_at?: string;
          diferenca?: number | null;
          fechado_em?: string | null;
          id?: string;
          loja_id?: string;
          reaberto_em?: string | null;
          reaberto_por?: string | null;
          saldo_declarado?: number | null;
          saldo_final?: number | null;
          saldo_inicial?: number;
          status?: string;
          tenant_id?: string;
          usuario_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "caixa_sessoes_loja_id_fkey";
            columns: ["loja_id"];
            isOneToOne: false;
            referencedRelation: "lojas";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "caixa_sessoes_tenant_id_fkey";
            columns: ["tenant_id"];
            isOneToOne: false;
            referencedRelation: "tenants";
            referencedColumns: ["id"];
          },
        ];
      };
      campanhas: {
        Row: {
          agendado_para: string | null;
          created_at: string | null;
          id: string;
          mensagem_base: string;
          nome: string;
          segmentacao: string;
          status: string | null;
          tenant_id: string;
          updated_at: string | null;
          usar_ia: boolean | null;
        };
        ComputedFields: never;
        Insert: {
          agendado_para?: string | null;
          created_at?: string | null;
          id?: string;
          mensagem_base: string;
          nome: string;
          segmentacao: string;
          status?: string | null;
          tenant_id: string;
          updated_at?: string | null;
          usar_ia?: boolean | null;
        };
        Update: {
          agendado_para?: string | null;
          created_at?: string | null;
          id?: string;
          mensagem_base?: string;
          nome?: string;
          segmentacao?: string;
          status?: string | null;
          tenant_id?: string;
          updated_at?: string | null;
          usar_ia?: boolean | null;
        };
        Relationships: [];
      };
      cancellation_requests: {
        Row: {
          created_at: string;
          data_efetivacao: string | null;
          feedback: string | null;
          id: string;
          motivo: string;
          observacao_interna: string | null;
          processado_em: string | null;
          processado_por: string | null;
          solicitado_por: string;
          status: string;
          tenant_id: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          data_efetivacao?: string | null;
          feedback?: string | null;
          id?: string;
          motivo: string;
          observacao_interna?: string | null;
          processado_em?: string | null;
          processado_por?: string | null;
          solicitado_por: string;
          status?: string;
          tenant_id: string;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          data_efetivacao?: string | null;
          feedback?: string | null;
          id?: string;
          motivo?: string;
          observacao_interna?: string | null;
          processado_em?: string | null;
          processado_por?: string | null;
          solicitado_por?: string;
          status?: string;
          tenant_id?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      catalogo_config: {
        Row: {
          ativo: boolean;
          banner_url: string | null;
          cor_primaria: string | null;
          created_at: string;
          descricao: string | null;
          endereco: string | null;
          id: string;
          instagram: string | null;
          logo_url: string | null;
          loja_id: string;
          mostrar_estoque: boolean;
          mostrar_preco: boolean;
          slug: string;
          tenant_id: string;
          titulo: string | null;
          updated_at: string;
          whatsapp_pedido: string | null;
        };
        ComputedFields: never;
        Insert: {
          ativo?: boolean;
          banner_url?: string | null;
          cor_primaria?: string | null;
          created_at?: string;
          descricao?: string | null;
          endereco?: string | null;
          id?: string;
          instagram?: string | null;
          logo_url?: string | null;
          loja_id: string;
          mostrar_estoque?: boolean;
          mostrar_preco?: boolean;
          slug: string;
          tenant_id: string;
          titulo?: string | null;
          updated_at?: string;
          whatsapp_pedido?: string | null;
        };
        Update: {
          ativo?: boolean;
          banner_url?: string | null;
          cor_primaria?: string | null;
          created_at?: string;
          descricao?: string | null;
          endereco?: string | null;
          id?: string;
          instagram?: string | null;
          logo_url?: string | null;
          loja_id?: string;
          mostrar_estoque?: boolean;
          mostrar_preco?: boolean;
          slug?: string;
          tenant_id?: string;
          titulo?: string | null;
          updated_at?: string;
          whatsapp_pedido?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "catalogo_config_loja_id_fkey";
            columns: ["loja_id"];
            isOneToOne: true;
            referencedRelation: "lojas";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "catalogo_config_tenant_id_fkey";
            columns: ["tenant_id"];
            isOneToOne: false;
            referencedRelation: "tenants";
            referencedColumns: ["id"];
          },
        ];
      };
      categorias: {
        Row: {
          ativa: boolean | null;
          created_at: string;
          id: string;
          nome: string;
          tenant_id: string;
        };
        ComputedFields: never;
        Insert: {
          ativa?: boolean | null;
          created_at?: string;
          id?: string;
          nome: string;
          tenant_id: string;
        };
        Update: {
          ativa?: boolean | null;
          created_at?: string;
          id?: string;
          nome?: string;
          tenant_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "categorias_tenant_id_fkey";
            columns: ["tenant_id"];
            isOneToOne: false;
            referencedRelation: "tenants";
            referencedColumns: ["id"];
          },
        ];
      };
      chamados: {
        Row: {
          anexos: NonNullable<Json>;
          categoria: string;
          created_at: string;
          descricao: string;
          id: string;
          modulo: string | null;
          numero: number;
          passos: string | null;
          resolved_at: string | null;
          status: string;
          tenant_id: string | null;
          titulo: string;
          updated_at: string;
          usuario_id: string;
        };
        ComputedFields: never;
        Insert: {
          anexos?: NonNullable<Json>;
          categoria: string;
          created_at?: string;
          descricao: string;
          id?: string;
          modulo?: string | null;
          numero?: number;
          passos?: string | null;
          resolved_at?: string | null;
          status?: string;
          tenant_id?: string | null;
          titulo: string;
          updated_at?: string;
          usuario_id: string;
        };
        Update: {
          anexos?: NonNullable<Json>;
          categoria?: string;
          created_at?: string;
          descricao?: string;
          id?: string;
          modulo?: string | null;
          numero?: number;
          passos?: string | null;
          resolved_at?: string | null;
          status?: string;
          tenant_id?: string | null;
          titulo?: string;
          updated_at?: string;
          usuario_id?: string;
        };
        Relationships: [];
      };
      cliente_segmento: {
        Row: {
          cliente_id: string;
          created_at: string;
          id: string;
          origem: string | null;
          segmento_id: string;
          tenant_id: string;
        };
        ComputedFields: never;
        Insert: {
          cliente_id: string;
          created_at?: string;
          id?: string;
          origem?: string | null;
          segmento_id: string;
          tenant_id: string;
        };
        Update: {
          cliente_id?: string;
          created_at?: string;
          id?: string;
          origem?: string | null;
          segmento_id?: string;
          tenant_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "cliente_segmento_cliente_id_fkey";
            columns: ["cliente_id"];
            isOneToOne: false;
            referencedRelation: "clientes";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "cliente_segmento_segmento_id_fkey";
            columns: ["segmento_id"];
            isOneToOne: false;
            referencedRelation: "segmentos";
            referencedColumns: ["id"];
          },
        ];
      };
      clientes: {
        Row: {
          aceita_marketing: boolean;
          created_at: string;
          data_nascimento: string | null;
          documento: string | null;
          email: string | null;
          endereco: Json | null;
          frequencia_score: number | null;
          id: string;
          inadimplente: boolean | null;
          limite_credito: number | null;
          metadata: Json | null;
          nivel_fidelidade_id: string | null;
          nome: string;
          previsao_recompra: string | null;
          probabilidade_recompra: number | null;
          proxima_compra_prevista: string | null;
          recencia_score: number | null;
          rfv_atualizado_em: string | null;
          saldo_fidelidade: number | null;
          score_rfv: Json | null;
          segmento: string | null;
          tenant_id: string;
          ticket_medio: number | null;
          total_acumulado_vendas: number | null;
          total_compras: number | null;
          ultima_compra: string | null;
          updated_at: string;
          valor_score: number | null;
          vendas_count: number | null;
          whatsapp: string | null;
        };
        ComputedFields: never;
        Insert: {
          aceita_marketing?: boolean;
          created_at?: string;
          data_nascimento?: string | null;
          documento?: string | null;
          email?: string | null;
          endereco?: Json | null;
          frequencia_score?: number | null;
          id?: string;
          inadimplente?: boolean | null;
          limite_credito?: number | null;
          metadata?: Json | null;
          nivel_fidelidade_id?: string | null;
          nome: string;
          previsao_recompra?: string | null;
          probabilidade_recompra?: number | null;
          proxima_compra_prevista?: string | null;
          recencia_score?: number | null;
          rfv_atualizado_em?: string | null;
          saldo_fidelidade?: number | null;
          score_rfv?: Json | null;
          segmento?: string | null;
          tenant_id: string;
          ticket_medio?: number | null;
          total_acumulado_vendas?: number | null;
          total_compras?: number | null;
          ultima_compra?: string | null;
          updated_at?: string;
          valor_score?: number | null;
          vendas_count?: number | null;
          whatsapp?: string | null;
        };
        Update: {
          aceita_marketing?: boolean;
          created_at?: string;
          data_nascimento?: string | null;
          documento?: string | null;
          email?: string | null;
          endereco?: Json | null;
          frequencia_score?: number | null;
          id?: string;
          inadimplente?: boolean | null;
          limite_credito?: number | null;
          metadata?: Json | null;
          nivel_fidelidade_id?: string | null;
          nome?: string;
          previsao_recompra?: string | null;
          probabilidade_recompra?: number | null;
          proxima_compra_prevista?: string | null;
          recencia_score?: number | null;
          rfv_atualizado_em?: string | null;
          saldo_fidelidade?: number | null;
          score_rfv?: Json | null;
          segmento?: string | null;
          tenant_id?: string;
          ticket_medio?: number | null;
          total_acumulado_vendas?: number | null;
          total_compras?: number | null;
          ultima_compra?: string | null;
          updated_at?: string;
          valor_score?: number | null;
          vendas_count?: number | null;
          whatsapp?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "clientes_nivel_fidelidade_id_fkey";
            columns: ["nivel_fidelidade_id"];
            isOneToOne: false;
            referencedRelation: "niveis_fidelidade";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "clientes_tenant_id_fkey";
            columns: ["tenant_id"];
            isOneToOne: false;
            referencedRelation: "tenants";
            referencedColumns: ["id"];
          },
        ];
      };
      comissoes: {
        Row: {
          created_at: string;
          data_pagamento: string | null;
          id: string;
          paga: boolean | null;
          status: string | null;
          tenant_id: string;
          valor: number;
          venda_id: string;
          vendedor_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          data_pagamento?: string | null;
          id?: string;
          paga?: boolean | null;
          status?: string | null;
          tenant_id: string;
          valor: number;
          venda_id: string;
          vendedor_id: string;
        };
        Update: {
          created_at?: string;
          data_pagamento?: string | null;
          id?: string;
          paga?: boolean | null;
          status?: string | null;
          tenant_id?: string;
          valor?: number;
          venda_id?: string;
          vendedor_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "comissoes_tenant_id_fkey";
            columns: ["tenant_id"];
            isOneToOne: false;
            referencedRelation: "tenants";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "comissoes_venda_id_fkey";
            columns: ["venda_id"];
            isOneToOne: false;
            referencedRelation: "vendas";
            referencedColumns: ["id"];
          },
        ];
      };
      compras: {
        Row: {
          chave_acesso_nota: string | null;
          created_at: string;
          data_compra: string;
          fornecedor_id: string | null;
          id: string;
          loja_id: string | null;
          numero_nota_fiscal: string | null;
          observacoes: string | null;
          possui_documento_fiscal: boolean;
          processada: boolean;
          tenant_id: string;
          updated_at: string;
          usuario_id: string | null;
          valor_total_cents: number;
          xml_url: string | null;
        };
        ComputedFields: never;
        Insert: {
          chave_acesso_nota?: string | null;
          created_at?: string;
          data_compra?: string;
          fornecedor_id?: string | null;
          id?: string;
          loja_id?: string | null;
          numero_nota_fiscal?: string | null;
          observacoes?: string | null;
          possui_documento_fiscal?: boolean;
          processada?: boolean;
          tenant_id: string;
          updated_at?: string;
          usuario_id?: string | null;
          valor_total_cents?: number;
          xml_url?: string | null;
        };
        Update: {
          chave_acesso_nota?: string | null;
          created_at?: string;
          data_compra?: string;
          fornecedor_id?: string | null;
          id?: string;
          loja_id?: string | null;
          numero_nota_fiscal?: string | null;
          observacoes?: string | null;
          possui_documento_fiscal?: boolean;
          processada?: boolean;
          tenant_id?: string;
          updated_at?: string;
          usuario_id?: string | null;
          valor_total_cents?: number;
          xml_url?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "compras_fornecedor_id_fkey";
            columns: ["fornecedor_id"];
            isOneToOne: false;
            referencedRelation: "fornecedores";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "compras_loja_id_fkey";
            columns: ["loja_id"];
            isOneToOne: false;
            referencedRelation: "lojas";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "compras_tenant_id_fkey";
            columns: ["tenant_id"];
            isOneToOne: false;
            referencedRelation: "tenants";
            referencedColumns: ["id"];
          },
        ];
      };
      compras_itens: {
        Row: {
          compra_id: string;
          created_at: string;
          custo_unitario_cents: number;
          id: string;
          quantidade: number;
          tenant_id: string;
          variante_id: string;
        };
        ComputedFields: never;
        Insert: {
          compra_id: string;
          created_at?: string;
          custo_unitario_cents: number;
          id?: string;
          quantidade: number;
          tenant_id: string;
          variante_id: string;
        };
        Update: {
          compra_id?: string;
          created_at?: string;
          custo_unitario_cents?: number;
          id?: string;
          quantidade?: number;
          tenant_id?: string;
          variante_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "compras_itens_compra_id_fkey";
            columns: ["compra_id"];
            isOneToOne: false;
            referencedRelation: "compras";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "compras_itens_tenant_id_fkey";
            columns: ["tenant_id"];
            isOneToOne: false;
            referencedRelation: "tenants";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "compras_itens_variante_id_fkey";
            columns: ["variante_id"];
            isOneToOne: false;
            referencedRelation: "produto_variantes";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "compras_itens_variante_id_fkey";
            columns: ["variante_id"];
            isOneToOne: false;
            referencedRelation: "variantes_disponiveis";
            referencedColumns: ["id"];
          },
        ];
      };
      configuracoes_crediario: {
        Row: {
          created_at: string;
          id: string;
          juros_mensal_pct: number;
          multa_pct: number;
          tenant_id: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: string;
          juros_mensal_pct?: number;
          multa_pct?: number;
          tenant_id: string;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          juros_mensal_pct?: number;
          multa_pct?: number;
          tenant_id?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "configuracoes_crediario_tenant_id_fkey";
            columns: ["tenant_id"];
            isOneToOne: true;
            referencedRelation: "tenants";
            referencedColumns: ["id"];
          },
        ];
      };
      configuracoes_fidelidade: {
        Row: {
          cashback_percentual: number | null;
          created_at: string | null;
          estorno_automatico: boolean;
          id: string;
          loja_id: string | null;
          modo_fidelidade: string | null;
          pontos_por_real: number | null;
          tenant_id: string | null;
          updated_at: string | null;
          validade_dias: number | null;
        };
        ComputedFields: never;
        Insert: {
          cashback_percentual?: number | null;
          created_at?: string | null;
          estorno_automatico?: boolean;
          id?: string;
          loja_id?: string | null;
          modo_fidelidade?: string | null;
          pontos_por_real?: number | null;
          tenant_id?: string | null;
          updated_at?: string | null;
          validade_dias?: number | null;
        };
        Update: {
          cashback_percentual?: number | null;
          created_at?: string | null;
          estorno_automatico?: boolean;
          id?: string;
          loja_id?: string | null;
          modo_fidelidade?: string | null;
          pontos_por_real?: number | null;
          tenant_id?: string | null;
          updated_at?: string | null;
          validade_dias?: number | null;
        };
        Relationships: [
          {
            foreignKeyName: "configuracoes_fidelidade_loja_id_fkey";
            columns: ["loja_id"];
            isOneToOne: false;
            referencedRelation: "lojas";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "configuracoes_fidelidade_tenant_id_fkey";
            columns: ["tenant_id"];
            isOneToOne: false;
            referencedRelation: "tenants";
            referencedColumns: ["id"];
          },
        ];
      };
      configuracoes_fiscais: {
        Row: {
          ambiente: string;
          ativo: boolean;
          bairro: string | null;
          cep: string | null;
          certificado_status: string;
          certificado_validade: string | null;
          cidade: string | null;
          cnpj: string;
          complemento: string | null;
          contingencia_manual: boolean;
          created_at: string;
          focus_nfe_empresa_id: string | null;
          ibs_cbs_habilitado: boolean;
          id: string;
          inscricao_estadual: string | null;
          limite_notas_mes: number;
          logradouro: string | null;
          nome_fantasia: string | null;
          notas_emitidas_mes_atual: number;
          numero: string | null;
          razao_social: string;
          regime_tributario: string;
          tenant_id: string;
          uf: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          ambiente?: string;
          ativo?: boolean;
          bairro?: string | null;
          cep?: string | null;
          certificado_status?: string;
          certificado_validade?: string | null;
          cidade?: string | null;
          cnpj: string;
          complemento?: string | null;
          contingencia_manual?: boolean;
          created_at?: string;
          focus_nfe_empresa_id?: string | null;
          ibs_cbs_habilitado?: boolean;
          id?: string;
          inscricao_estadual?: string | null;
          limite_notas_mes?: number;
          logradouro?: string | null;
          nome_fantasia?: string | null;
          notas_emitidas_mes_atual?: number;
          numero?: string | null;
          razao_social: string;
          regime_tributario: string;
          tenant_id: string;
          uf: string;
          updated_at?: string;
        };
        Update: {
          ambiente?: string;
          ativo?: boolean;
          bairro?: string | null;
          cep?: string | null;
          certificado_status?: string;
          certificado_validade?: string | null;
          cidade?: string | null;
          cnpj?: string;
          complemento?: string | null;
          contingencia_manual?: boolean;
          created_at?: string;
          focus_nfe_empresa_id?: string | null;
          ibs_cbs_habilitado?: boolean;
          id?: string;
          inscricao_estadual?: string | null;
          limite_notas_mes?: number;
          logradouro?: string | null;
          nome_fantasia?: string | null;
          notas_emitidas_mes_atual?: number;
          numero?: string | null;
          razao_social?: string;
          regime_tributario?: string;
          tenant_id?: string;
          uf?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "configuracoes_fiscais_tenant_id_fkey";
            columns: ["tenant_id"];
            isOneToOne: true;
            referencedRelation: "tenants";
            referencedColumns: ["id"];
          },
        ];
      };
      configuracoes_nps: {
        Row: {
          ativo: boolean | null;
          created_at: string | null;
          dias_pos_venda: number | null;
          id: string;
          mensagem_template: string | null;
          tenant_id: string | null;
          updated_at: string | null;
        };
        ComputedFields: never;
        Insert: {
          ativo?: boolean | null;
          created_at?: string | null;
          dias_pos_venda?: number | null;
          id?: string;
          mensagem_template?: string | null;
          tenant_id?: string | null;
          updated_at?: string | null;
        };
        Update: {
          ativo?: boolean | null;
          created_at?: string | null;
          dias_pos_venda?: number | null;
          id?: string;
          mensagem_template?: string | null;
          tenant_id?: string | null;
          updated_at?: string | null;
        };
        Relationships: [];
      };
      configuracoes_zapi: {
        Row: {
          client_token: string | null;
          created_at: string | null;
          ia_ativa: boolean;
          id: string;
          instance_id: string;
          is_active: boolean | null;
          loja_id: string | null;
          modo: string;
          numero_whatsapp: string | null;
          tenant_id: string;
          token: string;
          updated_at: string | null;
          webhook_secret: string | null;
        };
        ComputedFields: never;
        Insert: {
          client_token?: string | null;
          created_at?: string | null;
          ia_ativa?: boolean;
          id?: string;
          instance_id: string;
          is_active?: boolean | null;
          loja_id?: string | null;
          modo?: string;
          numero_whatsapp?: string | null;
          tenant_id: string;
          token: string;
          updated_at?: string | null;
          webhook_secret?: string | null;
        };
        Update: {
          client_token?: string | null;
          created_at?: string | null;
          ia_ativa?: boolean;
          id?: string;
          instance_id?: string;
          is_active?: boolean | null;
          loja_id?: string | null;
          modo?: string;
          numero_whatsapp?: string | null;
          tenant_id?: string;
          token?: string;
          updated_at?: string | null;
          webhook_secret?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "configuracoes_zapi_loja_id_fkey";
            columns: ["loja_id"];
            isOneToOne: false;
            referencedRelation: "lojas";
            referencedColumns: ["id"];
          },
        ];
      };
      contador_access_logs: {
        Row: {
          action: string;
          contador_email: string;
          created_at: string;
          id: string;
          ip: unknown;
          tenant_id: string;
        };
        ComputedFields: never;
        Insert: {
          action: string;
          contador_email: string;
          created_at?: string;
          id?: string;
          ip?: unknown;
          tenant_id: string;
        };
        Update: {
          action?: string;
          contador_email?: string;
          created_at?: string;
          id?: string;
          ip?: unknown;
          tenant_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "contador_access_logs_tenant_id_fkey";
            columns: ["tenant_id"];
            isOneToOne: false;
            referencedRelation: "tenants";
            referencedColumns: ["id"];
          },
        ];
      };
      crediario_parcelas: {
        Row: {
          cliente_id: string | null;
          created_at: string | null;
          data_pagamento: string | null;
          data_vencimento: string;
          dias_atraso: number;
          id: string;
          juros_mensal_pct_aplicado: number | null;
          lembrete_1d_enviado: boolean | null;
          lembrete_3d_enviado: boolean | null;
          lembrete_atraso_enviado: boolean;
          lembrete_hoje_enviado: boolean;
          link_boleto: string | null;
          link_pix: string | null;
          multa_pct_aplicada: number | null;
          numero_parcela: number;
          status: Database["public"]["Enums"]["status_parcela"];
          tenant_id: string | null;
          token_whatsapp: string | null;
          updated_at: string | null;
          valor: number;
          valor_juros: number;
          valor_multa: number;
          valor_pago: number | null;
          venda_id: string | null;
        };
        ComputedFields: never;
        Insert: {
          cliente_id?: string | null;
          created_at?: string | null;
          data_pagamento?: string | null;
          data_vencimento: string;
          dias_atraso?: number;
          id?: string;
          juros_mensal_pct_aplicado?: number | null;
          lembrete_1d_enviado?: boolean | null;
          lembrete_3d_enviado?: boolean | null;
          lembrete_atraso_enviado?: boolean;
          lembrete_hoje_enviado?: boolean;
          link_boleto?: string | null;
          link_pix?: string | null;
          multa_pct_aplicada?: number | null;
          numero_parcela: number;
          status?: Database["public"]["Enums"]["status_parcela"];
          tenant_id?: string | null;
          token_whatsapp?: string | null;
          updated_at?: string | null;
          valor: number;
          valor_juros?: number;
          valor_multa?: number;
          valor_pago?: number | null;
          venda_id?: string | null;
        };
        Update: {
          cliente_id?: string | null;
          created_at?: string | null;
          data_pagamento?: string | null;
          data_vencimento?: string;
          dias_atraso?: number;
          id?: string;
          juros_mensal_pct_aplicado?: number | null;
          lembrete_1d_enviado?: boolean | null;
          lembrete_3d_enviado?: boolean | null;
          lembrete_atraso_enviado?: boolean;
          lembrete_hoje_enviado?: boolean;
          link_boleto?: string | null;
          link_pix?: string | null;
          multa_pct_aplicada?: number | null;
          numero_parcela?: number;
          status?: Database["public"]["Enums"]["status_parcela"];
          tenant_id?: string | null;
          token_whatsapp?: string | null;
          updated_at?: string | null;
          valor?: number;
          valor_juros?: number;
          valor_multa?: number;
          valor_pago?: number | null;
          venda_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "crediario_parcelas_cliente_id_fkey";
            columns: ["cliente_id"];
            isOneToOne: false;
            referencedRelation: "clientes";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "crediario_parcelas_tenant_id_fkey";
            columns: ["tenant_id"];
            isOneToOne: false;
            referencedRelation: "tenants";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "crediario_parcelas_venda_id_fkey";
            columns: ["venda_id"];
            isOneToOne: false;
            referencedRelation: "vendas";
            referencedColumns: ["id"];
          },
        ];
      };
      credito_cliente: {
        Row: {
          cliente_id: string;
          id: string;
          saldo: number | null;
          tenant_id: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          cliente_id: string;
          id?: string;
          saldo?: number | null;
          tenant_id: string;
          updated_at?: string;
        };
        Update: {
          cliente_id?: string;
          id?: string;
          saldo?: number | null;
          tenant_id?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "credito_cliente_cliente_id_fkey";
            columns: ["cliente_id"];
            isOneToOne: false;
            referencedRelation: "clientes";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "credito_cliente_tenant_id_fkey";
            columns: ["tenant_id"];
            isOneToOne: false;
            referencedRelation: "tenants";
            referencedColumns: ["id"];
          },
        ];
      };
      credito_movimentos: {
        Row: {
          cliente_id: string;
          created_at: string;
          id: string;
          motivo: string | null;
          tenant_id: string;
          tipo: string;
          valor: number;
          venda_id: string | null;
        };
        ComputedFields: never;
        Insert: {
          cliente_id: string;
          created_at?: string;
          id?: string;
          motivo?: string | null;
          tenant_id: string;
          tipo: string;
          valor: number;
          venda_id?: string | null;
        };
        Update: {
          cliente_id?: string;
          created_at?: string;
          id?: string;
          motivo?: string | null;
          tenant_id?: string;
          tipo?: string;
          valor?: number;
          venda_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "credito_movimentos_cliente_id_fkey";
            columns: ["cliente_id"];
            isOneToOne: false;
            referencedRelation: "clientes";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "credito_movimentos_tenant_id_fkey";
            columns: ["tenant_id"];
            isOneToOne: false;
            referencedRelation: "tenants";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "credito_movimentos_venda_id_fkey";
            columns: ["venda_id"];
            isOneToOne: false;
            referencedRelation: "vendas";
            referencedColumns: ["id"];
          },
        ];
      };
      crm_funil_etapas: {
        Row: {
          cor: string | null;
          created_at: string | null;
          id: string;
          nome: string;
          ordem: number;
          tenant_id: string | null;
        };
        ComputedFields: never;
        Insert: {
          cor?: string | null;
          created_at?: string | null;
          id?: string;
          nome: string;
          ordem: number;
          tenant_id?: string | null;
        };
        Update: {
          cor?: string | null;
          created_at?: string | null;
          id?: string;
          nome?: string;
          ordem?: number;
          tenant_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "crm_funil_etapas_tenant_id_fkey";
            columns: ["tenant_id"];
            isOneToOne: false;
            referencedRelation: "lojas";
            referencedColumns: ["id"];
          },
        ];
      };
      crm_oportunidades: {
        Row: {
          cliente_id: string | null;
          created_at: string | null;
          data_fechamento_estimada: string | null;
          descricao: string | null;
          etapa_id: string | null;
          id: string;
          ordem_na_etapa: number | null;
          prioridade: string | null;
          status: string | null;
          tenant_id: string | null;
          titulo: string;
          updated_at: string | null;
          valor_estimado: number | null;
          vendedor_id: string | null;
        };
        ComputedFields: never;
        Insert: {
          cliente_id?: string | null;
          created_at?: string | null;
          data_fechamento_estimada?: string | null;
          descricao?: string | null;
          etapa_id?: string | null;
          id?: string;
          ordem_na_etapa?: number | null;
          prioridade?: string | null;
          status?: string | null;
          tenant_id?: string | null;
          titulo: string;
          updated_at?: string | null;
          valor_estimado?: number | null;
          vendedor_id?: string | null;
        };
        Update: {
          cliente_id?: string | null;
          created_at?: string | null;
          data_fechamento_estimada?: string | null;
          descricao?: string | null;
          etapa_id?: string | null;
          id?: string;
          ordem_na_etapa?: number | null;
          prioridade?: string | null;
          status?: string | null;
          tenant_id?: string | null;
          titulo?: string;
          updated_at?: string | null;
          valor_estimado?: number | null;
          vendedor_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "crm_oportunidades_cliente_id_fkey";
            columns: ["cliente_id"];
            isOneToOne: false;
            referencedRelation: "clientes";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "crm_oportunidades_etapa_id_fkey";
            columns: ["etapa_id"];
            isOneToOne: false;
            referencedRelation: "crm_funil_etapas";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "crm_oportunidades_tenant_id_fkey";
            columns: ["tenant_id"];
            isOneToOne: false;
            referencedRelation: "lojas";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "crm_oportunidades_vendedor_id_fkey";
            columns: ["vendedor_id"];
            isOneToOne: false;
            referencedRelation: "funcionarios";
            referencedColumns: ["id"];
          },
        ];
      };
      csat_respostas: {
        Row: {
          atendente_id: string | null;
          cliente_id: string | null;
          comentario: string | null;
          created_at: string;
          id: string;
          loja_id: string | null;
          nota: number;
          tenant_id: string;
          token_id: string;
        };
        ComputedFields: never;
        Insert: {
          atendente_id?: string | null;
          cliente_id?: string | null;
          comentario?: string | null;
          created_at?: string;
          id?: string;
          loja_id?: string | null;
          nota: number;
          tenant_id: string;
          token_id: string;
        };
        Update: {
          atendente_id?: string | null;
          cliente_id?: string | null;
          comentario?: string | null;
          created_at?: string;
          id?: string;
          loja_id?: string | null;
          nota?: number;
          tenant_id?: string;
          token_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "csat_respostas_atendente_id_fkey";
            columns: ["atendente_id"];
            isOneToOne: false;
            referencedRelation: "funcionarios";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "csat_respostas_cliente_id_fkey";
            columns: ["cliente_id"];
            isOneToOne: false;
            referencedRelation: "clientes";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "csat_respostas_loja_id_fkey";
            columns: ["loja_id"];
            isOneToOne: false;
            referencedRelation: "lojas";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "csat_respostas_tenant_id_fkey";
            columns: ["tenant_id"];
            isOneToOne: false;
            referencedRelation: "tenants";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "csat_respostas_token_id_fkey";
            columns: ["token_id"];
            isOneToOne: false;
            referencedRelation: "csat_tokens";
            referencedColumns: ["id"];
          },
        ];
      };
      csat_tokens: {
        Row: {
          atendente_id: string | null;
          canal: string | null;
          cliente_id: string | null;
          contexto: string | null;
          created_at: string;
          enviado_em: string | null;
          expira_em: string;
          id: string;
          loja_id: string | null;
          respondido: boolean;
          tenant_id: string;
          token: string;
        };
        ComputedFields: never;
        Insert: {
          atendente_id?: string | null;
          canal?: string | null;
          cliente_id?: string | null;
          contexto?: string | null;
          created_at?: string;
          enviado_em?: string | null;
          expira_em?: string;
          id?: string;
          loja_id?: string | null;
          respondido?: boolean;
          tenant_id: string;
          token?: string;
        };
        Update: {
          atendente_id?: string | null;
          canal?: string | null;
          cliente_id?: string | null;
          contexto?: string | null;
          created_at?: string;
          enviado_em?: string | null;
          expira_em?: string;
          id?: string;
          loja_id?: string | null;
          respondido?: boolean;
          tenant_id?: string;
          token?: string;
        };
        Relationships: [
          {
            foreignKeyName: "csat_tokens_atendente_id_fkey";
            columns: ["atendente_id"];
            isOneToOne: false;
            referencedRelation: "funcionarios";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "csat_tokens_cliente_id_fkey";
            columns: ["cliente_id"];
            isOneToOne: false;
            referencedRelation: "clientes";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "csat_tokens_loja_id_fkey";
            columns: ["loja_id"];
            isOneToOne: false;
            referencedRelation: "lojas";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "csat_tokens_tenant_id_fkey";
            columns: ["tenant_id"];
            isOneToOne: false;
            referencedRelation: "tenants";
            referencedColumns: ["id"];
          },
        ];
      };
      cupom_usos: {
        Row: {
          cliente_id: string | null;
          cupom_id: string;
          discount_amount: number;
          id: string;
          tenant_id: string;
          used_at: string;
          venda_id: string | null;
        };
        ComputedFields: never;
        Insert: {
          cliente_id?: string | null;
          cupom_id: string;
          discount_amount: number;
          id?: string;
          tenant_id: string;
          used_at?: string;
          venda_id?: string | null;
        };
        Update: {
          cliente_id?: string | null;
          cupom_id?: string;
          discount_amount?: number;
          id?: string;
          tenant_id?: string;
          used_at?: string;
          venda_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "cupom_usos_cliente_id_fkey";
            columns: ["cliente_id"];
            isOneToOne: false;
            referencedRelation: "clientes";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "cupom_usos_cupom_id_fkey";
            columns: ["cupom_id"];
            isOneToOne: false;
            referencedRelation: "cupons";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "cupom_usos_tenant_id_fkey";
            columns: ["tenant_id"];
            isOneToOne: false;
            referencedRelation: "tenants";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "cupom_usos_venda_id_fkey";
            columns: ["venda_id"];
            isOneToOne: false;
            referencedRelation: "vendas";
            referencedColumns: ["id"];
          },
        ];
      };
      cupons: {
        Row: {
          channel: string | null;
          cliente_id: string | null;
          codigo: string;
          created_at: string;
          discount_type: string;
          discount_value: number;
          id: string;
          loja_id: string | null;
          message: string | null;
          min_purchase: number | null;
          nome: string;
          status: string | null;
          tenant_id: string;
          trigger_type: string;
          updated_at: string;
          usage_count: number | null;
          usage_limit: number | null;
          validity_date: string | null;
          validity_days: number | null;
        };
        ComputedFields: never;
        Insert: {
          channel?: string | null;
          cliente_id?: string | null;
          codigo: string;
          created_at?: string;
          discount_type: string;
          discount_value: number;
          id?: string;
          loja_id?: string | null;
          message?: string | null;
          min_purchase?: number | null;
          nome: string;
          status?: string | null;
          tenant_id: string;
          trigger_type: string;
          updated_at?: string;
          usage_count?: number | null;
          usage_limit?: number | null;
          validity_date?: string | null;
          validity_days?: number | null;
        };
        Update: {
          channel?: string | null;
          cliente_id?: string | null;
          codigo?: string;
          created_at?: string;
          discount_type?: string;
          discount_value?: number;
          id?: string;
          loja_id?: string | null;
          message?: string | null;
          min_purchase?: number | null;
          nome?: string;
          status?: string | null;
          tenant_id?: string;
          trigger_type?: string;
          updated_at?: string;
          usage_count?: number | null;
          usage_limit?: number | null;
          validity_date?: string | null;
          validity_days?: number | null;
        };
        Relationships: [
          {
            foreignKeyName: "cupons_cliente_id_fkey";
            columns: ["cliente_id"];
            isOneToOne: false;
            referencedRelation: "clientes";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "cupons_loja_id_fkey";
            columns: ["loja_id"];
            isOneToOne: false;
            referencedRelation: "lojas";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "cupons_tenant_id_fkey";
            columns: ["tenant_id"];
            isOneToOne: false;
            referencedRelation: "tenants";
            referencedColumns: ["id"];
          },
        ];
      };
      custos: {
        Row: {
          ativo: boolean;
          created_at: string;
          id: string;
          nome: string;
          ordem: number;
          tenant_id: string;
          tipo: string;
          updated_at: string;
          valor: number;
        };
        ComputedFields: never;
        Insert: {
          ativo?: boolean;
          created_at?: string;
          id?: string;
          nome: string;
          ordem?: number;
          tenant_id: string;
          tipo: string;
          updated_at?: string;
          valor?: number;
        };
        Update: {
          ativo?: boolean;
          created_at?: string;
          id?: string;
          nome?: string;
          ordem?: number;
          tenant_id?: string;
          tipo?: string;
          updated_at?: string;
          valor?: number;
        };
        Relationships: [];
      };
      dashboard_preferences: {
        Row: {
          created_at: string;
          id: string;
          loja_id: string | null;
          selected_cards: NonNullable<Json>;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: string;
          loja_id?: string | null;
          selected_cards?: NonNullable<Json>;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          loja_id?: string | null;
          selected_cards?: NonNullable<Json>;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "dashboard_preferences_loja_id_fkey";
            columns: ["loja_id"];
            isOneToOne: false;
            referencedRelation: "lojas";
            referencedColumns: ["id"];
          },
        ];
      };
      email_logs: {
        Row: {
          created_at: string | null;
          error_message: string | null;
          id: string;
          recipient_email: string;
          status: string;
          subject: string;
          tenant_id: string | null;
          type: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string | null;
          error_message?: string | null;
          id?: string;
          recipient_email: string;
          status: string;
          subject: string;
          tenant_id?: string | null;
          type: string;
        };
        Update: {
          created_at?: string | null;
          error_message?: string | null;
          id?: string;
          recipient_email?: string;
          status?: string;
          subject?: string;
          tenant_id?: string | null;
          type?: string;
        };
        Relationships: [];
      };
      email_send_log: {
        Row: {
          created_at: string;
          error_message: string | null;
          id: string;
          message_id: string | null;
          metadata: Json | null;
          recipient_email: string;
          status: string;
          template_name: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          error_message?: string | null;
          id?: string;
          message_id?: string | null;
          metadata?: Json | null;
          recipient_email: string;
          status: string;
          template_name: string;
        };
        Update: {
          created_at?: string;
          error_message?: string | null;
          id?: string;
          message_id?: string | null;
          metadata?: Json | null;
          recipient_email?: string;
          status?: string;
          template_name?: string;
        };
        Relationships: [];
      };
      email_send_state: {
        Row: {
          auth_email_ttl_minutes: number;
          batch_size: number;
          id: number;
          retry_after_until: string | null;
          send_delay_ms: number;
          transactional_email_ttl_minutes: number;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          auth_email_ttl_minutes?: number;
          batch_size?: number;
          id?: number;
          retry_after_until?: string | null;
          send_delay_ms?: number;
          transactional_email_ttl_minutes?: number;
          updated_at?: string;
        };
        Update: {
          auth_email_ttl_minutes?: number;
          batch_size?: number;
          id?: number;
          retry_after_until?: string | null;
          send_delay_ms?: number;
          transactional_email_ttl_minutes?: number;
          updated_at?: string;
        };
        Relationships: [];
      };
      email_unsubscribe_tokens: {
        Row: {
          created_at: string;
          email: string;
          id: string;
          token: string;
          used_at: string | null;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          email: string;
          id?: string;
          token: string;
          used_at?: string | null;
        };
        Update: {
          created_at?: string;
          email?: string;
          id?: string;
          token?: string;
          used_at?: string | null;
        };
        Relationships: [];
      };
      encomendas: {
        Row: {
          cliente_id: string;
          created_at: string;
          detalhes: Json | null;
          id: string;
          prazo_entrega: string | null;
          status: string | null;
          tenant_id: string;
          total_estimado: number | null;
        };
        ComputedFields: never;
        Insert: {
          cliente_id: string;
          created_at?: string;
          detalhes?: Json | null;
          id?: string;
          prazo_entrega?: string | null;
          status?: string | null;
          tenant_id: string;
          total_estimado?: number | null;
        };
        Update: {
          cliente_id?: string;
          created_at?: string;
          detalhes?: Json | null;
          id?: string;
          prazo_entrega?: string | null;
          status?: string | null;
          tenant_id?: string;
          total_estimado?: number | null;
        };
        Relationships: [
          {
            foreignKeyName: "encomendas_cliente_id_fkey";
            columns: ["cliente_id"];
            isOneToOne: false;
            referencedRelation: "clientes";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "encomendas_tenant_id_fkey";
            columns: ["tenant_id"];
            isOneToOne: false;
            referencedRelation: "tenants";
            referencedColumns: ["id"];
          },
        ];
      };
      escala_dias: {
        Row: {
          created_at: string;
          data: string;
          funcionario_id: string;
          id: string;
          manual: boolean;
          tenant_id: string;
          tipo: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          data: string;
          funcionario_id: string;
          id?: string;
          manual?: boolean;
          tenant_id: string;
          tipo: string;
        };
        Update: {
          created_at?: string;
          data?: string;
          funcionario_id?: string;
          id?: string;
          manual?: boolean;
          tenant_id?: string;
          tipo?: string;
        };
        Relationships: [
          {
            foreignKeyName: "escala_dias_funcionario_id_fkey";
            columns: ["funcionario_id"];
            isOneToOne: false;
            referencedRelation: "funcionarios";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "escala_dias_tenant_id_fkey";
            columns: ["tenant_id"];
            isOneToOne: false;
            referencedRelation: "tenants";
            referencedColumns: ["id"];
          },
        ];
      };
      estoque_alertas: {
        Row: {
          created_at: string;
          dados: Json | null;
          id: string;
          loja_id: string | null;
          lote_id: string | null;
          mensagem: string | null;
          produto_id: string | null;
          resolvido: boolean | null;
          resolvido_em: string | null;
          resolvido_por: string | null;
          severidade: string;
          tenant_id: string;
          tipo: string;
          titulo: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          dados?: Json | null;
          id?: string;
          loja_id?: string | null;
          lote_id?: string | null;
          mensagem?: string | null;
          produto_id?: string | null;
          resolvido?: boolean | null;
          resolvido_em?: string | null;
          resolvido_por?: string | null;
          severidade?: string;
          tenant_id: string;
          tipo: string;
          titulo: string;
        };
        Update: {
          created_at?: string;
          dados?: Json | null;
          id?: string;
          loja_id?: string | null;
          lote_id?: string | null;
          mensagem?: string | null;
          produto_id?: string | null;
          resolvido?: boolean | null;
          resolvido_em?: string | null;
          resolvido_por?: string | null;
          severidade?: string;
          tenant_id?: string;
          tipo?: string;
          titulo?: string;
        };
        Relationships: [
          {
            foreignKeyName: "estoque_alertas_loja_id_fkey";
            columns: ["loja_id"];
            isOneToOne: false;
            referencedRelation: "lojas";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "estoque_alertas_lote_id_fkey";
            columns: ["lote_id"];
            isOneToOne: false;
            referencedRelation: "produto_lotes";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "estoque_alertas_produto_id_fkey";
            columns: ["produto_id"];
            isOneToOne: false;
            referencedRelation: "produtos";
            referencedColumns: ["id"];
          },
        ];
      };
      estoque_classificacao: {
        Row: {
          calculado_em: string;
          classificacao: string;
          created_at: string;
          estoque_atual: number | null;
          giro_dias: number | null;
          id: string;
          justificativa: string | null;
          produto_id: string;
          recomendacao: string;
          tenant_id: string;
          ultima_venda: string | null;
          updated_at: string;
          vendas_30d: number | null;
        };
        ComputedFields: never;
        Insert: {
          calculado_em?: string;
          classificacao?: string;
          created_at?: string;
          estoque_atual?: number | null;
          giro_dias?: number | null;
          id?: string;
          justificativa?: string | null;
          produto_id: string;
          recomendacao?: string;
          tenant_id: string;
          ultima_venda?: string | null;
          updated_at?: string;
          vendas_30d?: number | null;
        };
        Update: {
          calculado_em?: string;
          classificacao?: string;
          created_at?: string;
          estoque_atual?: number | null;
          giro_dias?: number | null;
          id?: string;
          justificativa?: string | null;
          produto_id?: string;
          recomendacao?: string;
          tenant_id?: string;
          ultima_venda?: string | null;
          updated_at?: string;
          vendas_30d?: number | null;
        };
        Relationships: [];
      };
      extrato_fidelidade: {
        Row: {
          cliente_id: string;
          created_at: string | null;
          data_expiracao: string | null;
          descricao: string | null;
          id: string;
          pontos: number | null;
          tipo: string | null;
          valor: number;
          venda_id: string | null;
        };
        ComputedFields: never;
        Insert: {
          cliente_id: string;
          created_at?: string | null;
          data_expiracao?: string | null;
          descricao?: string | null;
          id?: string;
          pontos?: number | null;
          tipo?: string | null;
          valor: number;
          venda_id?: string | null;
        };
        Update: {
          cliente_id?: string;
          created_at?: string | null;
          data_expiracao?: string | null;
          descricao?: string | null;
          id?: string;
          pontos?: number | null;
          tipo?: string | null;
          valor?: number;
          venda_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "extrato_fidelidade_cliente_id_fkey";
            columns: ["cliente_id"];
            isOneToOne: false;
            referencedRelation: "clientes";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "extrato_fidelidade_venda_id_fkey";
            columns: ["venda_id"];
            isOneToOne: false;
            referencedRelation: "vendas";
            referencedColumns: ["id"];
          },
        ];
      };
      feature_flags: {
        Row: {
          created_at: string;
          enabled: boolean;
          feature: string;
          id: string;
          limit_value: number | null;
          plan: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          enabled?: boolean;
          feature: string;
          id?: string;
          limit_value?: number | null;
          plan: string;
        };
        Update: {
          created_at?: string;
          enabled?: boolean;
          feature?: string;
          id?: string;
          limit_value?: number | null;
          plan?: string;
        };
        Relationships: [];
      };
      fidelidade_movimentos: {
        Row: {
          cliente_id: string;
          created_at: string;
          descricao: string | null;
          id: string;
          pontos: number;
          tenant_id: string;
          venda_id: string | null;
        };
        ComputedFields: never;
        Insert: {
          cliente_id: string;
          created_at?: string;
          descricao?: string | null;
          id?: string;
          pontos: number;
          tenant_id: string;
          venda_id?: string | null;
        };
        Update: {
          cliente_id?: string;
          created_at?: string;
          descricao?: string | null;
          id?: string;
          pontos?: number;
          tenant_id?: string;
          venda_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "fidelidade_movimentos_cliente_id_fkey";
            columns: ["cliente_id"];
            isOneToOne: false;
            referencedRelation: "clientes";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "fidelidade_movimentos_tenant_id_fkey";
            columns: ["tenant_id"];
            isOneToOne: false;
            referencedRelation: "tenants";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "fidelidade_movimentos_venda_id_fkey";
            columns: ["venda_id"];
            isOneToOne: false;
            referencedRelation: "vendas";
            referencedColumns: ["id"];
          },
        ];
      };
      fila_mensagens: {
        Row: {
          agendado_para: string;
          cliente_id: string | null;
          created_at: string;
          enviado_em: string | null;
          id: string;
          mensagem: string;
          prioridade: number | null;
          status: string;
          telefone: string;
          tenant_id: string;
          tentativas: number | null;
        };
        ComputedFields: never;
        Insert: {
          agendado_para?: string;
          cliente_id?: string | null;
          created_at?: string;
          enviado_em?: string | null;
          id?: string;
          mensagem: string;
          prioridade?: number | null;
          status?: string;
          telefone: string;
          tenant_id: string;
          tentativas?: number | null;
        };
        Update: {
          agendado_para?: string;
          cliente_id?: string | null;
          created_at?: string;
          enviado_em?: string | null;
          id?: string;
          mensagem?: string;
          prioridade?: number | null;
          status?: string;
          telefone?: string;
          tenant_id?: string;
          tentativas?: number | null;
        };
        Relationships: [
          {
            foreignKeyName: "fila_mensagens_cliente_id_fkey";
            columns: ["cliente_id"];
            isOneToOne: false;
            referencedRelation: "clientes";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "fila_mensagens_tenant_id_fkey";
            columns: ["tenant_id"];
            isOneToOne: false;
            referencedRelation: "tenants";
            referencedColumns: ["id"];
          },
        ];
      };
      financeiro_metas: {
        Row: {
          created_at: string | null;
          funcionario_id: string | null;
          id: string;
          referencia_mes_ano: string;
          tenant_id: string;
          tipo: string;
          valor_meta: number;
          valor_realizado: number | null;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string | null;
          funcionario_id?: string | null;
          id?: string;
          referencia_mes_ano: string;
          tenant_id: string;
          tipo?: string;
          valor_meta: number;
          valor_realizado?: number | null;
        };
        Update: {
          created_at?: string | null;
          funcionario_id?: string | null;
          id?: string;
          referencia_mes_ano?: string;
          tenant_id?: string;
          tipo?: string;
          valor_meta?: number;
          valor_realizado?: number | null;
        };
        Relationships: [
          {
            foreignKeyName: "financeiro_metas_funcionario_id_fkey";
            columns: ["funcionario_id"];
            isOneToOne: false;
            referencedRelation: "funcionarios";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "financeiro_metas_tenant_id_fkey";
            columns: ["tenant_id"];
            isOneToOne: false;
            referencedRelation: "tenants";
            referencedColumns: ["id"];
          },
        ];
      };
      financeiro_taxas_maquininhas: {
        Row: {
          ativo: boolean | null;
          created_at: string | null;
          id: string;
          metodo: string;
          nome_maquininha: string;
          parcelas: number | null;
          prazo_recebimento_dias: number | null;
          taxa_fixa_centavos: number | null;
          taxa_porcentagem: number;
          tenant_id: string;
        };
        ComputedFields: never;
        Insert: {
          ativo?: boolean | null;
          created_at?: string | null;
          id?: string;
          metodo: string;
          nome_maquininha: string;
          parcelas?: number | null;
          prazo_recebimento_dias?: number | null;
          taxa_fixa_centavos?: number | null;
          taxa_porcentagem: number;
          tenant_id: string;
        };
        Update: {
          ativo?: boolean | null;
          created_at?: string | null;
          id?: string;
          metodo?: string;
          nome_maquininha?: string;
          parcelas?: number | null;
          prazo_recebimento_dias?: number | null;
          taxa_fixa_centavos?: number | null;
          taxa_porcentagem?: number;
          tenant_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "financeiro_taxas_maquininhas_tenant_id_fkey";
            columns: ["tenant_id"];
            isOneToOne: false;
            referencedRelation: "tenants";
            referencedColumns: ["id"];
          },
        ];
      };
      folhas_pagamento: {
        Row: {
          adicional_noturno: number | null;
          ano: number;
          aprovado_por: string | null;
          comissoes: number | null;
          created_at: string;
          funcionario_id: string;
          horas_extras: number | null;
          horas_trabalhadas: number | null;
          id: string;
          inss: number | null;
          irrf: number | null;
          mes: number;
          observacoes: string | null;
          outras_deducoes: number | null;
          outros_proventos: number | null;
          pago_em: string | null;
          salario_base: number;
          salario_liquido: number;
          status: string;
          tenant_id: string;
          total_deducoes: number;
          total_proventos: number;
          vale_refeicao: number | null;
          vale_transporte: number | null;
          valor_horas_extras: number | null;
        };
        ComputedFields: never;
        Insert: {
          adicional_noturno?: number | null;
          ano: number;
          aprovado_por?: string | null;
          comissoes?: number | null;
          created_at?: string;
          funcionario_id: string;
          horas_extras?: number | null;
          horas_trabalhadas?: number | null;
          id?: string;
          inss?: number | null;
          irrf?: number | null;
          mes: number;
          observacoes?: string | null;
          outras_deducoes?: number | null;
          outros_proventos?: number | null;
          pago_em?: string | null;
          salario_base: number;
          salario_liquido: number;
          status?: string;
          tenant_id: string;
          total_deducoes: number;
          total_proventos: number;
          vale_refeicao?: number | null;
          vale_transporte?: number | null;
          valor_horas_extras?: number | null;
        };
        Update: {
          adicional_noturno?: number | null;
          ano?: number;
          aprovado_por?: string | null;
          comissoes?: number | null;
          created_at?: string;
          funcionario_id?: string;
          horas_extras?: number | null;
          horas_trabalhadas?: number | null;
          id?: string;
          inss?: number | null;
          irrf?: number | null;
          mes?: number;
          observacoes?: string | null;
          outras_deducoes?: number | null;
          outros_proventos?: number | null;
          pago_em?: string | null;
          salario_base?: number;
          salario_liquido?: number;
          status?: string;
          tenant_id?: string;
          total_deducoes?: number;
          total_proventos?: number;
          vale_refeicao?: number | null;
          vale_transporte?: number | null;
          valor_horas_extras?: number | null;
        };
        Relationships: [
          {
            foreignKeyName: "folhas_pagamento_funcionario_id_fkey";
            columns: ["funcionario_id"];
            isOneToOne: false;
            referencedRelation: "funcionarios";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "folhas_pagamento_tenant_id_fkey";
            columns: ["tenant_id"];
            isOneToOne: false;
            referencedRelation: "tenants";
            referencedColumns: ["id"];
          },
        ];
      };
      fornecedores: {
        Row: {
          created_at: string;
          documento: string | null;
          id: string;
          nome: string;
          observacoes: string | null;
          telefone: string | null;
          tenant_id: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          documento?: string | null;
          id?: string;
          nome: string;
          observacoes?: string | null;
          telefone?: string | null;
          tenant_id: string;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          documento?: string | null;
          id?: string;
          nome?: string;
          observacoes?: string | null;
          telefone?: string | null;
          tenant_id?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "fornecedores_tenant_id_fkey";
            columns: ["tenant_id"];
            isOneToOne: false;
            referencedRelation: "tenants";
            referencedColumns: ["id"];
          },
        ];
      };
      fotos_produto: {
        Row: {
          created_at: string;
          id: string;
          ordem: number | null;
          produto_id: string;
          url_imagem: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: string;
          ordem?: number | null;
          produto_id: string;
          url_imagem: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          ordem?: number | null;
          produto_id?: string;
          url_imagem?: string;
        };
        Relationships: [
          {
            foreignKeyName: "fotos_produto_produto_id_fkey";
            columns: ["produto_id"];
            isOneToOne: false;
            referencedRelation: "produtos";
            referencedColumns: ["id"];
          },
        ];
      };
      funcionario_advertencias: {
        Row: {
          ciencia_funcionario: boolean | null;
          created_at: string;
          data_advertencia: string;
          data_ocorrencia: string;
          descricao: string | null;
          documento_url: string | null;
          funcionario_id: string;
          id: string;
          motivo: string;
          registrado_por: string | null;
          suspensao_dias: number | null;
          tenant_id: string;
          tipo: string;
        };
        ComputedFields: never;
        Insert: {
          ciencia_funcionario?: boolean | null;
          created_at?: string;
          data_advertencia?: string;
          data_ocorrencia: string;
          descricao?: string | null;
          documento_url?: string | null;
          funcionario_id: string;
          id?: string;
          motivo: string;
          registrado_por?: string | null;
          suspensao_dias?: number | null;
          tenant_id: string;
          tipo: string;
        };
        Update: {
          ciencia_funcionario?: boolean | null;
          created_at?: string;
          data_advertencia?: string;
          data_ocorrencia?: string;
          descricao?: string | null;
          documento_url?: string | null;
          funcionario_id?: string;
          id?: string;
          motivo?: string;
          registrado_por?: string | null;
          suspensao_dias?: number | null;
          tenant_id?: string;
          tipo?: string;
        };
        Relationships: [
          {
            foreignKeyName: "funcionario_advertencias_funcionario_id_fkey";
            columns: ["funcionario_id"];
            isOneToOne: false;
            referencedRelation: "funcionarios";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "funcionario_advertencias_tenant_id_fkey";
            columns: ["tenant_id"];
            isOneToOne: false;
            referencedRelation: "tenants";
            referencedColumns: ["id"];
          },
        ];
      };
      funcionario_documentos: {
        Row: {
          created_at: string;
          created_by: string | null;
          descricao: string | null;
          funcionario_id: string;
          id: string;
          nome_arquivo: string;
          tamanho_bytes: number | null;
          tenant_id: string;
          tipo: string;
          url: string;
          vencimento: string | null;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          created_by?: string | null;
          descricao?: string | null;
          funcionario_id: string;
          id?: string;
          nome_arquivo: string;
          tamanho_bytes?: number | null;
          tenant_id: string;
          tipo: string;
          url: string;
          vencimento?: string | null;
        };
        Update: {
          created_at?: string;
          created_by?: string | null;
          descricao?: string | null;
          funcionario_id?: string;
          id?: string;
          nome_arquivo?: string;
          tamanho_bytes?: number | null;
          tenant_id?: string;
          tipo?: string;
          url?: string;
          vencimento?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "funcionario_documentos_funcionario_id_fkey";
            columns: ["funcionario_id"];
            isOneToOne: false;
            referencedRelation: "funcionarios";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "funcionario_documentos_tenant_id_fkey";
            columns: ["tenant_id"];
            isOneToOne: false;
            referencedRelation: "tenants";
            referencedColumns: ["id"];
          },
        ];
      };
      funcionario_ferias: {
        Row: {
          aprovado_por: string | null;
          created_at: string;
          data_fim_gozo: string | null;
          data_inicio_gozo: string | null;
          dias_direito: number;
          dias_usufruidos: number | null;
          dias_vendidos: number | null;
          funcionario_id: string;
          id: string;
          observacoes: string | null;
          periodo_aquisitivo_fim: string;
          periodo_aquisitivo_inicio: string;
          status: string;
          tenant_id: string;
        };
        ComputedFields: never;
        Insert: {
          aprovado_por?: string | null;
          created_at?: string;
          data_fim_gozo?: string | null;
          data_inicio_gozo?: string | null;
          dias_direito?: number;
          dias_usufruidos?: number | null;
          dias_vendidos?: number | null;
          funcionario_id: string;
          id?: string;
          observacoes?: string | null;
          periodo_aquisitivo_fim: string;
          periodo_aquisitivo_inicio: string;
          status?: string;
          tenant_id: string;
        };
        Update: {
          aprovado_por?: string | null;
          created_at?: string;
          data_fim_gozo?: string | null;
          data_inicio_gozo?: string | null;
          dias_direito?: number;
          dias_usufruidos?: number | null;
          dias_vendidos?: number | null;
          funcionario_id?: string;
          id?: string;
          observacoes?: string | null;
          periodo_aquisitivo_fim?: string;
          periodo_aquisitivo_inicio?: string;
          status?: string;
          tenant_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "funcionario_ferias_funcionario_id_fkey";
            columns: ["funcionario_id"];
            isOneToOne: false;
            referencedRelation: "funcionarios";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "funcionario_ferias_tenant_id_fkey";
            columns: ["tenant_id"];
            isOneToOne: false;
            referencedRelation: "tenants";
            referencedColumns: ["id"];
          },
        ];
      };
      funcionarios: {
        Row: {
          carga_horaria_semanal: number | null;
          cargo: string;
          comissao_percentual: number | null;
          cpf: string | null;
          created_at: string;
          dados_bancarios: Json | null;
          data_admissao: string;
          data_demissao: string | null;
          data_nascimento: string | null;
          departamento: string | null;
          email: string | null;
          endereco: Json | null;
          escala_folgas: number[] | null;
          escala_tipo: string;
          foto_url: string | null;
          id: string;
          jornada_diaria_minutos: number | null;
          nome: string;
          observacoes: string | null;
          ponto_senha_hash: string | null;
          rg: string | null;
          salario_base: number;
          status: string;
          telefone: string | null;
          tenant_id: string;
          tipo_contrato: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          carga_horaria_semanal?: number | null;
          cargo: string;
          comissao_percentual?: number | null;
          cpf?: string | null;
          created_at?: string;
          dados_bancarios?: Json | null;
          data_admissao: string;
          data_demissao?: string | null;
          data_nascimento?: string | null;
          departamento?: string | null;
          email?: string | null;
          endereco?: Json | null;
          escala_folgas?: number[] | null;
          escala_tipo?: string;
          foto_url?: string | null;
          id?: string;
          jornada_diaria_minutos?: number | null;
          nome: string;
          observacoes?: string | null;
          ponto_senha_hash?: string | null;
          rg?: string | null;
          salario_base?: number;
          status?: string;
          telefone?: string | null;
          tenant_id: string;
          tipo_contrato?: string;
          updated_at?: string;
        };
        Update: {
          carga_horaria_semanal?: number | null;
          cargo?: string;
          comissao_percentual?: number | null;
          cpf?: string | null;
          created_at?: string;
          dados_bancarios?: Json | null;
          data_admissao?: string;
          data_demissao?: string | null;
          data_nascimento?: string | null;
          departamento?: string | null;
          email?: string | null;
          endereco?: Json | null;
          escala_folgas?: number[] | null;
          escala_tipo?: string;
          foto_url?: string | null;
          id?: string;
          jornada_diaria_minutos?: number | null;
          nome?: string;
          observacoes?: string | null;
          ponto_senha_hash?: string | null;
          rg?: string | null;
          salario_base?: number;
          status?: string;
          telefone?: string | null;
          tenant_id?: string;
          tipo_contrato?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "funcionarios_tenant_id_fkey";
            columns: ["tenant_id"];
            isOneToOne: false;
            referencedRelation: "tenants";
            referencedColumns: ["id"];
          },
        ];
      };
      funil_etapas: {
        Row: {
          created_at: string;
          id: string;
          nome: string;
          ordem: number;
          tenant_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: string;
          nome: string;
          ordem: number;
          tenant_id: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          nome?: string;
          ordem?: number;
          tenant_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "funil_etapas_tenant_id_fkey";
            columns: ["tenant_id"];
            isOneToOne: false;
            referencedRelation: "tenants";
            referencedColumns: ["id"];
          },
        ];
      };
      funil_leads: {
        Row: {
          cliente_id: string;
          created_at: string;
          etapa_id: string | null;
          id: string;
          origem: string | null;
          produto_interesse_id: string | null;
          tenant_id: string;
          updated_at: string;
          valor_estimado: number | null;
        };
        ComputedFields: never;
        Insert: {
          cliente_id: string;
          created_at?: string;
          etapa_id?: string | null;
          id?: string;
          origem?: string | null;
          produto_interesse_id?: string | null;
          tenant_id: string;
          updated_at?: string;
          valor_estimado?: number | null;
        };
        Update: {
          cliente_id?: string;
          created_at?: string;
          etapa_id?: string | null;
          id?: string;
          origem?: string | null;
          produto_interesse_id?: string | null;
          tenant_id?: string;
          updated_at?: string;
          valor_estimado?: number | null;
        };
        Relationships: [
          {
            foreignKeyName: "funil_leads_cliente_id_fkey";
            columns: ["cliente_id"];
            isOneToOne: false;
            referencedRelation: "clientes";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "funil_leads_etapa_id_fkey";
            columns: ["etapa_id"];
            isOneToOne: false;
            referencedRelation: "funil_etapas";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "funil_leads_produto_interesse_id_fkey";
            columns: ["produto_interesse_id"];
            isOneToOne: false;
            referencedRelation: "produtos";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "funil_leads_tenant_id_fkey";
            columns: ["tenant_id"];
            isOneToOne: false;
            referencedRelation: "tenants";
            referencedColumns: ["id"];
          },
        ];
      };
      impostos_config: {
        Row: {
          alerta_dias: number[] | null;
          created_at: string | null;
          descricao: string | null;
          frequencia: Database["public"]["Enums"]["imposto_frequencia"] | null;
          id: string;
          nome: string;
          tenant_id: string;
          updated_at: string | null;
          vencimento_fixo: number | null;
        };
        ComputedFields: never;
        Insert: {
          alerta_dias?: number[] | null;
          created_at?: string | null;
          descricao?: string | null;
          frequencia?: Database["public"]["Enums"]["imposto_frequencia"] | null;
          id?: string;
          nome: string;
          tenant_id: string;
          updated_at?: string | null;
          vencimento_fixo?: number | null;
        };
        Update: {
          alerta_dias?: number[] | null;
          created_at?: string | null;
          descricao?: string | null;
          frequencia?: Database["public"]["Enums"]["imposto_frequencia"] | null;
          id?: string;
          nome?: string;
          tenant_id?: string;
          updated_at?: string | null;
          vencimento_fixo?: number | null;
        };
        Relationships: [
          {
            foreignKeyName: "impostos_config_tenant_id_fkey";
            columns: ["tenant_id"];
            isOneToOne: false;
            referencedRelation: "tenants";
            referencedColumns: ["id"];
          },
        ];
      };
      impostos_vencimentos: {
        Row: {
          competencia: string | null;
          comprovante_url: string | null;
          created_at: string | null;
          data_vencimento: string;
          id: string;
          imposto_id: string | null;
          nome_imposto: string;
          pago_em: string | null;
          status: string | null;
          tenant_id: string;
          updated_at: string | null;
          valor: number | null;
        };
        ComputedFields: never;
        Insert: {
          competencia?: string | null;
          comprovante_url?: string | null;
          created_at?: string | null;
          data_vencimento: string;
          id?: string;
          imposto_id?: string | null;
          nome_imposto: string;
          pago_em?: string | null;
          status?: string | null;
          tenant_id: string;
          updated_at?: string | null;
          valor?: number | null;
        };
        Update: {
          competencia?: string | null;
          comprovante_url?: string | null;
          created_at?: string | null;
          data_vencimento?: string;
          id?: string;
          imposto_id?: string | null;
          nome_imposto?: string;
          pago_em?: string | null;
          status?: string | null;
          tenant_id?: string;
          updated_at?: string | null;
          valor?: number | null;
        };
        Relationships: [
          {
            foreignKeyName: "impostos_vencimentos_imposto_id_fkey";
            columns: ["imposto_id"];
            isOneToOne: false;
            referencedRelation: "impostos_config";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "impostos_vencimentos_tenant_id_fkey";
            columns: ["tenant_id"];
            isOneToOne: false;
            referencedRelation: "tenants";
            referencedColumns: ["id"];
          },
        ];
      };
      interacoes_cliente: {
        Row: {
          cliente_id: string;
          created_at: string;
          detalhes: string | null;
          id: string;
          tenant_id: string;
          tipo: string;
          vendedor_id: string;
        };
        ComputedFields: never;
        Insert: {
          cliente_id: string;
          created_at?: string;
          detalhes?: string | null;
          id?: string;
          tenant_id: string;
          tipo: string;
          vendedor_id: string;
        };
        Update: {
          cliente_id?: string;
          created_at?: string;
          detalhes?: string | null;
          id?: string;
          tenant_id?: string;
          tipo?: string;
          vendedor_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "interacoes_cliente_cliente_id_fkey";
            columns: ["cliente_id"];
            isOneToOne: false;
            referencedRelation: "clientes";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "interacoes_cliente_tenant_id_fkey";
            columns: ["tenant_id"];
            isOneToOne: false;
            referencedRelation: "tenants";
            referencedColumns: ["id"];
          },
        ];
      };
      inventario_contagem_itens: {
        Row: {
          bipagem_1: number | null;
          bipagem_1_em: string | null;
          bipagem_1_user: string | null;
          bipagem_2: number | null;
          bipagem_2_em: string | null;
          bipagem_2_user: string | null;
          codigo_barras: string | null;
          contagem_id: string;
          created_at: string;
          divergencia: number | null;
          id: string;
          observacao: string | null;
          produto_id: string | null;
          quantidade_final: number | null;
          saldo_sistema: number;
          status: string;
          tenant_id: string;
          updated_at: string;
          variante_id: string;
        };
        ComputedFields: never;
        Insert: {
          bipagem_1?: number | null;
          bipagem_1_em?: string | null;
          bipagem_1_user?: string | null;
          bipagem_2?: number | null;
          bipagem_2_em?: string | null;
          bipagem_2_user?: string | null;
          codigo_barras?: string | null;
          contagem_id: string;
          created_at?: string;
          divergencia?: never;
          id?: string;
          observacao?: string | null;
          produto_id?: string | null;
          quantidade_final?: number | null;
          saldo_sistema?: number;
          status?: string;
          tenant_id: string;
          updated_at?: string;
          variante_id: string;
        };
        Update: {
          bipagem_1?: number | null;
          bipagem_1_em?: string | null;
          bipagem_1_user?: string | null;
          bipagem_2?: number | null;
          bipagem_2_em?: string | null;
          bipagem_2_user?: string | null;
          codigo_barras?: string | null;
          contagem_id?: string;
          created_at?: string;
          divergencia?: never;
          id?: string;
          observacao?: string | null;
          produto_id?: string | null;
          quantidade_final?: number | null;
          saldo_sistema?: number;
          status?: string;
          tenant_id?: string;
          updated_at?: string;
          variante_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "inventario_contagem_itens_contagem_id_fkey";
            columns: ["contagem_id"];
            isOneToOne: false;
            referencedRelation: "inventario_contagens";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "inventario_contagem_itens_produto_id_fkey";
            columns: ["produto_id"];
            isOneToOne: false;
            referencedRelation: "produtos";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "inventario_contagem_itens_tenant_id_fkey";
            columns: ["tenant_id"];
            isOneToOne: false;
            referencedRelation: "tenants";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "inventario_contagem_itens_variante_id_fkey";
            columns: ["variante_id"];
            isOneToOne: false;
            referencedRelation: "produto_variantes";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "inventario_contagem_itens_variante_id_fkey";
            columns: ["variante_id"];
            isOneToOne: false;
            referencedRelation: "variantes_disponiveis";
            referencedColumns: ["id"];
          },
        ];
      };
      inventario_contagens: {
        Row: {
          created_at: string;
          descricao: string | null;
          finalizado_em: string | null;
          id: string;
          iniciado_em: string;
          loja_id: string;
          nome: string;
          observacoes: string | null;
          responsavel_id: string | null;
          status: string;
          tenant_id: string;
          total_divergencias: number | null;
          total_itens_contados: number | null;
          total_itens_esperados: number | null;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          descricao?: string | null;
          finalizado_em?: string | null;
          id?: string;
          iniciado_em?: string;
          loja_id: string;
          nome: string;
          observacoes?: string | null;
          responsavel_id?: string | null;
          status?: string;
          tenant_id: string;
          total_divergencias?: number | null;
          total_itens_contados?: number | null;
          total_itens_esperados?: number | null;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          descricao?: string | null;
          finalizado_em?: string | null;
          id?: string;
          iniciado_em?: string;
          loja_id?: string;
          nome?: string;
          observacoes?: string | null;
          responsavel_id?: string | null;
          status?: string;
          tenant_id?: string;
          total_divergencias?: number | null;
          total_itens_contados?: number | null;
          total_itens_esperados?: number | null;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "inventario_contagens_loja_id_fkey";
            columns: ["loja_id"];
            isOneToOne: false;
            referencedRelation: "lojas";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "inventario_contagens_tenant_id_fkey";
            columns: ["tenant_id"];
            isOneToOne: false;
            referencedRelation: "tenants";
            referencedColumns: ["id"];
          },
        ];
      };
      itens_encomenda: {
        Row: {
          encomenda_id: string | null;
          id: string;
          preco_unitario: number | null;
          quantidade: number;
          variante_id: string | null;
        };
        ComputedFields: never;
        Insert: {
          encomenda_id?: string | null;
          id?: string;
          preco_unitario?: number | null;
          quantidade: number;
          variante_id?: string | null;
        };
        Update: {
          encomenda_id?: string | null;
          id?: string;
          preco_unitario?: number | null;
          quantidade?: number;
          variante_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "itens_encomenda_encomenda_id_fkey";
            columns: ["encomenda_id"];
            isOneToOne: false;
            referencedRelation: "encomendas";
            referencedColumns: ["id"];
          },
        ];
      };
      itens_folha_pagamento: {
        Row: {
          created_at: string;
          descricao: string;
          folha_id: string;
          id: string;
          referencia: string | null;
          tenant_id: string;
          tipo: string;
          valor: number;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          descricao: string;
          folha_id: string;
          id?: string;
          referencia?: string | null;
          tenant_id: string;
          tipo: string;
          valor: number;
        };
        Update: {
          created_at?: string;
          descricao?: string;
          folha_id?: string;
          id?: string;
          referencia?: string | null;
          tenant_id?: string;
          tipo?: string;
          valor?: number;
        };
        Relationships: [
          {
            foreignKeyName: "itens_folha_pagamento_folha_id_fkey";
            columns: ["folha_id"];
            isOneToOne: false;
            referencedRelation: "folhas_pagamento";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "itens_folha_pagamento_tenant_id_fkey";
            columns: ["tenant_id"];
            isOneToOne: false;
            referencedRelation: "tenants";
            referencedColumns: ["id"];
          },
        ];
      };
      itens_venda: {
        Row: {
          created_at: string;
          custo_unitario: number | null;
          desconto: number | null;
          id: string;
          preco_unitario: number;
          produto_id: string;
          quantidade: number;
          subtotal: number;
          tenant_id: string;
          total: number;
          variante_id: string;
          venda_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          custo_unitario?: number | null;
          desconto?: number | null;
          id?: string;
          preco_unitario: number;
          produto_id: string;
          quantidade?: number;
          subtotal: number;
          tenant_id: string;
          total: number;
          variante_id: string;
          venda_id: string;
        };
        Update: {
          created_at?: string;
          custo_unitario?: number | null;
          desconto?: number | null;
          id?: string;
          preco_unitario?: number;
          produto_id?: string;
          quantidade?: number;
          subtotal?: number;
          tenant_id?: string;
          total?: number;
          variante_id?: string;
          venda_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "itens_venda_produto_id_fkey";
            columns: ["produto_id"];
            isOneToOne: false;
            referencedRelation: "produtos";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "itens_venda_tenant_id_fkey";
            columns: ["tenant_id"];
            isOneToOne: false;
            referencedRelation: "tenants";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "itens_venda_variante_id_fkey";
            columns: ["variante_id"];
            isOneToOne: false;
            referencedRelation: "produto_variantes";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "itens_venda_variante_id_fkey";
            columns: ["variante_id"];
            isOneToOne: false;
            referencedRelation: "variantes_disponiveis";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "itens_venda_venda_id_fkey";
            columns: ["venda_id"];
            isOneToOne: false;
            referencedRelation: "vendas";
            referencedColumns: ["id"];
          },
        ];
      };
      kit_itens: {
        Row: {
          id: string;
          kit_id: string;
          produto_id: string;
          quantidade: number;
          tenant_id: string;
        };
        ComputedFields: never;
        Insert: {
          id?: string;
          kit_id: string;
          produto_id: string;
          quantidade?: number;
          tenant_id: string;
        };
        Update: {
          id?: string;
          kit_id?: string;
          produto_id?: string;
          quantidade?: number;
          tenant_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "kit_itens_kit_id_fkey";
            columns: ["kit_id"];
            isOneToOne: false;
            referencedRelation: "kits";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "kit_itens_produto_id_fkey";
            columns: ["produto_id"];
            isOneToOne: false;
            referencedRelation: "produtos";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "kit_itens_tenant_id_fkey";
            columns: ["tenant_id"];
            isOneToOne: false;
            referencedRelation: "tenants";
            referencedColumns: ["id"];
          },
        ];
      };
      kits: {
        Row: {
          ativo: boolean;
          created_at: string;
          desconto_percentual: number;
          descricao: string | null;
          id: string;
          nome: string;
          tenant_id: string;
        };
        ComputedFields: never;
        Insert: {
          ativo?: boolean;
          created_at?: string;
          desconto_percentual?: number;
          descricao?: string | null;
          id?: string;
          nome: string;
          tenant_id: string;
        };
        Update: {
          ativo?: boolean;
          created_at?: string;
          desconto_percentual?: number;
          descricao?: string | null;
          id?: string;
          nome?: string;
          tenant_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "kits_tenant_id_fkey";
            columns: ["tenant_id"];
            isOneToOne: false;
            referencedRelation: "tenants";
            referencedColumns: ["id"];
          },
        ];
      };
      lancamentos_financeiros: {
        Row: {
          categoria: string | null;
          created_at: string;
          data_pagamento: string | null;
          data_vencimento: string | null;
          descricao: string | null;
          id: string;
          loja_id: string | null;
          metodo_pagamento: string | null;
          status: string | null;
          tenant_id: string;
          tipo: string;
          updated_at: string;
          valor: number;
          venda_id: string | null;
        };
        ComputedFields: never;
        Insert: {
          categoria?: string | null;
          created_at?: string;
          data_pagamento?: string | null;
          data_vencimento?: string | null;
          descricao?: string | null;
          id?: string;
          loja_id?: string | null;
          metodo_pagamento?: string | null;
          status?: string | null;
          tenant_id: string;
          tipo: string;
          updated_at?: string;
          valor: number;
          venda_id?: string | null;
        };
        Update: {
          categoria?: string | null;
          created_at?: string;
          data_pagamento?: string | null;
          data_vencimento?: string | null;
          descricao?: string | null;
          id?: string;
          loja_id?: string | null;
          metodo_pagamento?: string | null;
          status?: string | null;
          tenant_id?: string;
          tipo?: string;
          updated_at?: string;
          valor?: number;
          venda_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "lancamentos_financeiros_loja_id_fkey";
            columns: ["loja_id"];
            isOneToOne: false;
            referencedRelation: "lojas";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "lancamentos_financeiros_tenant_id_fkey";
            columns: ["tenant_id"];
            isOneToOne: false;
            referencedRelation: "tenants";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "lancamentos_financeiros_venda_id_fkey";
            columns: ["venda_id"];
            isOneToOne: false;
            referencedRelation: "vendas";
            referencedColumns: ["id"];
          },
        ];
      };
      lista_espera: {
        Row: {
          avisada_em: string | null;
          cliente_id: string | null;
          cliente_nome: string | null;
          cor: string | null;
          created_at: string;
          id: string;
          origem: string;
          produto_id: string;
          status: string;
          tamanho: string | null;
          telefone: string | null;
          tenant_id: string;
          variante_id: string | null;
        };
        ComputedFields: never;
        Insert: {
          avisada_em?: string | null;
          cliente_id?: string | null;
          cliente_nome?: string | null;
          cor?: string | null;
          created_at?: string;
          id?: string;
          origem?: string;
          produto_id: string;
          status?: string;
          tamanho?: string | null;
          telefone?: string | null;
          tenant_id: string;
          variante_id?: string | null;
        };
        Update: {
          avisada_em?: string | null;
          cliente_id?: string | null;
          cliente_nome?: string | null;
          cor?: string | null;
          created_at?: string;
          id?: string;
          origem?: string;
          produto_id?: string;
          status?: string;
          tamanho?: string | null;
          telefone?: string | null;
          tenant_id?: string;
          variante_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "lista_espera_cliente_id_fkey";
            columns: ["cliente_id"];
            isOneToOne: false;
            referencedRelation: "clientes";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "lista_espera_produto_id_fkey";
            columns: ["produto_id"];
            isOneToOne: false;
            referencedRelation: "produtos";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "lista_espera_tenant_id_fkey";
            columns: ["tenant_id"];
            isOneToOne: false;
            referencedRelation: "tenants";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "lista_espera_variante_id_fkey";
            columns: ["variante_id"];
            isOneToOne: false;
            referencedRelation: "produto_variantes";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "lista_espera_variante_id_fkey";
            columns: ["variante_id"];
            isOneToOne: false;
            referencedRelation: "variantes_disponiveis";
            referencedColumns: ["id"];
          },
        ];
      };
      login_failures: {
        Row: {
          created_at: string;
          email: string | null;
          id: string;
          ip: unknown;
          reason: string | null;
          user_agent: string | null;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          email?: string | null;
          id?: string;
          ip?: unknown;
          reason?: string | null;
          user_agent?: string | null;
        };
        Update: {
          created_at?: string;
          email?: string | null;
          id?: string;
          ip?: unknown;
          reason?: string | null;
          user_agent?: string | null;
        };
        Relationships: [];
      };
      logs_marketing: {
        Row: {
          automacao_id: string | null;
          campanha_id: string | null;
          cliente_id: string | null;
          contato: string;
          created_at: string | null;
          enviado_em: string | null;
          erro_mensagem: string | null;
          id: string;
          status: string | null;
          tenant_id: string;
        };
        ComputedFields: never;
        Insert: {
          automacao_id?: string | null;
          campanha_id?: string | null;
          cliente_id?: string | null;
          contato: string;
          created_at?: string | null;
          enviado_em?: string | null;
          erro_mensagem?: string | null;
          id?: string;
          status?: string | null;
          tenant_id: string;
        };
        Update: {
          automacao_id?: string | null;
          campanha_id?: string | null;
          cliente_id?: string | null;
          contato?: string;
          created_at?: string | null;
          enviado_em?: string | null;
          erro_mensagem?: string | null;
          id?: string;
          status?: string | null;
          tenant_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "logs_marketing_automacao_id_fkey";
            columns: ["automacao_id"];
            isOneToOne: false;
            referencedRelation: "automacoes_marketing";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "logs_marketing_campanha_id_fkey";
            columns: ["campanha_id"];
            isOneToOne: false;
            referencedRelation: "campanhas";
            referencedColumns: ["id"];
          },
        ];
      };
      loja_cotas_ia: {
        Row: {
          alerta_80_enviado: boolean;
          alerta_95_enviado: boolean;
          bloqueada_em: string | null;
          consumido_custo_brl: number;
          consumido_mensagens: number;
          consumido_tokens_in: number;
          consumido_tokens_out: number;
          cota_custo_brl: number;
          cota_mensagens: number;
          created_at: string;
          id: string;
          loja_id: string;
          mes_ref: string;
          motivo_bloqueio: string | null;
          status: string;
          tenant_id: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          alerta_80_enviado?: boolean;
          alerta_95_enviado?: boolean;
          bloqueada_em?: string | null;
          consumido_custo_brl?: number;
          consumido_mensagens?: number;
          consumido_tokens_in?: number;
          consumido_tokens_out?: number;
          cota_custo_brl?: number;
          cota_mensagens?: number;
          created_at?: string;
          id?: string;
          loja_id: string;
          mes_ref?: string;
          motivo_bloqueio?: string | null;
          status?: string;
          tenant_id: string;
          updated_at?: string;
        };
        Update: {
          alerta_80_enviado?: boolean;
          alerta_95_enviado?: boolean;
          bloqueada_em?: string | null;
          consumido_custo_brl?: number;
          consumido_mensagens?: number;
          consumido_tokens_in?: number;
          consumido_tokens_out?: number;
          cota_custo_brl?: number;
          cota_mensagens?: number;
          created_at?: string;
          id?: string;
          loja_id?: string;
          mes_ref?: string;
          motivo_bloqueio?: string | null;
          status?: string;
          tenant_id?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "loja_cotas_ia_loja_id_fkey";
            columns: ["loja_id"];
            isOneToOne: false;
            referencedRelation: "lojas";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "loja_cotas_ia_tenant_id_fkey";
            columns: ["tenant_id"];
            isOneToOne: false;
            referencedRelation: "tenants";
            referencedColumns: ["id"];
          },
        ];
      };
      loja_custos_fixos: {
        Row: {
          created_at: string | null;
          id: string;
          nome: string;
          tenant_id: string | null;
          valor: number;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string | null;
          id?: string;
          nome: string;
          tenant_id?: string | null;
          valor?: number;
        };
        Update: {
          created_at?: string | null;
          id?: string;
          nome?: string;
          tenant_id?: string | null;
          valor?: number;
        };
        Relationships: [
          {
            foreignKeyName: "loja_custos_fixos_tenant_id_fkey";
            columns: ["tenant_id"];
            isOneToOne: false;
            referencedRelation: "tenants";
            referencedColumns: ["id"];
          },
        ];
      };
      loja_funcionamento: {
        Row: {
          ativo: boolean | null;
          created_at: string | null;
          dia_semana: number;
          id: string;
          peso: number | null;
          tenant_id: string | null;
        };
        ComputedFields: never;
        Insert: {
          ativo?: boolean | null;
          created_at?: string | null;
          dia_semana: number;
          id?: string;
          peso?: number | null;
          tenant_id?: string | null;
        };
        Update: {
          ativo?: boolean | null;
          created_at?: string | null;
          dia_semana?: number;
          id?: string;
          peso?: number | null;
          tenant_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "loja_funcionamento_tenant_id_fkey";
            columns: ["tenant_id"];
            isOneToOne: false;
            referencedRelation: "tenants";
            referencedColumns: ["id"];
          },
        ];
      };
      lojas: {
        Row: {
          ativa: boolean;
          cnpj_especifico: string | null;
          created_at: string;
          endereco: Json | null;
          id: string;
          is_principal: boolean;
          nome: string;
          responsavel_id: string | null;
          slug: string;
          telefone_contato: string | null;
          tenant_id: string;
        };
        ComputedFields: never;
        Insert: {
          ativa?: boolean;
          cnpj_especifico?: string | null;
          created_at?: string;
          endereco?: Json | null;
          id?: string;
          is_principal?: boolean;
          nome: string;
          responsavel_id?: string | null;
          slug: string;
          telefone_contato?: string | null;
          tenant_id: string;
        };
        Update: {
          ativa?: boolean;
          cnpj_especifico?: string | null;
          created_at?: string;
          endereco?: Json | null;
          id?: string;
          is_principal?: boolean;
          nome?: string;
          responsavel_id?: string | null;
          slug?: string;
          telefone_contato?: string | null;
          tenant_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "lojas_tenant_id_fkey";
            columns: ["tenant_id"];
            isOneToOne: false;
            referencedRelation: "tenants";
            referencedColumns: ["id"];
          },
        ];
      };
      lu_eventos_uso: {
        Row: {
          categoria: string;
          created_at: string;
          id: string;
          payload: Json | null;
          tenant_id: string;
          tipo: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          categoria: string;
          created_at?: string;
          id?: string;
          payload?: Json | null;
          tenant_id: string;
          tipo: string;
          user_id: string;
        };
        Update: {
          categoria?: string;
          created_at?: string;
          id?: string;
          payload?: Json | null;
          tenant_id?: string;
          tipo?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      lu_preferencias: {
        Row: {
          created_at: string;
          id: string;
          modo: string;
          tenant_id: string;
          updated_at: string;
          user_id: string | null;
          widgets_ativos: NonNullable<Json>;
          widgets_ocultos: NonNullable<Json>;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: string;
          modo?: string;
          tenant_id: string;
          updated_at?: string;
          user_id?: string | null;
          widgets_ativos?: NonNullable<Json>;
          widgets_ocultos?: NonNullable<Json>;
        };
        Update: {
          created_at?: string;
          id?: string;
          modo?: string;
          tenant_id?: string;
          updated_at?: string;
          user_id?: string | null;
          widgets_ativos?: NonNullable<Json>;
          widgets_ocultos?: NonNullable<Json>;
        };
        Relationships: [];
      };
      lubot_config: {
        Row: {
          analisar_historico: boolean;
          ativa: boolean;
          ativo: boolean | null;
          cadastrar_cliente_novo: boolean;
          campos_cliente_novo: NonNullable<Json>;
          considerar_avaliacoes: boolean;
          construir_memoria: boolean;
          created_at: string;
          formalidade: string;
          handoff_compra: boolean;
          handoff_duvida_desconhecida: boolean;
          handoff_pede_atendente: boolean;
          handoff_reclamacao: boolean;
          horario_fim: string | null;
          horario_inicio: string | null;
          ic_crosssell: boolean;
          ic_lancamentos: boolean;
          ic_mais_baratos: boolean;
          ic_mais_vendidos: boolean;
          ic_novidades: boolean;
          ic_premium: boolean;
          ic_relacionados: boolean;
          ic_upsell: boolean;
          id: string;
          instrucoes_extras: string | null;
          loja_id: string | null;
          mensagem_ausencia: string | null;
          mensagem_transferencia: string | null;
          nivel_emoji: string;
          nome_bot: string | null;
          produto_nao_encontrado: string;
          produtos_destaque: string[] | null;
          recuperacao_ativa: boolean;
          recuperacao_mensagem: string | null;
          recuperacao_minutos: number;
          responde_estoque: boolean;
          responde_horario_endereco: boolean;
          responde_pagamento: boolean;
          responde_precos: boolean;
          responde_promocoes: boolean;
          saudacao: string | null;
          tenant_id: string;
          tom: string | null;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          analisar_historico?: boolean;
          ativa?: boolean;
          ativo?: boolean | null;
          cadastrar_cliente_novo?: boolean;
          campos_cliente_novo?: NonNullable<Json>;
          considerar_avaliacoes?: boolean;
          construir_memoria?: boolean;
          created_at?: string;
          formalidade?: string;
          handoff_compra?: boolean;
          handoff_duvida_desconhecida?: boolean;
          handoff_pede_atendente?: boolean;
          handoff_reclamacao?: boolean;
          horario_fim?: string | null;
          horario_inicio?: string | null;
          ic_crosssell?: boolean;
          ic_lancamentos?: boolean;
          ic_mais_baratos?: boolean;
          ic_mais_vendidos?: boolean;
          ic_novidades?: boolean;
          ic_premium?: boolean;
          ic_relacionados?: boolean;
          ic_upsell?: boolean;
          id?: string;
          instrucoes_extras?: string | null;
          loja_id?: string | null;
          mensagem_ausencia?: string | null;
          mensagem_transferencia?: string | null;
          nivel_emoji?: string;
          nome_bot?: string | null;
          produto_nao_encontrado?: string;
          produtos_destaque?: string[] | null;
          recuperacao_ativa?: boolean;
          recuperacao_mensagem?: string | null;
          recuperacao_minutos?: number;
          responde_estoque?: boolean;
          responde_horario_endereco?: boolean;
          responde_pagamento?: boolean;
          responde_precos?: boolean;
          responde_promocoes?: boolean;
          saudacao?: string | null;
          tenant_id: string;
          tom?: string | null;
          updated_at?: string;
        };
        Update: {
          analisar_historico?: boolean;
          ativa?: boolean;
          ativo?: boolean | null;
          cadastrar_cliente_novo?: boolean;
          campos_cliente_novo?: NonNullable<Json>;
          considerar_avaliacoes?: boolean;
          construir_memoria?: boolean;
          created_at?: string;
          formalidade?: string;
          handoff_compra?: boolean;
          handoff_duvida_desconhecida?: boolean;
          handoff_pede_atendente?: boolean;
          handoff_reclamacao?: boolean;
          horario_fim?: string | null;
          horario_inicio?: string | null;
          ic_crosssell?: boolean;
          ic_lancamentos?: boolean;
          ic_mais_baratos?: boolean;
          ic_mais_vendidos?: boolean;
          ic_novidades?: boolean;
          ic_premium?: boolean;
          ic_relacionados?: boolean;
          ic_upsell?: boolean;
          id?: string;
          instrucoes_extras?: string | null;
          loja_id?: string | null;
          mensagem_ausencia?: string | null;
          mensagem_transferencia?: string | null;
          nivel_emoji?: string;
          nome_bot?: string | null;
          produto_nao_encontrado?: string;
          produtos_destaque?: string[] | null;
          recuperacao_ativa?: boolean;
          recuperacao_mensagem?: string | null;
          recuperacao_minutos?: number;
          responde_estoque?: boolean;
          responde_horario_endereco?: boolean;
          responde_pagamento?: boolean;
          responde_precos?: boolean;
          responde_promocoes?: boolean;
          saudacao?: string | null;
          tenant_id?: string;
          tom?: string | null;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "lubot_config_loja_id_fkey";
            columns: ["loja_id"];
            isOneToOne: false;
            referencedRelation: "lojas";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "lubot_config_tenant_id_fkey";
            columns: ["tenant_id"];
            isOneToOne: true;
            referencedRelation: "tenants";
            referencedColumns: ["id"];
          },
        ];
      };
      lubot_conversas: {
        Row: {
          cliente_id: string | null;
          configuracao_id: string | null;
          created_at: string;
          ia_pausada: boolean;
          id: string;
          loja_id: string | null;
          nome_contato: string | null;
          resumo: string | null;
          status: string | null;
          telefone: string;
          tenant_id: string;
          ultima_mensagem_em: string | null;
        };
        ComputedFields: never;
        Insert: {
          cliente_id?: string | null;
          configuracao_id?: string | null;
          created_at?: string;
          ia_pausada?: boolean;
          id?: string;
          loja_id?: string | null;
          nome_contato?: string | null;
          resumo?: string | null;
          status?: string | null;
          telefone: string;
          tenant_id: string;
          ultima_mensagem_em?: string | null;
        };
        Update: {
          cliente_id?: string | null;
          configuracao_id?: string | null;
          created_at?: string;
          ia_pausada?: boolean;
          id?: string;
          loja_id?: string | null;
          nome_contato?: string | null;
          resumo?: string | null;
          status?: string | null;
          telefone?: string;
          tenant_id?: string;
          ultima_mensagem_em?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "lubot_conversas_cliente_id_fkey";
            columns: ["cliente_id"];
            isOneToOne: false;
            referencedRelation: "clientes";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "lubot_conversas_configuracao_id_fkey";
            columns: ["configuracao_id"];
            isOneToOne: false;
            referencedRelation: "configuracoes_zapi";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "lubot_conversas_loja_id_fkey";
            columns: ["loja_id"];
            isOneToOne: false;
            referencedRelation: "lojas";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "lubot_conversas_tenant_id_fkey";
            columns: ["tenant_id"];
            isOneToOne: false;
            referencedRelation: "tenants";
            referencedColumns: ["id"];
          },
        ];
      };
      lubot_faq: {
        Row: {
          ativo: boolean;
          created_at: string;
          id: string;
          loja_id: string | null;
          ordem: number;
          pergunta: string;
          resposta: string;
          tenant_id: string;
        };
        ComputedFields: never;
        Insert: {
          ativo?: boolean;
          created_at?: string;
          id?: string;
          loja_id?: string | null;
          ordem?: number;
          pergunta: string;
          resposta: string;
          tenant_id: string;
        };
        Update: {
          ativo?: boolean;
          created_at?: string;
          id?: string;
          loja_id?: string | null;
          ordem?: number;
          pergunta?: string;
          resposta?: string;
          tenant_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "lubot_faq_loja_id_fkey";
            columns: ["loja_id"];
            isOneToOne: false;
            referencedRelation: "lojas";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "lubot_faq_tenant_id_fkey";
            columns: ["tenant_id"];
            isOneToOne: false;
            referencedRelation: "tenants";
            referencedColumns: ["id"];
          },
        ];
      };
      lubot_mensagens: {
        Row: {
          content: string;
          conversa_id: string;
          created_at: string;
          custo_brl: number;
          id: string;
          modelo: string | null;
          role: string;
          tenant_id: string;
          tokens_in: number;
          tokens_out: number;
          tool_calls: Json | null;
          tool_name: string | null;
        };
        ComputedFields: never;
        Insert: {
          content: string;
          conversa_id: string;
          created_at?: string;
          custo_brl?: number;
          id?: string;
          modelo?: string | null;
          role: string;
          tenant_id: string;
          tokens_in?: number;
          tokens_out?: number;
          tool_calls?: Json | null;
          tool_name?: string | null;
        };
        Update: {
          content?: string;
          conversa_id?: string;
          created_at?: string;
          custo_brl?: number;
          id?: string;
          modelo?: string | null;
          role?: string;
          tenant_id?: string;
          tokens_in?: number;
          tokens_out?: number;
          tool_calls?: Json | null;
          tool_name?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "lubot_mensagens_conversa_id_fkey";
            columns: ["conversa_id"];
            isOneToOne: false;
            referencedRelation: "lubot_conversas";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "lubot_mensagens_tenant_id_fkey";
            columns: ["tenant_id"];
            isOneToOne: false;
            referencedRelation: "tenants";
            referencedColumns: ["id"];
          },
        ];
      };
      lubot_mensagens_recebidas: {
        Row: {
          created_at: string;
          provider_message_id: string;
          tenant_id: string | null;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          provider_message_id: string;
          tenant_id?: string | null;
        };
        Update: {
          created_at?: string;
          provider_message_id?: string;
          tenant_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "lubot_mensagens_recebidas_tenant_id_fkey";
            columns: ["tenant_id"];
            isOneToOne: false;
            referencedRelation: "tenants";
            referencedColumns: ["id"];
          },
        ];
      };
      malinha_itens: {
        Row: {
          created_at: string;
          id: string;
          malinha_id: string;
          preco_unitario_na_epoca: number;
          produto_id: string;
          quantidade: number;
          status: string;
          variante_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: string;
          malinha_id: string;
          preco_unitario_na_epoca: number;
          produto_id: string;
          quantidade?: number;
          status?: string;
          variante_id: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          malinha_id?: string;
          preco_unitario_na_epoca?: number;
          produto_id?: string;
          quantidade?: number;
          status?: string;
          variante_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "malinha_itens_malinha_id_fkey";
            columns: ["malinha_id"];
            isOneToOne: false;
            referencedRelation: "malinhas";
            referencedColumns: ["id"];
          },
        ];
      };
      malinhas: {
        Row: {
          cliente_id: string;
          created_at: string;
          data_devolucao_prevista: string | null;
          data_devolucao_real: string | null;
          data_entrega: string | null;
          id: string;
          loja_id: string;
          observacoes: string | null;
          status: Database["public"]["Enums"]["malinha_status"];
          tenant_id: string;
          updated_at: string;
          venda_id: string | null;
          vendedor_id: string | null;
        };
        ComputedFields: never;
        Insert: {
          cliente_id: string;
          created_at?: string;
          data_devolucao_prevista?: string | null;
          data_devolucao_real?: string | null;
          data_entrega?: string | null;
          id?: string;
          loja_id: string;
          observacoes?: string | null;
          status?: Database["public"]["Enums"]["malinha_status"];
          tenant_id: string;
          updated_at?: string;
          venda_id?: string | null;
          vendedor_id?: string | null;
        };
        Update: {
          cliente_id?: string;
          created_at?: string;
          data_devolucao_prevista?: string | null;
          data_devolucao_real?: string | null;
          data_entrega?: string | null;
          id?: string;
          loja_id?: string;
          observacoes?: string | null;
          status?: Database["public"]["Enums"]["malinha_status"];
          tenant_id?: string;
          updated_at?: string;
          venda_id?: string | null;
          vendedor_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "malinhas_cliente_id_fkey";
            columns: ["cliente_id"];
            isOneToOne: false;
            referencedRelation: "clientes";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "malinhas_venda_id_fkey";
            columns: ["venda_id"];
            isOneToOne: false;
            referencedRelation: "vendas";
            referencedColumns: ["id"];
          },
        ];
      };
      metas: {
        Row: {
          ativo: boolean;
          created_at: string;
          data_fim: string;
          data_inicio: string;
          id: string;
          loja_id: string | null;
          tenant_id: string;
          tipo_periodo: string;
          updated_at: string;
          valor_meta: number;
          vendedora_id: string | null;
        };
        ComputedFields: never;
        Insert: {
          ativo?: boolean;
          created_at?: string;
          data_fim: string;
          data_inicio: string;
          id?: string;
          loja_id?: string | null;
          tenant_id: string;
          tipo_periodo: string;
          updated_at?: string;
          valor_meta: number;
          vendedora_id?: string | null;
        };
        Update: {
          ativo?: boolean;
          created_at?: string;
          data_fim?: string;
          data_inicio?: string;
          id?: string;
          loja_id?: string | null;
          tenant_id?: string;
          tipo_periodo?: string;
          updated_at?: string;
          valor_meta?: number;
          vendedora_id?: string | null;
        };
        Relationships: [];
      };
      metas_config: {
        Row: {
          ano: number;
          created_at: string;
          id: string;
          loja_id: string;
          mes: number;
          tenant_id: string;
          valor_meta: number;
          valor_realizado: number | null;
        };
        ComputedFields: never;
        Insert: {
          ano: number;
          created_at?: string;
          id?: string;
          loja_id: string;
          mes: number;
          tenant_id: string;
          valor_meta: number;
          valor_realizado?: number | null;
        };
        Update: {
          ano?: number;
          created_at?: string;
          id?: string;
          loja_id?: string;
          mes?: number;
          tenant_id?: string;
          valor_meta?: number;
          valor_realizado?: number | null;
        };
        Relationships: [
          {
            foreignKeyName: "metas_config_loja_id_fkey";
            columns: ["loja_id"];
            isOneToOne: false;
            referencedRelation: "lojas";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "metas_config_tenant_id_fkey";
            columns: ["tenant_id"];
            isOneToOne: false;
            referencedRelation: "tenants";
            referencedColumns: ["id"];
          },
        ];
      };
      metas_loja: {
        Row: {
          ano: number;
          created_at: string | null;
          id: string;
          loja_id: string;
          mes: number;
          tenant_id: string;
          valor_meta: number;
          valor_realizado: number | null;
        };
        ComputedFields: never;
        Insert: {
          ano: number;
          created_at?: string | null;
          id?: string;
          loja_id: string;
          mes: number;
          tenant_id: string;
          valor_meta: number;
          valor_realizado?: number | null;
        };
        Update: {
          ano?: number;
          created_at?: string | null;
          id?: string;
          loja_id?: string;
          mes?: number;
          tenant_id?: string;
          valor_meta?: number;
          valor_realizado?: number | null;
        };
        Relationships: [];
      };
      metas_parametros: {
        Row: {
          created_at: string;
          id: string;
          margem_lucro: number;
          margem_seguranca: number;
          tenant_id: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: string;
          margem_lucro?: number;
          margem_seguranca?: number;
          tenant_id: string;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          margem_lucro?: number;
          margem_seguranca?: number;
          tenant_id?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      metas_vendedores: {
        Row: {
          ano: number;
          created_at: string | null;
          id: string;
          mes: number;
          tenant_id: string;
          valor_meta: number;
          valor_realizado: number | null;
          vendedor_id: string;
        };
        ComputedFields: never;
        Insert: {
          ano: number;
          created_at?: string | null;
          id?: string;
          mes: number;
          tenant_id: string;
          valor_meta: number;
          valor_realizado?: number | null;
          vendedor_id: string;
        };
        Update: {
          ano?: number;
          created_at?: string | null;
          id?: string;
          mes?: number;
          tenant_id?: string;
          valor_meta?: number;
          valor_realizado?: number | null;
          vendedor_id?: string;
        };
        Relationships: [];
      };
      mfa_backup_codes: {
        Row: {
          code_hash: string;
          created_at: string;
          id: string;
          used_at: string | null;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          code_hash: string;
          created_at?: string;
          id?: string;
          used_at?: string | null;
          user_id: string;
        };
        Update: {
          code_hash?: string;
          created_at?: string;
          id?: string;
          used_at?: string | null;
          user_id?: string;
        };
        Relationships: [];
      };
      migration_jobs: {
        Row: {
          arquivo_url: string | null;
          created_at: string;
          criado_por: string | null;
          erros: number | null;
          id: string;
          importadas: number | null;
          mapeamento: Json | null;
          relatorio: Json | null;
          status: string;
          tenant_id: string;
          tipo: string;
          total_linhas: number | null;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          arquivo_url?: string | null;
          created_at?: string;
          criado_por?: string | null;
          erros?: number | null;
          id?: string;
          importadas?: number | null;
          mapeamento?: Json | null;
          relatorio?: Json | null;
          status?: string;
          tenant_id: string;
          tipo: string;
          total_linhas?: number | null;
          updated_at?: string;
        };
        Update: {
          arquivo_url?: string | null;
          created_at?: string;
          criado_por?: string | null;
          erros?: number | null;
          id?: string;
          importadas?: number | null;
          mapeamento?: Json | null;
          relatorio?: Json | null;
          status?: string;
          tenant_id?: string;
          tipo?: string;
          total_linhas?: number | null;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "migration_jobs_tenant_id_fkey";
            columns: ["tenant_id"];
            isOneToOne: false;
            referencedRelation: "tenants";
            referencedColumns: ["id"];
          },
        ];
      };
      migration_rows: {
        Row: {
          created_at: string;
          dados_mapeados: Json | null;
          dados_originais: Json | null;
          erro_msg: string | null;
          id: string;
          job_id: string;
          linha: number | null;
          status: string;
          tenant_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          dados_mapeados?: Json | null;
          dados_originais?: Json | null;
          erro_msg?: string | null;
          id?: string;
          job_id: string;
          linha?: number | null;
          status?: string;
          tenant_id: string;
        };
        Update: {
          created_at?: string;
          dados_mapeados?: Json | null;
          dados_originais?: Json | null;
          erro_msg?: string | null;
          id?: string;
          job_id?: string;
          linha?: number | null;
          status?: string;
          tenant_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "migration_rows_job_id_fkey";
            columns: ["job_id"];
            isOneToOne: false;
            referencedRelation: "migration_jobs";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "migration_rows_tenant_id_fkey";
            columns: ["tenant_id"];
            isOneToOne: false;
            referencedRelation: "tenants";
            referencedColumns: ["id"];
          },
        ];
      };
      movimentacoes_estoque: {
        Row: {
          created_at: string;
          created_by: string | null;
          id: string;
          loja_id: string;
          motivo: string | null;
          quantidade: number;
          tenant_id: string;
          tipo: string;
          variante_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          created_by?: string | null;
          id?: string;
          loja_id: string;
          motivo?: string | null;
          quantidade: number;
          tenant_id: string;
          tipo: string;
          variante_id: string;
        };
        Update: {
          created_at?: string;
          created_by?: string | null;
          id?: string;
          loja_id?: string;
          motivo?: string | null;
          quantidade?: number;
          tenant_id?: string;
          tipo?: string;
          variante_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "movimentacoes_estoque_loja_id_fkey";
            columns: ["loja_id"];
            isOneToOne: false;
            referencedRelation: "lojas";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "movimentacoes_estoque_tenant_id_fkey";
            columns: ["tenant_id"];
            isOneToOne: false;
            referencedRelation: "tenants";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "movimentacoes_estoque_variante_id_fkey";
            columns: ["variante_id"];
            isOneToOne: false;
            referencedRelation: "produto_variantes";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "movimentacoes_estoque_variante_id_fkey";
            columns: ["variante_id"];
            isOneToOne: false;
            referencedRelation: "variantes_disponiveis";
            referencedColumns: ["id"];
          },
        ];
      };
      ncm_referencia: {
        Row: {
          codigo: string;
          created_at: string;
          descricao: string;
        };
        ComputedFields: never;
        Insert: {
          codigo: string;
          created_at?: string;
          descricao: string;
        };
        Update: {
          codigo?: string;
          created_at?: string;
          descricao?: string;
        };
        Relationships: [];
      };
      niveis_fidelidade: {
        Row: {
          beneficio_extra_percentual: number | null;
          cor: string | null;
          created_at: string | null;
          id: string;
          nome: string;
          tenant_id: string | null;
          valor_minimo_acumulado: number;
        };
        ComputedFields: never;
        Insert: {
          beneficio_extra_percentual?: number | null;
          cor?: string | null;
          created_at?: string | null;
          id?: string;
          nome: string;
          tenant_id?: string | null;
          valor_minimo_acumulado: number;
        };
        Update: {
          beneficio_extra_percentual?: number | null;
          cor?: string | null;
          created_at?: string | null;
          id?: string;
          nome?: string;
          tenant_id?: string | null;
          valor_minimo_acumulado?: number;
        };
        Relationships: [
          {
            foreignKeyName: "niveis_fidelidade_tenant_id_fkey";
            columns: ["tenant_id"];
            isOneToOne: false;
            referencedRelation: "tenants";
            referencedColumns: ["id"];
          },
        ];
      };
      notas_fiscais: {
        Row: {
          ambiente: string;
          chave_acesso: string | null;
          contingencia: boolean;
          created_at: string;
          danfe_url: string | null;
          data_cancelamento: string | null;
          data_emissao: string | null;
          emitida_offline_em: string | null;
          focus_nfe_ref: string | null;
          forma_emissao: string | null;
          id: string;
          motivo_rejeicao: string | null;
          numero: string | null;
          serie: string | null;
          status: string;
          tenant_id: string;
          tipo: string;
          updated_at: string;
          valor_total: number;
          venda_id: string | null;
          xml_url: string | null;
        };
        ComputedFields: never;
        Insert: {
          ambiente?: string;
          chave_acesso?: string | null;
          contingencia?: boolean;
          created_at?: string;
          danfe_url?: string | null;
          data_cancelamento?: string | null;
          data_emissao?: string | null;
          emitida_offline_em?: string | null;
          focus_nfe_ref?: string | null;
          forma_emissao?: string | null;
          id?: string;
          motivo_rejeicao?: string | null;
          numero?: string | null;
          serie?: string | null;
          status?: string;
          tenant_id: string;
          tipo: string;
          updated_at?: string;
          valor_total: number;
          venda_id?: string | null;
          xml_url?: string | null;
        };
        Update: {
          ambiente?: string;
          chave_acesso?: string | null;
          contingencia?: boolean;
          created_at?: string;
          danfe_url?: string | null;
          data_cancelamento?: string | null;
          data_emissao?: string | null;
          emitida_offline_em?: string | null;
          focus_nfe_ref?: string | null;
          forma_emissao?: string | null;
          id?: string;
          motivo_rejeicao?: string | null;
          numero?: string | null;
          serie?: string | null;
          status?: string;
          tenant_id?: string;
          tipo?: string;
          updated_at?: string;
          valor_total?: number;
          venda_id?: string | null;
          xml_url?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "notas_fiscais_tenant_id_fkey";
            columns: ["tenant_id"];
            isOneToOne: false;
            referencedRelation: "tenants";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "notas_fiscais_venda_id_fkey";
            columns: ["venda_id"];
            isOneToOne: false;
            referencedRelation: "vendas";
            referencedColumns: ["id"];
          },
        ];
      };
      nps_respostas: {
        Row: {
          categoria: string | null;
          cliente_id: string | null;
          comentario: string | null;
          created_at: string;
          id: string;
          nota: number;
          respondido_em: string | null;
          resumo_ia: string | null;
          sentimento: string | null;
          tenant_id: string;
          token: string | null;
          venda_id: string | null;
        };
        ComputedFields: never;
        Insert: {
          categoria?: string | null;
          cliente_id?: string | null;
          comentario?: string | null;
          created_at?: string;
          id?: string;
          nota: number;
          respondido_em?: string | null;
          resumo_ia?: string | null;
          sentimento?: string | null;
          tenant_id: string;
          token?: string | null;
          venda_id?: string | null;
        };
        Update: {
          categoria?: string | null;
          cliente_id?: string | null;
          comentario?: string | null;
          created_at?: string;
          id?: string;
          nota?: number;
          respondido_em?: string | null;
          resumo_ia?: string | null;
          sentimento?: string | null;
          tenant_id?: string;
          token?: string | null;
          venda_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "nps_respostas_cliente_id_fkey";
            columns: ["cliente_id"];
            isOneToOne: false;
            referencedRelation: "clientes";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "nps_respostas_tenant_id_fkey";
            columns: ["tenant_id"];
            isOneToOne: false;
            referencedRelation: "tenants";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "nps_respostas_venda_id_fkey";
            columns: ["venda_id"];
            isOneToOne: false;
            referencedRelation: "vendas";
            referencedColumns: ["id"];
          },
        ];
      };
      nps_templates: {
        Row: {
          ativo: boolean | null;
          contexto: string;
          created_at: string;
          delay_horas: number | null;
          id: string;
          mensagem_agradecimento: string | null;
          nome: string;
          pergunta: string;
          pergunta_complementar: string | null;
          tenant_id: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          ativo?: boolean | null;
          contexto?: string;
          created_at?: string;
          delay_horas?: number | null;
          id?: string;
          mensagem_agradecimento?: string | null;
          nome: string;
          pergunta: string;
          pergunta_complementar?: string | null;
          tenant_id: string;
          updated_at?: string;
        };
        Update: {
          ativo?: boolean | null;
          contexto?: string;
          created_at?: string;
          delay_horas?: number | null;
          id?: string;
          mensagem_agradecimento?: string | null;
          nome?: string;
          pergunta?: string;
          pergunta_complementar?: string | null;
          tenant_id?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      onboarding_phases: {
        Row: {
          active_step: string | null;
          created_at: string;
          phase1_complete: boolean;
          phase1_completed_at: string | null;
          phase2_complete: boolean;
          phase2_completed_at: string | null;
          phase3_complete: boolean;
          phase3_completed_at: string | null;
          skipped_steps: string[];
          tenant_id: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          active_step?: string | null;
          created_at?: string;
          phase1_complete?: boolean;
          phase1_completed_at?: string | null;
          phase2_complete?: boolean;
          phase2_completed_at?: string | null;
          phase3_complete?: boolean;
          phase3_completed_at?: string | null;
          skipped_steps?: string[];
          tenant_id: string;
          updated_at?: string;
        };
        Update: {
          active_step?: string | null;
          created_at?: string;
          phase1_complete?: boolean;
          phase1_completed_at?: string | null;
          phase2_complete?: boolean;
          phase2_completed_at?: string | null;
          phase3_complete?: boolean;
          phase3_completed_at?: string | null;
          skipped_steps?: string[];
          tenant_id?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "onboarding_phases_tenant_id_fkey";
            columns: ["tenant_id"];
            isOneToOne: true;
            referencedRelation: "tenants";
            referencedColumns: ["id"];
          },
        ];
      };
      onboarding_steps: {
        Row: {
          completed_at: string;
          created_at: string;
          event: string | null;
          field_errors: Json | null;
          id: string;
          step: string;
          tenant_id: string;
          user_id: string | null;
        };
        ComputedFields: never;
        Insert: {
          completed_at?: string;
          created_at?: string;
          event?: string | null;
          field_errors?: Json | null;
          id?: string;
          step: string;
          tenant_id: string;
          user_id?: string | null;
        };
        Update: {
          completed_at?: string;
          created_at?: string;
          event?: string | null;
          field_errors?: Json | null;
          id?: string;
          step?: string;
          tenant_id?: string;
          user_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "onboarding_steps_tenant_id_fkey";
            columns: ["tenant_id"];
            isOneToOne: false;
            referencedRelation: "tenants";
            referencedColumns: ["id"];
          },
        ];
      };
      pagamentos_venda: {
        Row: {
          created_at: string;
          forma_pagamento: string;
          id: string;
          maquininha_nome: string | null;
          paid_at: string | null;
          parcelas: number | null;
          provider: string | null;
          provider_id: string | null;
          qr_code_payload: string | null;
          status: string | null;
          taxa_fixa_aplicada_centavos: number | null;
          taxa_porcentagem_aplicada: number | null;
          taxa_valor: number | null;
          tenant_id: string;
          troco: number;
          valor: number;
          valor_recebido: number | null;
          venda_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          forma_pagamento: string;
          id?: string;
          maquininha_nome?: string | null;
          paid_at?: string | null;
          parcelas?: number | null;
          provider?: string | null;
          provider_id?: string | null;
          qr_code_payload?: string | null;
          status?: string | null;
          taxa_fixa_aplicada_centavos?: number | null;
          taxa_porcentagem_aplicada?: number | null;
          taxa_valor?: number | null;
          tenant_id: string;
          troco?: number;
          valor: number;
          valor_recebido?: number | null;
          venda_id: string;
        };
        Update: {
          created_at?: string;
          forma_pagamento?: string;
          id?: string;
          maquininha_nome?: string | null;
          paid_at?: string | null;
          parcelas?: number | null;
          provider?: string | null;
          provider_id?: string | null;
          qr_code_payload?: string | null;
          status?: string | null;
          taxa_fixa_aplicada_centavos?: number | null;
          taxa_porcentagem_aplicada?: number | null;
          taxa_valor?: number | null;
          tenant_id?: string;
          troco?: number;
          valor?: number;
          valor_recebido?: number | null;
          venda_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "pagamentos_venda_tenant_id_fkey";
            columns: ["tenant_id"];
            isOneToOne: false;
            referencedRelation: "tenants";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "pagamentos_venda_venda_id_fkey";
            columns: ["venda_id"];
            isOneToOne: false;
            referencedRelation: "vendas";
            referencedColumns: ["id"];
          },
        ];
      };
      payment_events: {
        Row: {
          created_at: string;
          event_type: string;
          external_id: string | null;
          id: string;
          payload: Json | null;
          processed: boolean;
          processed_at: string | null;
          provider: string;
          tenant_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          event_type: string;
          external_id?: string | null;
          id?: string;
          payload?: Json | null;
          processed?: boolean;
          processed_at?: string | null;
          provider: string;
          tenant_id: string;
        };
        Update: {
          created_at?: string;
          event_type?: string;
          external_id?: string | null;
          id?: string;
          payload?: Json | null;
          processed?: boolean;
          processed_at?: string | null;
          provider?: string;
          tenant_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "payment_events_tenant_id_fkey";
            columns: ["tenant_id"];
            isOneToOne: false;
            referencedRelation: "tenants";
            referencedColumns: ["id"];
          },
        ];
      };
      plan_prices: {
        Row: {
          ativo: boolean | null;
          billing_cycle: string;
          created_at: string;
          external_plan_id: string | null;
          id: string;
          plan: string;
          price_cents: number;
          provider: string;
          valor_por_nota_excedente_cents: number;
        };
        ComputedFields: never;
        Insert: {
          ativo?: boolean | null;
          billing_cycle: string;
          created_at?: string;
          external_plan_id?: string | null;
          id?: string;
          plan: string;
          price_cents: number;
          provider?: string;
          valor_por_nota_excedente_cents?: number;
        };
        Update: {
          ativo?: boolean | null;
          billing_cycle?: string;
          created_at?: string;
          external_plan_id?: string | null;
          id?: string;
          plan?: string;
          price_cents?: number;
          provider?: string;
          valor_por_nota_excedente_cents?: number;
        };
        Relationships: [];
      };
      platform_admins: {
        Row: {
          created_at: string;
          id: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: string;
          user_id: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      platform_settings: {
        Row: {
          id: string;
          maintenance_mode: boolean | null;
          max_tenants: number | null;
          platform_fee_percent: number | null;
          signup_enabled: boolean | null;
          support_whatsapp: string | null;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          id?: string;
          maintenance_mode?: boolean | null;
          max_tenants?: number | null;
          platform_fee_percent?: number | null;
          signup_enabled?: boolean | null;
          support_whatsapp?: string | null;
          updated_at?: string;
        };
        Update: {
          id?: string;
          maintenance_mode?: boolean | null;
          max_tenants?: number | null;
          platform_fee_percent?: number | null;
          signup_enabled?: boolean | null;
          support_whatsapp?: string | null;
          updated_at?: string;
        };
        Relationships: [];
      };
      portal_contador_acessos: {
        Row: {
          ativo: boolean;
          cpf_contador: string | null;
          created_at: string;
          email_contador: string;
          id: string;
          nome_contador: string;
          tenant_id: string;
          ultimo_acesso: string | null;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          ativo?: boolean;
          cpf_contador?: string | null;
          created_at?: string;
          email_contador: string;
          id?: string;
          nome_contador: string;
          tenant_id: string;
          ultimo_acesso?: string | null;
          user_id: string;
        };
        Update: {
          ativo?: boolean;
          cpf_contador?: string | null;
          created_at?: string;
          email_contador?: string;
          id?: string;
          nome_contador?: string;
          tenant_id?: string;
          ultimo_acesso?: string | null;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "portal_contador_acessos_tenant_id_fkey";
            columns: ["tenant_id"];
            isOneToOne: false;
            referencedRelation: "tenants";
            referencedColumns: ["id"];
          },
        ];
      };
      produto_lotes: {
        Row: {
          ativo: boolean | null;
          codigo_lote: string;
          created_at: string;
          custo_unitario: number | null;
          data_fabricacao: string | null;
          data_validade: string | null;
          fornecedor: string | null;
          id: string;
          loja_id: string | null;
          observacoes: string | null;
          produto_id: string;
          quantidade: number;
          tenant_id: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          ativo?: boolean | null;
          codigo_lote: string;
          created_at?: string;
          custo_unitario?: number | null;
          data_fabricacao?: string | null;
          data_validade?: string | null;
          fornecedor?: string | null;
          id?: string;
          loja_id?: string | null;
          observacoes?: string | null;
          produto_id: string;
          quantidade?: number;
          tenant_id: string;
          updated_at?: string;
        };
        Update: {
          ativo?: boolean | null;
          codigo_lote?: string;
          created_at?: string;
          custo_unitario?: number | null;
          data_fabricacao?: string | null;
          data_validade?: string | null;
          fornecedor?: string | null;
          id?: string;
          loja_id?: string | null;
          observacoes?: string | null;
          produto_id?: string;
          quantidade?: number;
          tenant_id?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "produto_lotes_loja_id_fkey";
            columns: ["loja_id"];
            isOneToOne: false;
            referencedRelation: "lojas";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "produto_lotes_produto_id_fkey";
            columns: ["produto_id"];
            isOneToOne: false;
            referencedRelation: "produtos";
            referencedColumns: ["id"];
          },
        ];
      };
      produto_variantes: {
        Row: {
          ativo: boolean;
          cor: string | null;
          ean: string | null;
          etiquetas_pendentes: number;
          created_at: string;
          estoque: number | null;
          estoque_minimo: number | null;
          id: string;
          nome: string;
          produto_id: string;
          tamanho: string | null;
          tenant_id: string;
        };
        ComputedFields: never;
        Insert: {
          ativo?: boolean;
          cor?: string | null;
          ean?: string | null;
          etiquetas_pendentes?: number;
          created_at?: string;
          estoque?: number | null;
          estoque_minimo?: number | null;
          id?: string;
          nome: string;
          produto_id: string;
          tamanho?: string | null;
          tenant_id: string;
        };
        Update: {
          ativo?: boolean;
          cor?: string | null;
          ean?: string | null;
          etiquetas_pendentes?: number;
          created_at?: string;
          estoque?: number | null;
          estoque_minimo?: number | null;
          id?: string;
          nome?: string;
          produto_id?: string;
          tamanho?: string | null;
          tenant_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "produto_variantes_produto_id_fkey";
            columns: ["produto_id"];
            isOneToOne: false;
            referencedRelation: "produtos";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "produto_variantes_tenant_id_fkey";
            columns: ["tenant_id"];
            isOneToOne: false;
            referencedRelation: "tenants";
            referencedColumns: ["id"];
          },
        ];
      };
      produtos: {
        Row: {
          ativo: boolean | null;
          categoria_id: string | null;
          cfop: string | null;
          codigo_barras: string | null;
          created_at: string;
          created_by: string | null;
          csosn: string | null;
          descricao: string | null;
          ean: string | null;
          fornecedor_id: string | null;
          ibs_cbs: Json | null;
          id: string;
          loja_id: string | null;
          marca: string | null;
          ncm: string | null;
          nome: string;
          origem_mercadoria: number | null;
          preco_custo: number | null;
          preco_venda: number | null;
          sku: string | null;
          tenant_id: string;
          unidade_medida: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          ativo?: boolean | null;
          categoria_id?: string | null;
          cfop?: string | null;
          codigo_barras?: string | null;
          created_at?: string;
          created_by?: string | null;
          csosn?: string | null;
          descricao?: string | null;
          ean?: string | null;
          fornecedor_id?: string | null;
          ibs_cbs?: Json | null;
          id?: string;
          loja_id?: string | null;
          marca?: string | null;
          ncm?: string | null;
          nome: string;
          origem_mercadoria?: number | null;
          preco_custo?: number | null;
          preco_venda?: number | null;
          sku?: string | null;
          tenant_id: string;
          unidade_medida?: string;
          updated_at?: string;
        };
        Update: {
          ativo?: boolean | null;
          categoria_id?: string | null;
          cfop?: string | null;
          codigo_barras?: string | null;
          created_at?: string;
          created_by?: string | null;
          csosn?: string | null;
          descricao?: string | null;
          ean?: string | null;
          fornecedor_id?: string | null;
          ibs_cbs?: Json | null;
          id?: string;
          loja_id?: string | null;
          marca?: string | null;
          ncm?: string | null;
          nome?: string;
          origem_mercadoria?: number | null;
          preco_custo?: number | null;
          preco_venda?: number | null;
          sku?: string | null;
          tenant_id?: string;
          unidade_medida?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "produtos_categoria_id_fkey";
            columns: ["categoria_id"];
            isOneToOne: false;
            referencedRelation: "categorias";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "produtos_fornecedor_id_fkey";
            columns: ["fornecedor_id"];
            isOneToOne: false;
            referencedRelation: "fornecedores";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "produtos_loja_id_fkey";
            columns: ["loja_id"];
            isOneToOne: false;
            referencedRelation: "lojas";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "produtos_tenant_id_fkey";
            columns: ["tenant_id"];
            isOneToOne: false;
            referencedRelation: "tenants";
            referencedColumns: ["id"];
          },
        ];
      };
      public_rate_limits: {
        Row: {
          action: string;
          attempts: number;
          id: string;
          ip: unknown;
          window_start: string;
        };
        ComputedFields: never;
        Insert: {
          action: string;
          attempts?: number;
          id?: string;
          ip: unknown;
          window_start?: string;
        };
        Update: {
          action?: string;
          attempts?: number;
          id?: string;
          ip?: unknown;
          window_start?: string;
        };
        Relationships: [];
      };
      referral_configs: {
        Row: {
          code: string;
          created_at: string | null;
          id: string;
          tenant_id: string;
          updated_at: string | null;
        };
        ComputedFields: never;
        Insert: {
          code: string;
          created_at?: string | null;
          id?: string;
          tenant_id: string;
          updated_at?: string | null;
        };
        Update: {
          code?: string;
          created_at?: string | null;
          id?: string;
          tenant_id?: string;
          updated_at?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "referral_configs_tenant_id_fkey";
            columns: ["tenant_id"];
            isOneToOne: false;
            referencedRelation: "tenants";
            referencedColumns: ["id"];
          },
        ];
      };
      referrals: {
        Row: {
          converted_at: string | null;
          created_at: string;
          id: string;
          referral_code: string;
          referred_discount_pct: number | null;
          referred_tenant_id: string | null;
          referrer_tenant_id: string;
          reward_months: number | null;
          rewarded_at: string | null;
          status: string;
        };
        ComputedFields: never;
        Insert: {
          converted_at?: string | null;
          created_at?: string;
          id?: string;
          referral_code: string;
          referred_discount_pct?: number | null;
          referred_tenant_id?: string | null;
          referrer_tenant_id: string;
          reward_months?: number | null;
          rewarded_at?: string | null;
          status?: string;
        };
        Update: {
          converted_at?: string | null;
          created_at?: string;
          id?: string;
          referral_code?: string;
          referred_discount_pct?: number | null;
          referred_tenant_id?: string | null;
          referrer_tenant_id?: string;
          reward_months?: number | null;
          rewarded_at?: string | null;
          status?: string;
        };
        Relationships: [
          {
            foreignKeyName: "referrals_referred_tenant_id_fkey";
            columns: ["referred_tenant_id"];
            isOneToOne: false;
            referencedRelation: "tenants";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "referrals_referrer_tenant_id_fkey";
            columns: ["referrer_tenant_id"];
            isOneToOne: false;
            referencedRelation: "tenants";
            referencedColumns: ["id"];
          },
        ];
      };
      registros_ponto: {
        Row: {
          ajustado_por: string | null;
          created_at: string;
          data: string;
          entrada1: string | null;
          entrada2: string | null;
          entrada3: string | null;
          funcionario_id: string;
          horas_extras: number | null;
          id: string;
          justificativa: string | null;
          loja_id: string | null;
          minutos_deficit: number;
          minutos_extra: number;
          saida1: string | null;
          saida2: string | null;
          saida3: string | null;
          tenant_id: string;
          tipo: string;
          total_horas: number | null;
        };
        ComputedFields: never;
        Insert: {
          ajustado_por?: string | null;
          created_at?: string;
          data: string;
          entrada1?: string | null;
          entrada2?: string | null;
          entrada3?: string | null;
          funcionario_id: string;
          horas_extras?: number | null;
          id?: string;
          justificativa?: string | null;
          loja_id?: string | null;
          minutos_deficit?: number;
          minutos_extra?: number;
          saida1?: string | null;
          saida2?: string | null;
          saida3?: string | null;
          tenant_id: string;
          tipo?: string;
          total_horas?: number | null;
        };
        Update: {
          ajustado_por?: string | null;
          created_at?: string;
          data?: string;
          entrada1?: string | null;
          entrada2?: string | null;
          entrada3?: string | null;
          funcionario_id?: string;
          horas_extras?: number | null;
          id?: string;
          justificativa?: string | null;
          loja_id?: string | null;
          minutos_deficit?: number;
          minutos_extra?: number;
          saida1?: string | null;
          saida2?: string | null;
          saida3?: string | null;
          tenant_id?: string;
          tipo?: string;
          total_horas?: number | null;
        };
        Relationships: [
          {
            foreignKeyName: "registros_ponto_funcionario_id_fkey";
            columns: ["funcionario_id"];
            isOneToOne: false;
            referencedRelation: "funcionarios";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "registros_ponto_loja_id_fkey";
            columns: ["loja_id"];
            isOneToOne: false;
            referencedRelation: "lojas";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "registros_ponto_tenant_id_fkey";
            columns: ["tenant_id"];
            isOneToOne: false;
            referencedRelation: "tenants";
            referencedColumns: ["id"];
          },
        ];
      };
      reservas_pecas: {
        Row: {
          aviso_enviado: boolean;
          cliente_id: string | null;
          cliente_nome: string | null;
          cliente_telefone: string | null;
          created_at: string;
          criado_por: string | null;
          expira_em: string;
          id: string;
          loja_id: string | null;
          observacao: string | null;
          origem: string;
          produto_id: string | null;
          quantidade: number;
          sinal_centavos: number;
          status: string;
          tenant_id: string;
          updated_at: string;
          variante_id: string;
        };
        ComputedFields: never;
        Insert: {
          aviso_enviado?: boolean;
          cliente_id?: string | null;
          cliente_nome?: string | null;
          cliente_telefone?: string | null;
          created_at?: string;
          criado_por?: string | null;
          expira_em: string;
          id?: string;
          loja_id?: string | null;
          observacao?: string | null;
          origem?: string;
          produto_id?: string | null;
          quantidade?: number;
          sinal_centavos?: number;
          status?: string;
          tenant_id: string;
          updated_at?: string;
          variante_id: string;
        };
        Update: {
          aviso_enviado?: boolean;
          cliente_id?: string | null;
          cliente_nome?: string | null;
          cliente_telefone?: string | null;
          created_at?: string;
          criado_por?: string | null;
          expira_em?: string;
          id?: string;
          loja_id?: string | null;
          observacao?: string | null;
          origem?: string;
          produto_id?: string | null;
          quantidade?: number;
          sinal_centavos?: number;
          status?: string;
          tenant_id?: string;
          updated_at?: string;
          variante_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "reservas_pecas_cliente_id_fkey";
            columns: ["cliente_id"];
            isOneToOne: false;
            referencedRelation: "clientes";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "reservas_pecas_loja_id_fkey";
            columns: ["loja_id"];
            isOneToOne: false;
            referencedRelation: "lojas";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "reservas_pecas_produto_id_fkey";
            columns: ["produto_id"];
            isOneToOne: false;
            referencedRelation: "produtos";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "reservas_pecas_tenant_id_fkey";
            columns: ["tenant_id"];
            isOneToOne: false;
            referencedRelation: "tenants";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "reservas_pecas_variante_id_fkey";
            columns: ["variante_id"];
            isOneToOne: false;
            referencedRelation: "produto_variantes";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "reservas_pecas_variante_id_fkey";
            columns: ["variante_id"];
            isOneToOne: false;
            referencedRelation: "variantes_disponiveis";
            referencedColumns: ["id"];
          },
        ];
      };
      rh_jornada_config: {
        Row: {
          horario_entrada: string;
          horario_saida: string;
          minutos_almoco: number;
          percentual_hora_extra: number;
          tenant_id: string;
          tolerancia_minutos: number;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          horario_entrada?: string;
          horario_saida?: string;
          minutos_almoco?: number;
          percentual_hora_extra?: number;
          tenant_id: string;
          tolerancia_minutos?: number;
          updated_at?: string;
        };
        Update: {
          horario_entrada?: string;
          horario_saida?: string;
          minutos_almoco?: number;
          percentual_hora_extra?: number;
          tenant_id?: string;
          tolerancia_minutos?: number;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "rh_jornada_config_tenant_id_fkey";
            columns: ["tenant_id"];
            isOneToOne: true;
            referencedRelation: "tenants";
            referencedColumns: ["id"];
          },
        ];
      };
      role_discount_limits: {
        Row: {
          created_at: string;
          desconto_max_percentual: number;
          exige_aprovacao: boolean | null;
          id: string;
          role: string;
          tenant_id: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          desconto_max_percentual?: number;
          exige_aprovacao?: boolean | null;
          id?: string;
          role: string;
          tenant_id: string;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          desconto_max_percentual?: number;
          exige_aprovacao?: boolean | null;
          id?: string;
          role?: string;
          tenant_id?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      security_events: {
        Row: {
          created_at: string;
          details: Json | null;
          event_type: string;
          id: string;
          ip: unknown;
          tenant_id: string | null;
          user_id: string | null;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          details?: Json | null;
          event_type: string;
          id?: string;
          ip?: unknown;
          tenant_id?: string | null;
          user_id?: string | null;
        };
        Update: {
          created_at?: string;
          details?: Json | null;
          event_type?: string;
          id?: string;
          ip?: unknown;
          tenant_id?: string | null;
          user_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "security_events_tenant_id_fkey";
            columns: ["tenant_id"];
            isOneToOne: false;
            referencedRelation: "tenants";
            referencedColumns: ["id"];
          },
        ];
      };
      security_rules: {
        Row: {
          created_at: string;
          id: string;
          reason: string | null;
          type: string;
          value: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: string;
          reason?: string | null;
          type: string;
          value: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          reason?: string | null;
          type?: string;
          value?: string;
        };
        Relationships: [];
      };
      segmentos: {
        Row: {
          ativo: boolean | null;
          cor: string | null;
          created_at: string;
          descricao: string | null;
          id: string;
          nome: string;
          regras: Json | null;
          tenant_id: string;
          tipo: string;
          total_clientes: number | null;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          ativo?: boolean | null;
          cor?: string | null;
          created_at?: string;
          descricao?: string | null;
          id?: string;
          nome: string;
          regras?: Json | null;
          tenant_id: string;
          tipo?: string;
          total_clientes?: number | null;
          updated_at?: string;
        };
        Update: {
          ativo?: boolean | null;
          cor?: string | null;
          created_at?: string;
          descricao?: string | null;
          id?: string;
          nome?: string;
          regras?: Json | null;
          tenant_id?: string;
          tipo?: string;
          total_clientes?: number | null;
          updated_at?: string;
        };
        Relationships: [];
      };
      stripe_events: {
        Row: {
          event_id: string;
          processed_at: string;
          type: string;
        };
        ComputedFields: never;
        Insert: {
          event_id: string;
          processed_at?: string;
          type: string;
        };
        Update: {
          event_id?: string;
          processed_at?: string;
          type?: string;
        };
        Relationships: [];
      };
      subscriptions: {
        Row: {
          abacatepay_charge_id: string | null;
          abacatepay_subscription_id: string | null;
          billing_cycle: string;
          cancel_at_period_end: boolean;
          cancel_feedback: string | null;
          cancel_reason: string | null;
          canceled_at: string | null;
          created_at: string;
          current_period_end: string | null;
          current_period_start: string | null;
          discount_pct: number | null;
          environment: string;
          id: string;
          payment_provider: string;
          plan: string | null;
          price_cents: number | null;
          price_id: string | null;
          product_id: string | null;
          referral_code: string | null;
          status: string;
          stripe_customer_id: string | null;
          stripe_subscription_id: string | null;
          tenant_id: string | null;
          updated_at: string;
          user_id: string | null;
        };
        ComputedFields: never;
        Insert: {
          abacatepay_charge_id?: string | null;
          abacatepay_subscription_id?: string | null;
          billing_cycle?: string;
          cancel_at_period_end?: boolean;
          cancel_feedback?: string | null;
          cancel_reason?: string | null;
          canceled_at?: string | null;
          created_at?: string;
          current_period_end?: string | null;
          current_period_start?: string | null;
          discount_pct?: number | null;
          environment?: string;
          id?: string;
          payment_provider?: string;
          plan?: string | null;
          price_cents?: number | null;
          price_id?: string | null;
          product_id?: string | null;
          referral_code?: string | null;
          status?: string;
          stripe_customer_id?: string | null;
          stripe_subscription_id?: string | null;
          tenant_id?: string | null;
          updated_at?: string;
          user_id?: string | null;
        };
        Update: {
          abacatepay_charge_id?: string | null;
          abacatepay_subscription_id?: string | null;
          billing_cycle?: string;
          cancel_at_period_end?: boolean;
          cancel_feedback?: string | null;
          cancel_reason?: string | null;
          canceled_at?: string | null;
          created_at?: string;
          current_period_end?: string | null;
          current_period_start?: string | null;
          discount_pct?: number | null;
          environment?: string;
          id?: string;
          payment_provider?: string;
          plan?: string | null;
          price_cents?: number | null;
          price_id?: string | null;
          product_id?: string | null;
          referral_code?: string | null;
          status?: string;
          stripe_customer_id?: string | null;
          stripe_subscription_id?: string | null;
          tenant_id?: string | null;
          updated_at?: string;
          user_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "subscriptions_tenant_id_fkey";
            columns: ["tenant_id"];
            isOneToOne: false;
            referencedRelation: "tenants";
            referencedColumns: ["id"];
          },
        ];
      };
      support_messages: {
        Row: {
          attachments: NonNullable<Json>;
          body: string;
          created_at: string;
          id: string;
          sender_id: string;
          sender_role: string;
          ticket_id: string;
        };
        ComputedFields: never;
        Insert: {
          attachments?: NonNullable<Json>;
          body: string;
          created_at?: string;
          id?: string;
          sender_id: string;
          sender_role: string;
          ticket_id: string;
        };
        Update: {
          attachments?: NonNullable<Json>;
          body?: string;
          created_at?: string;
          id?: string;
          sender_id?: string;
          sender_role?: string;
          ticket_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "support_messages_ticket_id_fkey";
            columns: ["ticket_id"];
            isOneToOne: false;
            referencedRelation: "support_tickets";
            referencedColumns: ["id"];
          },
        ];
      };
      support_tickets: {
        Row: {
          created_at: string;
          id: string;
          last_message_at: string;
          priority: string;
          status: string;
          subject: string;
          tenant_id: string | null;
          unread_admin: number;
          unread_user: number;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: string;
          last_message_at?: string;
          priority?: string;
          status?: string;
          subject: string;
          tenant_id?: string | null;
          unread_admin?: number;
          unread_user?: number;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          last_message_at?: string;
          priority?: string;
          status?: string;
          subject?: string;
          tenant_id?: string | null;
          unread_admin?: number;
          unread_user?: number;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "support_tickets_tenant_id_fkey";
            columns: ["tenant_id"];
            isOneToOne: false;
            referencedRelation: "tenants";
            referencedColumns: ["id"];
          },
        ];
      };
      suppressed_emails: {
        Row: {
          created_at: string;
          email: string;
          id: string;
          metadata: Json | null;
          reason: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          email: string;
          id?: string;
          metadata?: Json | null;
          reason: string;
        };
        Update: {
          created_at?: string;
          email?: string;
          id?: string;
          metadata?: Json | null;
          reason?: string;
        };
        Relationships: [];
      };
      system_health_logs: {
        Row: {
          created_at: string;
          details: Json | null;
          id: string;
          latency_ms: number | null;
          service: string;
          status: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          details?: Json | null;
          id?: string;
          latency_ms?: number | null;
          service: string;
          status: string;
        };
        Update: {
          created_at?: string;
          details?: Json | null;
          id?: string;
          latency_ms?: number | null;
          service?: string;
          status?: string;
        };
        Relationships: [];
      };
      system_settings: {
        Row: {
          created_at: string | null;
          key: string;
          updated_at: string | null;
          value: string | null;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string | null;
          key: string;
          updated_at?: string | null;
          value?: string | null;
        };
        Update: {
          created_at?: string | null;
          key?: string;
          updated_at?: string | null;
          value?: string | null;
        };
        Relationships: [];
      };
      tenant_members: {
        Row: {
          ativo: boolean;
          avatar_url: string | null;
          comissao_percentual: number | null;
          created_at: string;
          id: string;
          invited_by: string | null;
          nome: string | null;
          role: string;
          tenant_id: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          ativo?: boolean;
          avatar_url?: string | null;
          comissao_percentual?: number | null;
          created_at?: string;
          id?: string;
          invited_by?: string | null;
          nome?: string | null;
          role?: string;
          tenant_id: string;
          user_id: string;
        };
        Update: {
          ativo?: boolean;
          avatar_url?: string | null;
          comissao_percentual?: number | null;
          created_at?: string;
          id?: string;
          invited_by?: string | null;
          nome?: string | null;
          role?: string;
          tenant_id?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "tenant_members_tenant_id_fkey";
            columns: ["tenant_id"];
            isOneToOne: false;
            referencedRelation: "tenants";
            referencedColumns: ["id"];
          },
        ];
      };
      tenants: {
        Row: {
          abacatepay_customer_id: string | null;
          abacatepay_subscription_id: string | null;
          address: Json | null;
          canceled_at: string | null;
          comissao_percentual_default: number;
          contract_ip: unknown;
          contract_signed_at: string | null;
          contract_user_agent: string | null;
          created_at: string;
          deleted_at: string | null;
          document: string | null;
          features: Json | null;
          id: string;
          limite_credito_default: number | null;
          logo_url: string | null;
          onboarding_completed_at: string | null;
          plan: string;
          settings: Json | null;
          slug: string;
          status: string;
          store_name: string;
          stripe_customer_id: string | null;
          stripe_subscription_id: string | null;
          trial_ends_at: string | null;
          updated_at: string;
          whatsapp_phone: string | null;
          zapi_client_token_encrypted: string | null;
          zapi_connected_at: string | null;
          zapi_instance_id: string | null;
          zapi_token: string | null;
          zapi_token_encrypted: string | null;
        };
        ComputedFields: never;
        Insert: {
          abacatepay_customer_id?: string | null;
          abacatepay_subscription_id?: string | null;
          address?: Json | null;
          canceled_at?: string | null;
          comissao_percentual_default?: number;
          contract_ip?: unknown;
          contract_signed_at?: string | null;
          contract_user_agent?: string | null;
          created_at?: string;
          deleted_at?: string | null;
          document?: string | null;
          features?: Json | null;
          id?: string;
          limite_credito_default?: number | null;
          logo_url?: string | null;
          onboarding_completed_at?: string | null;
          plan?: string;
          settings?: Json | null;
          slug: string;
          status?: string;
          store_name: string;
          stripe_customer_id?: string | null;
          stripe_subscription_id?: string | null;
          trial_ends_at?: string | null;
          updated_at?: string;
          whatsapp_phone?: string | null;
          zapi_client_token_encrypted?: string | null;
          zapi_connected_at?: string | null;
          zapi_instance_id?: string | null;
          zapi_token?: string | null;
          zapi_token_encrypted?: string | null;
        };
        Update: {
          abacatepay_customer_id?: string | null;
          abacatepay_subscription_id?: string | null;
          address?: Json | null;
          canceled_at?: string | null;
          comissao_percentual_default?: number;
          contract_ip?: unknown;
          contract_signed_at?: string | null;
          contract_user_agent?: string | null;
          created_at?: string;
          deleted_at?: string | null;
          document?: string | null;
          features?: Json | null;
          id?: string;
          limite_credito_default?: number | null;
          logo_url?: string | null;
          onboarding_completed_at?: string | null;
          plan?: string;
          settings?: Json | null;
          slug?: string;
          status?: string;
          store_name?: string;
          stripe_customer_id?: string | null;
          stripe_subscription_id?: string | null;
          trial_ends_at?: string | null;
          updated_at?: string;
          whatsapp_phone?: string | null;
          zapi_client_token_encrypted?: string | null;
          zapi_connected_at?: string | null;
          zapi_instance_id?: string | null;
          zapi_token?: string | null;
          zapi_token_encrypted?: string | null;
        };
        Relationships: [];
      };
      transferencias_estoque: {
        Row: {
          created_at: string | null;
          id: string;
          loja_destino_id: string;
          loja_origem_id: string;
          observacoes: string | null;
          produto_id: string;
          quantidade: number;
          responsavel_id: string | null;
          status: string;
          tenant_id: string;
          updated_at: string | null;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string | null;
          id?: string;
          loja_destino_id: string;
          loja_origem_id: string;
          observacoes?: string | null;
          produto_id: string;
          quantidade: number;
          responsavel_id?: string | null;
          status?: string;
          tenant_id: string;
          updated_at?: string | null;
        };
        Update: {
          created_at?: string | null;
          id?: string;
          loja_destino_id?: string;
          loja_origem_id?: string;
          observacoes?: string | null;
          produto_id?: string;
          quantidade?: number;
          responsavel_id?: string | null;
          status?: string;
          tenant_id?: string;
          updated_at?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "transferencias_estoque_loja_destino_id_fkey";
            columns: ["loja_destino_id"];
            isOneToOne: false;
            referencedRelation: "lojas";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "transferencias_estoque_loja_origem_id_fkey";
            columns: ["loja_origem_id"];
            isOneToOne: false;
            referencedRelation: "lojas";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "transferencias_estoque_produto_id_fkey";
            columns: ["produto_id"];
            isOneToOne: false;
            referencedRelation: "produtos";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "transferencias_estoque_tenant_id_fkey";
            columns: ["tenant_id"];
            isOneToOne: false;
            referencedRelation: "tenants";
            referencedColumns: ["id"];
          },
        ];
      };
      trial_feedback: {
        Row: {
          created_at: string;
          feedback: string | null;
          id: string;
          rating: number | null;
          tenant_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          feedback?: string | null;
          id?: string;
          rating?: number | null;
          tenant_id: string;
        };
        Update: {
          created_at?: string;
          feedback?: string | null;
          id?: string;
          rating?: number | null;
          tenant_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "trial_feedback_tenant_id_fkey";
            columns: ["tenant_id"];
            isOneToOne: false;
            referencedRelation: "tenants";
            referencedColumns: ["id"];
          },
        ];
      };
      trocas: {
        Row: {
          aprovada_por: string | null;
          cliente_id: string | null;
          created_at: string;
          id: string;
          motivo: string;
          observacoes: string | null;
          processada_em: string | null;
          status: string;
          tenant_id: string;
          tipo: string;
          updated_at: string;
          valor_credito: number;
          venda_id: string | null;
        };
        ComputedFields: never;
        Insert: {
          aprovada_por?: string | null;
          cliente_id?: string | null;
          created_at?: string;
          id?: string;
          motivo: string;
          observacoes?: string | null;
          processada_em?: string | null;
          status?: string;
          tenant_id: string;
          tipo?: string;
          updated_at?: string;
          valor_credito?: number;
          venda_id?: string | null;
        };
        Update: {
          aprovada_por?: string | null;
          cliente_id?: string | null;
          created_at?: string;
          id?: string;
          motivo?: string;
          observacoes?: string | null;
          processada_em?: string | null;
          status?: string;
          tenant_id?: string;
          tipo?: string;
          updated_at?: string;
          valor_credito?: number;
          venda_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "trocas_cliente_id_fkey";
            columns: ["cliente_id"];
            isOneToOne: false;
            referencedRelation: "clientes";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "trocas_tenant_id_fkey";
            columns: ["tenant_id"];
            isOneToOne: false;
            referencedRelation: "tenants";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "trocas_venda_id_fkey";
            columns: ["venda_id"];
            isOneToOne: false;
            referencedRelation: "vendas";
            referencedColumns: ["id"];
          },
        ];
      };
      upsell_config: {
        Row: {
          ativo: boolean | null;
          created_at: string;
          desconto_percentual: number | null;
          id: string;
          prioridade: number | null;
          produto_ancora_id: string;
          produto_sugerido_id: string;
          tenant_id: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          ativo?: boolean | null;
          created_at?: string;
          desconto_percentual?: number | null;
          id?: string;
          prioridade?: number | null;
          produto_ancora_id: string;
          produto_sugerido_id: string;
          tenant_id: string;
          updated_at?: string;
        };
        Update: {
          ativo?: boolean | null;
          created_at?: string;
          desconto_percentual?: number | null;
          id?: string;
          prioridade?: number | null;
          produto_ancora_id?: string;
          produto_sugerido_id?: string;
          tenant_id?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "upsell_config_produto_ancora_id_fkey";
            columns: ["produto_ancora_id"];
            isOneToOne: false;
            referencedRelation: "produtos";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "upsell_config_produto_sugerido_id_fkey";
            columns: ["produto_sugerido_id"];
            isOneToOne: false;
            referencedRelation: "produtos";
            referencedColumns: ["id"];
          },
        ];
      };
      upsell_eventos: {
        Row: {
          aceito: boolean | null;
          created_at: string;
          id: string;
          produto_ancora_id: string | null;
          produto_sugerido_id: string | null;
          tenant_id: string;
          upsell_config_id: string | null;
          valor_ganho: number | null;
          venda_id: string | null;
        };
        ComputedFields: never;
        Insert: {
          aceito?: boolean | null;
          created_at?: string;
          id?: string;
          produto_ancora_id?: string | null;
          produto_sugerido_id?: string | null;
          tenant_id: string;
          upsell_config_id?: string | null;
          valor_ganho?: number | null;
          venda_id?: string | null;
        };
        Update: {
          aceito?: boolean | null;
          created_at?: string;
          id?: string;
          produto_ancora_id?: string | null;
          produto_sugerido_id?: string | null;
          tenant_id?: string;
          upsell_config_id?: string | null;
          valor_ganho?: number | null;
          venda_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "upsell_eventos_upsell_config_id_fkey";
            columns: ["upsell_config_id"];
            isOneToOne: false;
            referencedRelation: "upsell_config";
            referencedColumns: ["id"];
          },
        ];
      };
      user_discount_limits: {
        Row: {
          created_at: string;
          desconto_max_percentual: number;
          exige_aprovacao: boolean | null;
          id: string;
          tenant_id: string;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          desconto_max_percentual?: number;
          exige_aprovacao?: boolean | null;
          id?: string;
          tenant_id: string;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          created_at?: string;
          desconto_max_percentual?: number;
          exige_aprovacao?: boolean | null;
          id?: string;
          tenant_id?: string;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      vendas: {
        Row: {
          cancelada_em: string | null;
          cliente_id: string | null;
          created_at: string;
          cupom_id: string | null;
          desconto: number;
          id: string;
          idempotency_key: string | null;
          loja_id: string;
          observacao: string | null;
          origem: string;
          sessao_id: string | null;
          status: string;
          subtotal: number;
          tenant_id: string;
          total: number;
          vendedor_id: string;
        };
        ComputedFields: never;
        Insert: {
          cancelada_em?: string | null;
          cliente_id?: string | null;
          created_at?: string;
          cupom_id?: string | null;
          desconto?: number;
          id?: string;
          idempotency_key?: string | null;
          loja_id: string;
          observacao?: string | null;
          origem?: string;
          sessao_id?: string | null;
          status?: string;
          subtotal?: number;
          tenant_id: string;
          total?: number;
          vendedor_id: string;
        };
        Update: {
          cancelada_em?: string | null;
          cliente_id?: string | null;
          created_at?: string;
          cupom_id?: string | null;
          desconto?: number;
          id?: string;
          idempotency_key?: string | null;
          loja_id?: string;
          observacao?: string | null;
          origem?: string;
          sessao_id?: string | null;
          status?: string;
          subtotal?: number;
          tenant_id?: string;
          total?: number;
          vendedor_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "vendas_cliente_id_fkey";
            columns: ["cliente_id"];
            isOneToOne: false;
            referencedRelation: "clientes";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "vendas_cupom_id_fkey";
            columns: ["cupom_id"];
            isOneToOne: false;
            referencedRelation: "cupons";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "vendas_loja_id_fkey";
            columns: ["loja_id"];
            isOneToOne: false;
            referencedRelation: "lojas";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "vendas_sessao_id_fkey";
            columns: ["sessao_id"];
            isOneToOne: false;
            referencedRelation: "caixa_sessoes";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "vendas_tenant_id_fkey";
            columns: ["tenant_id"];
            isOneToOne: false;
            referencedRelation: "tenants";
            referencedColumns: ["id"];
          },
        ];
      };
      vendas_cancelamentos: {
        Row: {
          data_cancelamento: string | null;
          id: string;
          motivo: string | null;
          tenant_id: string;
          usuario_id: string | null;
          venda_id: string;
        };
        ComputedFields: never;
        Insert: {
          data_cancelamento?: string | null;
          id?: string;
          motivo?: string | null;
          tenant_id: string;
          usuario_id?: string | null;
          venda_id: string;
        };
        Update: {
          data_cancelamento?: string | null;
          id?: string;
          motivo?: string | null;
          tenant_id?: string;
          usuario_id?: string | null;
          venda_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "vendas_cancelamentos_tenant_id_fkey";
            columns: ["tenant_id"];
            isOneToOne: false;
            referencedRelation: "tenants";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "vendas_cancelamentos_venda_id_fkey";
            columns: ["venda_id"];
            isOneToOne: false;
            referencedRelation: "vendas";
            referencedColumns: ["id"];
          },
        ];
      };
      vendas_crediario: {
        Row: {
          cliente_id: string | null;
          created_at: string | null;
          data_pagamento: string | null;
          data_vencimento: string;
          id: string;
          numero_parcela: number;
          status: string;
          tenant_id: string;
          total_parcelas: number;
          updated_at: string | null;
          valor_pago: number | null;
          valor_parcela: number;
          venda_id: string;
        };
        ComputedFields: never;
        Insert: {
          cliente_id?: string | null;
          created_at?: string | null;
          data_pagamento?: string | null;
          data_vencimento: string;
          id?: string;
          numero_parcela: number;
          status?: string;
          tenant_id: string;
          total_parcelas: number;
          updated_at?: string | null;
          valor_pago?: number | null;
          valor_parcela: number;
          venda_id: string;
        };
        Update: {
          cliente_id?: string | null;
          created_at?: string | null;
          data_pagamento?: string | null;
          data_vencimento?: string;
          id?: string;
          numero_parcela?: number;
          status?: string;
          tenant_id?: string;
          total_parcelas?: number;
          updated_at?: string | null;
          valor_pago?: number | null;
          valor_parcela?: number;
          venda_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "vendas_crediario_cliente_id_fkey";
            columns: ["cliente_id"];
            isOneToOne: false;
            referencedRelation: "clientes";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "vendas_crediario_tenant_id_fkey";
            columns: ["tenant_id"];
            isOneToOne: false;
            referencedRelation: "tenants";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "vendas_crediario_venda_id_fkey";
            columns: ["venda_id"];
            isOneToOne: false;
            referencedRelation: "vendas";
            referencedColumns: ["id"];
          },
        ];
      };
      waitlist: {
        Row: {
          convertido_em: string | null;
          created_at: string;
          email: string;
          id: string;
          nome: string;
          notificado: boolean | null;
          origem: string | null;
          segmento: string | null;
          tenant_id: string | null;
          whatsapp: string | null;
        };
        ComputedFields: never;
        Insert: {
          convertido_em?: string | null;
          created_at?: string;
          email: string;
          id?: string;
          nome: string;
          notificado?: boolean | null;
          origem?: string | null;
          segmento?: string | null;
          tenant_id?: string | null;
          whatsapp?: string | null;
        };
        Update: {
          convertido_em?: string | null;
          created_at?: string;
          email?: string;
          id?: string;
          nome?: string;
          notificado?: boolean | null;
          origem?: string | null;
          segmento?: string | null;
          tenant_id?: string | null;
          whatsapp?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "waitlist_tenant_id_fkey";
            columns: ["tenant_id"];
            isOneToOne: false;
            referencedRelation: "tenants";
            referencedColumns: ["id"];
          },
        ];
      };
      whatsapp_envio_logs: {
        Row: {
          conteudo: string | null;
          contexto: string | null;
          contexto_id: string | null;
          created_at: string;
          custo_centavos: number | null;
          destinatario: string;
          enviado_em: string;
          erro: string | null;
          id: string;
          message_id: string | null;
          metadata: Json | null;
          status: string;
          template: string | null;
          tenant_id: string;
        };
        ComputedFields: never;
        Insert: {
          conteudo?: string | null;
          contexto?: string | null;
          contexto_id?: string | null;
          created_at?: string;
          custo_centavos?: number | null;
          destinatario: string;
          enviado_em?: string;
          erro?: string | null;
          id?: string;
          message_id?: string | null;
          metadata?: Json | null;
          status?: string;
          template?: string | null;
          tenant_id: string;
        };
        Update: {
          conteudo?: string | null;
          contexto?: string | null;
          contexto_id?: string | null;
          created_at?: string;
          custo_centavos?: number | null;
          destinatario?: string;
          enviado_em?: string;
          erro?: string | null;
          id?: string;
          message_id?: string | null;
          metadata?: Json | null;
          status?: string;
          template?: string | null;
          tenant_id?: string;
        };
        Relationships: [];
      };
      zapi_logs: {
        Row: {
          created_at: string;
          erro_msg: string | null;
          external_id: string | null;
          id: string;
          mensagem: string | null;
          status: string | null;
          telefone: string;
          tenant_id: string;
          tipo: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          erro_msg?: string | null;
          external_id?: string | null;
          id?: string;
          mensagem?: string | null;
          status?: string | null;
          telefone: string;
          tenant_id: string;
          tipo: string;
        };
        Update: {
          created_at?: string;
          erro_msg?: string | null;
          external_id?: string | null;
          id?: string;
          mensagem?: string | null;
          status?: string | null;
          telefone?: string;
          tenant_id?: string;
          tipo?: string;
        };
        Relationships: [
          {
            foreignKeyName: "zapi_logs_tenant_id_fkey";
            columns: ["tenant_id"];
            isOneToOne: false;
            referencedRelation: "tenants";
            referencedColumns: ["id"];
          },
        ];
      };
    };
    Views: {
      variantes_disponiveis: {
        Row: {
          ativo: boolean | null;
          cor: string | null;
          created_at: string | null;
          disponivel: number | null;
          estoque: number | null;
          estoque_minimo: number | null;
          id: string | null;
          nome: string | null;
          produto_id: string | null;
          reservado: number | null;
          tamanho: string | null;
          tenant_id: string | null;
        };
        ComputedFields: never;
        Relationships: [
          {
            foreignKeyName: "produto_variantes_produto_id_fkey";
            columns: ["produto_id"];
            isOneToOne: false;
            referencedRelation: "produtos";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "produto_variantes_tenant_id_fkey";
            columns: ["tenant_id"];
            isOneToOne: false;
            referencedRelation: "tenants";
            referencedColumns: ["id"];
          },
        ];
      };
    };
    Functions: {
      _get_encryption_key: { Args: Record<PropertyKey, never>; Returns: string };
      active_impersonation_tenant: {
        Args: Record<PropertyKey, never>;
        Returns: string;
      };
      admin_get_tenant_owners: {
        Args: { p_tenant_ids: string[] };
        Returns: {
          email: string;
          last_sign_in_at: string;
          tenant_id: string;
        }[];
      };
      ajustar_estoque_conferencia: {
        Args: { _conferido: number; _motivo?: string; _variante_id: string };
        Returns: Json;
      };
      assert_tenant_member: { Args: { _tenant_id: string }; Returns: undefined };
      atualizar_segmento_cliente: {
        Args: { p_cliente_id: string };
        Returns: undefined;
      };
      auto_cancel_tenants: {
        Args: Record<PropertyKey, never>;
        Returns: undefined;
      };
      baixar_parcela_crediario: {
        Args: { _forma: string; _parcela_id: string; _sessao_id?: string };
        Returns: Json;
      };
      bater_ponto: {
        Args: { _funcionario_id: string; _loja_id?: string; _tenant_id: string };
        Returns: Json;
      };
      bater_ponto_terminal: {
        Args: {
          _cpf: string;
          _loja_id?: string;
          _senha: string;
          _tenant_id: string;
        };
        Returns: Json;
      };
      bi_clientes: { Args: { _tenant: string }; Returns: Json };
      bi_estoque: { Args: { _tenant: string }; Returns: Json };
      bi_fluxo_caixa: { Args: { _tenant: string }; Returns: Json };
      bi_indicadores: {
        Args: { _ate: string; _de: string; _tenant: string };
        Returns: Json;
      };
      calcular_acrescimo_parcela: {
        Args: { _parcela_id: string };
        Returns: Json;
      };
      calcular_rfv_cliente: {
        Args: { p_cliente_id: string };
        Returns: undefined;
      };
      cancelar_assinatura: {
        Args: {
          _detalhes: string;
          _motivo: string;
          _tenant_id: string;
          _user_id: string;
        };
        Returns: Json;
      };
      cancelar_reserva: { Args: { _id: string }; Returns: boolean };
      cancelar_venda_completo:
        | { Args: { p_venda_id: string }; Returns: undefined }
        | { Args: { p_motivo?: string; p_tenant_id: string; p_venda_id: string }; Returns: Json };
      check_feature: {
        Args: { _feature: string; _tenant_id: string };
        Returns: boolean;
      };
      check_payment_due: {
        Args: Record<PropertyKey, never>;
        Returns: undefined;
      };
      check_rate_limit: {
        Args: {
          p_action: string;
          p_max_attempts: number;
          p_window_minutes: number;
        };
        Returns: boolean;
      };
      check_trial_expiry: {
        Args: Record<PropertyKey, never>;
        Returns: undefined;
      };
      converter_malinha_em_venda: {
        Args: {
          p_forma_pagamento: string;
          p_malinha_id: string;
          p_parcelas?: number;
        };
        Returns: Json;
      };
      create_tenant_for_signup: {
        Args: {
          _address: Json;
          _document: string;
          _email: string;
          _plan: string;
          _segments: string[];
          _store_name: string;
        };
        Returns: string;
      };
      criar_malinha: { Args: { _payload: Json }; Returns: Json };
      decrypt_sensitive_data: {
        Args: { encrypted_text: string };
        Returns: string;
      };
      delete_email: {
        Args: { message_id: number; queue_name: string };
        Returns: boolean;
      };
      disparar_campanha: {
        Args: { _mensagem: string; _segmento: string; _tenant_id: string };
        Returns: Json;
      };
      email_queue_dispatch: {
        Args: Record<PropertyKey, never>;
        Returns: undefined;
      };
      email_queue_wake: { Args: Record<PropertyKey, never>; Returns: undefined };
      encrypt_sensitive_data: { Args: { plain_text: string }; Returns: string };
      end_impersonation: { Args: { _reason?: string }; Returns: number };
      enqueue_email: {
        Args: { payload: Json; queue_name: string };
        Returns: number;
      };
      expire_overdue_trials: {
        Args: Record<PropertyKey, never>;
        Returns: number;
      };
      fechar_caixa: {
        Args: { _sessao_id: string; _valor_declarado: number };
        Returns: Json;
      };
      finalizar_inventario: { Args: { _contagem_id: string }; Returns: Json };
      finalizar_venda: { Args: { _payload: Json }; Returns: Json };
      flip_parcelas_vencidas: {
        Args: Record<PropertyKey, never>;
        Returns: number;
      };
      fn_apurar_bonus: {
        Args: { _ate: string; _de: string; _periodo: string; _tenant: string };
        Returns: number;
      };
      fn_apurar_bonus_diario: {
        Args: Record<PropertyKey, never>;
        Returns: Json;
      };
      fn_atribuir_folgas_5x2: { Args: { _tenant: string }; Returns: number };
      fn_auditar_tenant: { Args: { _tenant_id: string }; Returns: Json };
      fn_auditar_todos_tenants: {
        Args: Record<PropertyKey, never>;
        Returns: {
          faltando: string[];
          plan: string;
          relatorio: Json;
          status: string;
          store_name: string;
          tenant_id: string;
        }[];
      };
      fn_bootstrap_tenant_defaults: {
        Args: { _loja_id?: string; _store_name?: string; _tenant_id: string };
        Returns: Json;
      };
      fn_brl: { Args: { _c: number }; Returns: string };
      fn_calcular_excedente_fiscal: {
        Args: Record<PropertyKey, never>;
        Returns: Json;
      };
      fn_criar_cupom_pessoal: {
        Args: {
          _cliente: string;
          _dias?: number;
          _pct?: number;
          _tenant: string;
        };
        Returns: string;
      };
      fn_enfileirar_auto: {
        Args: {
          _auto: string;
          _chave: string;
          _cliente: string;
          _extra?: Json;
          _gatilho: string;
          _tenant: string;
          _tpl: string;
        };
        Returns: boolean;
      };
      fn_enfileirar_relatorios: { Args: { _tipo: string }; Returns: number };
      fn_enfileirar_simples: {
        Args: {
          _cliente: string;
          _msg: string;
          _prio?: number;
          _quando?: string;
          _tel: string;
          _tenant: string;
        };
        Returns: boolean;
      };
      fn_escala_5x2_automatica: {
        Args: Record<PropertyKey, never>;
        Returns: Json;
      };
      fn_executar_automacoes: {
        Args: Record<PropertyKey, never>;
        Returns: Json;
      };
      fn_expirar_reservas: { Args: Record<PropertyKey, never>; Returns: Json };
      fn_fmt_telefone: { Args: { _t: string }; Returns: string };
      fn_gerar_escala_5x2: {
        Args: { _ate: string; _de: string; _refazer?: boolean; _tenant: string };
        Returns: number;
      };
      fn_lembretes_crediario: {
        Args: Record<PropertyKey, never>;
        Returns: Json;
      };
      fn_only_digits: { Args: { _t: string }; Returns: string };
      fn_painel_hoje_core: { Args: { _tenant: string }; Returns: Json };
      fn_processar_aniversariantes_dia: {
        Args: Record<PropertyKey, never>;
        Returns: undefined;
      };
      fn_proximo_horario_envio: { Args: { _ts?: string }; Returns: string };
      fn_registrar_entrada_compra: {
        Args: { p_compra_id: string };
        Returns: Json;
      };
      fn_render_msg: {
        Args: { _extra?: Json; _loja: string; _nome: string; _tpl: string };
        Returns: string;
      };
      fn_require_feature: {
        Args: { _feature: string; _tenant_id: string };
        Returns: undefined;
      };
      fn_reservar_peca_core: {
        Args: {
          _cliente: string;
          _horas: number;
          _loja: string;
          _nome: string;
          _obs: string;
          _origem: string;
          _qtd: number;
          _sinal: number;
          _tel: string;
          _tenant: string;
          _user: string;
          _variante: string;
        };
        Returns: Json;
      };
      fn_reset_contador_notas: {
        Args: Record<PropertyKey, never>;
        Returns: undefined;
      };
      fn_sugerir_look_core: {
        Args: { _limite?: number; _produto: string; _tenant: string };
        Returns: {
          categoria: string;
          disponivel: number;
          foto: string;
          motivo: string;
          nome: string;
          preco_venda: number;
          produto_id: string;
        }[];
      };
      fn_sync_tenant_plan: {
        Args: { _plan: string; _tenant_id: string };
        Returns: undefined;
      };
      fn_tenant_tem_whatsapp: { Args: { _tenant: string }; Returns: boolean };
      generate_internal_ean13: {
        Args: Record<PropertyKey, never>;
        Returns: string;
      };
      gerar_escala_5x2: {
        Args: { _ate: string; _de: string; _refazer?: boolean; _tenant: string };
        Returns: number;
      };
      gerar_folha_pagamento:
        | {
            Args: { _ano: number; _funcionario_id: string; _mes: number };
            Returns: Json;
          }
        | {
            Args: {
              _ano: number;
              _bonus?: number;
              _funcionario_id: string;
              _mes: number;
              _outros_descontos?: number;
            };
            Returns: Json;
          };
      get_active_tenant_count: {
        Args: Record<PropertyKey, never>;
        Returns: number;
      };
      get_admin_dashboard_metrics: {
        Args: Record<PropertyKey, never>;
        Returns: Json;
      };
      get_app_context: { Args: Record<PropertyKey, never>; Returns: Json };
      get_backup_tables_ordered: {
        Args: Record<PropertyKey, never>;
        Returns: string[];
      };
      get_csat_by_token: {
        Args: { p_token: string };
        Returns: {
          atendente_id: string;
          cliente_id: string;
          contexto: string;
          expira_em: string;
          id: string;
          loja_id: string;
          respondido: boolean;
          tenant_id: string;
        }[];
      };
      get_dre_consolidado: {
        Args: { _fim: string; _inicio: string; _tenant_id: string };
        Returns: Json;
      };
      get_feature_limit: {
        Args: { _feature: string; _tenant_id: string };
        Returns: number;
      };
      get_nps_by_token: {
        Args: { p_token: string };
        Returns: {
          cliente_id: string;
          id: string;
          respondido_em: string;
          tenant_id: string;
          venda_id: string;
        }[];
      };
      get_or_create_cota_ia: {
        Args: { _loja_id: string };
        Returns: {
          alerta_80_enviado: boolean;
          alerta_95_enviado: boolean;
          bloqueada_em: string | null;
          consumido_custo_brl: number;
          consumido_mensagens: number;
          consumido_tokens_in: number;
          consumido_tokens_out: number;
          cota_custo_brl: number;
          cota_mensagens: number;
          created_at: string;
          id: string;
          loja_id: string;
          mes_ref: string;
          motivo_bloqueio: string | null;
          status: string;
          tenant_id: string;
          updated_at: string;
        };
        SetofOptions: {
          from: "*";
          to: "loja_cotas_ia";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      get_vendas_consolidadas: {
        Args: { _fim: string; _inicio: string; _tenant_id: string };
        Returns: {
          faturamento_total: number;
          loja_nome: string;
          total_vendas: number;
        }[];
      };
      is_impersonating: { Args: Record<PropertyKey, never>; Returns: boolean };
      is_platform_admin: { Args: Record<PropertyKey, never>; Returns: boolean };
      is_superadmin: { Args: Record<PropertyKey, never>; Returns: boolean };
      job_limpeza_lgpd: { Args: Record<PropertyKey, never>; Returns: undefined };
      job_limpeza_sistema: {
        Args: Record<PropertyKey, never>;
        Returns: undefined;
      };
      listar_clientes_segmento: {
        Args: { _segmento_id: string; _tenant_id: string };
        Returns: {
          id: string;
          nome: string;
          segmento: string;
          total_compras: number;
          ultima_compra: string;
          whatsapp: string;
        }[];
      };
      log_audit_action: {
        Args: {
          p_action: string;
          p_details?: Json;
          p_resource: string;
          p_resource_id: string;
          p_tenant_id: string;
        };
        Returns: undefined;
      };
      lu_is_tenant_admin: { Args: { _tenant: string }; Returns: boolean };
      lu_is_tenant_member: { Args: { _tenant: string }; Returns: boolean };
      move_to_dlq: {
        Args: {
          dlq_name: string;
          message_id: number;
          payload: Json;
          source_queue: string;
        };
        Returns: number;
      };
      my_role: { Args: Record<PropertyKey, never>; Returns: string };
      my_tenant_id: { Args: Record<PropertyKey, never>; Returns: string };
      pagar_bonus: { Args: { _id: string }; Returns: boolean };
      painel_hoje: { Args: { _tenant: string }; Returns: Json };
      preview_segmento: {
        Args: { _regras: Json; _tenant_id: string };
        Returns: Json;
      };
      process_estoque_inteligente: {
        Args: Record<PropertyKey, never>;
        Returns: undefined;
      };
      process_tenant_lifecycle: {
        Args: Record<PropertyKey, never>;
        Returns: undefined;
      };
      processar_devolucao: {
        Args: { _itens: Json; _troca_id: string };
        Returns: Json;
      };
      purge_canceled_data: {
        Args: Record<PropertyKey, never>;
        Returns: undefined;
      };
      ranking_vendedoras: {
        Args: { _ate: string; _de: string; _tenant: string };
        Returns: {
          faturamento: number;
          itens: number;
          itens_por_venda: number;
          meta_centavos: number;
          nome: string;
          pct_meta: number;
          ticket_medio: number;
          vendas: number;
          vendedor_id: string;
        }[];
      };
      ranking_vendedoras_core: {
        Args: { _ate: string; _de: string; _tenant: string };
        Returns: {
          faturamento: number;
          itens: number;
          itens_por_venda: number;
          meta_centavos: number;
          nome: string;
          pct_meta: number;
          ticket_medio: number;
          vendas: number;
          vendedor_id: string;
        }[];
      };
      reabrir_caixa: {
        Args: { p_sessao_id: string };
        Returns: {
          aberto_em: string;
          audit_log: Json | null;
          created_at: string;
          diferenca: number | null;
          fechado_em: string | null;
          id: string;
          loja_id: string;
          reaberto_em: string | null;
          reaberto_por: string | null;
          saldo_declarado: number | null;
          saldo_final: number | null;
          saldo_inicial: number;
          status: string;
          tenant_id: string;
          usuario_id: string;
        };
        SetofOptions: {
          from: "*";
          to: "caixa_sessoes";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      read_email_batch: {
        Args: { batch_size: number; queue_name: string; vt: number };
        Returns: {
          message: Json;
          msg_id: number;
          read_ct: number;
        }[];
      };
      recalc_estoque_classificacao: {
        Args: Record<PropertyKey, never>;
        Returns: number;
      };
      recalc_metas_tenant: { Args: { _tenant_id: string }; Returns: undefined };
      recalc_rfv_tenant: { Args: { _tenant_id: string }; Returns: number };
      recalculate_crm_rfv: {
        Args: Record<PropertyKey, never>;
        Returns: undefined;
      };
      registrar_consumo_ia: {
        Args: {
          _custo_brl: number;
          _loja_id: string;
          _tokens_in: number;
          _tokens_out: number;
        };
        Returns: {
          alerta_80_enviado: boolean;
          alerta_95_enviado: boolean;
          bloqueada_em: string | null;
          consumido_custo_brl: number;
          consumido_mensagens: number;
          consumido_tokens_in: number;
          consumido_tokens_out: number;
          cota_custo_brl: number;
          cota_mensagens: number;
          created_at: string;
          id: string;
          loja_id: string;
          mes_ref: string;
          motivo_bloqueio: string | null;
          status: string;
          tenant_id: string;
          updated_at: string;
        };
        SetofOptions: {
          from: "*";
          to: "loja_cotas_ia";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      require_plan_feature: {
        Args: { _feature: string; _tenant_id: string };
        Returns: undefined;
      };
      reservar_peca: {
        Args: {
          _cliente: string;
          _horas?: number;
          _loja: string;
          _nome: string;
          _obs?: string;
          _qtd?: number;
          _sinal?: number;
          _tel: string;
          _tenant: string;
          _variante: string;
        };
        Returns: Json;
      };
      resgatar_beneficio: {
        Args: {
          _cliente_id: string;
          _tenant_id: string;
          _tipo: string;
          _valor: number;
        };
        Returns: Json;
      };
      resolve_tenant_plan: { Args: { _tenant_id: string }; Returns: string };
      responder_csat: {
        Args: { p_comentario: string; p_nota: number; p_token: string };
        Returns: boolean;
      };
      responder_nps: {
        Args: { p_comentario: string; p_nota: number; p_token: string };
        Returns: boolean;
      };
      reverter_cupom_venda: {
        Args: { p_tenant_id: string; p_venda_id: string };
        Returns: undefined;
      };
      safe_unschedule: { Args: { job_name: string }; Returns: undefined };
      baixar_variantes_contagem: {
        Args: { _variante_ids: string[]; _motivo?: string };
        Returns: Json;
      };
      importar_produtos_planilha: {
        Args: { _produtos: Json; _etiquetar?: boolean };
        Returns: Json;
      };
      salvar_produto: { Args: { _payload: Json }; Returns: string };
      seed_default_impostos: {
        Args: { new_tenant_id: string };
        Returns: undefined;
      };
      set_escala_funcionario: {
        Args: {
          _folgas?: number[];
          _func: string;
          _tenant: string;
          _tipo: string;
        };
        Returns: boolean;
      };
      set_pix_config: {
        Args: {
          _chave: string;
          _cidade: string;
          _nome: string;
          _tenant: string;
        };
        Returns: boolean;
      };
      set_relatorio_whatsapp: {
        Args: { _diario: boolean; _semanal: boolean; _tenant: string };
        Returns: boolean;
      };
      start_impersonation: {
        Args: { _duration_minutes?: number; _target_tenant: string };
        Returns: string;
      };
      sugerir_look: {
        Args: { _limite?: number; _produto: string; _tenant: string };
        Returns: {
          categoria: string;
          disponivel: number;
          foto: string;
          motivo: string;
          nome: string;
          preco_venda: number;
          produto_id: string;
        }[];
      };
      transferir_estoque: {
        Args: {
          _destino_loja_id: string;
          _origem_loja_id: string;
          _quantidade: number;
          _tenant_id: string;
          _usuario_id: string;
          _variante_id: string;
        };
        Returns: Json;
      };
      trocar_dia_escala: {
        Args: { _data: string; _func: string; _tenant: string; _tipo: string };
        Returns: boolean;
      };
      trocar_senha_ponto: {
        Args: {
          _cpf: string;
          _nova_senha: string;
          _senha_atual: string;
          _tenant_id: string;
        };
        Returns: Json;
      };
    };
    Enums: {
      imposto_frequencia: "mensal" | "trimestral" | "anual";
      malinha_status:
        "Preparando" | "Enviada" | "Com Cliente" | "Aprovada" | "Venda Gerada" | "Devolvida";
      status_parcela: "pendente" | "enviado" | "pago" | "vencido" | "cancelado";
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">;

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">];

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
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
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
    keyof DefaultSchema["CompositeTypes"] | { schema: keyof DatabaseWithoutInternals },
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
      imposto_frequencia: ["mensal", "trimestral", "anual"],
      malinha_status: [
        "Preparando",
        "Enviada",
        "Com Cliente",
        "Aprovada",
        "Venda Gerada",
        "Devolvida",
      ],
      status_parcela: ["pendente", "enviado", "pago", "vencido", "cancelado"],
    },
  },
} as const;
