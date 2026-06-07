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
      alertas_cliente: {
        Row: {
          cliente_id: string
          created_at: string
          id: string
          mensagem: string | null
          resolvido: boolean | null
          resolvido_em: string | null
          tenant_id: string
          titulo: string
        }
        Insert: {
          cliente_id: string
          created_at?: string
          id?: string
          mensagem?: string | null
          resolvido?: boolean | null
          resolvido_em?: string | null
          tenant_id: string
          titulo: string
        }
        Update: {
          cliente_id?: string
          created_at?: string
          id?: string
          mensagem?: string | null
          resolvido?: boolean | null
          resolvido_em?: string | null
          tenant_id?: string
          titulo?: string
        }
        Relationships: [
          {
            foreignKeyName: "alertas_cliente_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "alertas_cliente_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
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
      automacoes: {
        Row: {
          ativa: boolean | null
          created_at: string
          delay_dias: number | null
          gatilho: string
          id: string
          mensagem: string
          nome: string
          tenant_id: string
        }
        Insert: {
          ativa?: boolean | null
          created_at?: string
          delay_dias?: number | null
          gatilho: string
          id?: string
          mensagem: string
          nome: string
          tenant_id: string
        }
        Update: {
          ativa?: boolean | null
          created_at?: string
          delay_dias?: number | null
          gatilho?: string
          id?: string
          mensagem?: string
          nome?: string
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "automacoes_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      backup_logs: {
        Row: {
          arquivo_url: string | null
          created_at: string
          id: string
          status: string
          tamanho_bytes: number | null
          tenant_id: string
          tipo: string
        }
        Insert: {
          arquivo_url?: string | null
          created_at?: string
          id?: string
          status?: string
          tamanho_bytes?: number | null
          tenant_id: string
          tipo: string
        }
        Update: {
          arquivo_url?: string | null
          created_at?: string
          id?: string
          status?: string
          tamanho_bytes?: number | null
          tenant_id?: string
          tipo?: string
        }
        Relationships: [
          {
            foreignKeyName: "backup_logs_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      caixa_movimentacoes: {
        Row: {
          created_at: string
          descricao: string | null
          id: string
          loja_id: string
          sessao_id: string
          tenant_id: string
          tipo: string
          valor: number
        }
        Insert: {
          created_at?: string
          descricao?: string | null
          id?: string
          loja_id: string
          sessao_id: string
          tenant_id: string
          tipo: string
          valor: number
        }
        Update: {
          created_at?: string
          descricao?: string | null
          id?: string
          loja_id?: string
          sessao_id?: string
          tenant_id?: string
          tipo?: string
          valor?: number
        }
        Relationships: [
          {
            foreignKeyName: "caixa_movimentacoes_loja_id_fkey"
            columns: ["loja_id"]
            isOneToOne: false
            referencedRelation: "lojas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "caixa_movimentacoes_sessao_id_fkey"
            columns: ["sessao_id"]
            isOneToOne: false
            referencedRelation: "caixa_sessoes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "caixa_movimentacoes_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      caixa_sessoes: {
        Row: {
          aberto_em: string
          created_at: string
          fechado_em: string | null
          id: string
          loja_id: string
          saldo_final: number | null
          saldo_inicial: number
          status: string
          tenant_id: string
          usuario_id: string
        }
        Insert: {
          aberto_em?: string
          created_at?: string
          fechado_em?: string | null
          id?: string
          loja_id: string
          saldo_final?: number | null
          saldo_inicial?: number
          status?: string
          tenant_id: string
          usuario_id: string
        }
        Update: {
          aberto_em?: string
          created_at?: string
          fechado_em?: string | null
          id?: string
          loja_id?: string
          saldo_final?: number | null
          saldo_inicial?: number
          status?: string
          tenant_id?: string
          usuario_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "caixa_sessoes_loja_id_fkey"
            columns: ["loja_id"]
            isOneToOne: false
            referencedRelation: "lojas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "caixa_sessoes_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      categorias: {
        Row: {
          ativa: boolean | null
          created_at: string
          id: string
          nome: string
          tenant_id: string
        }
        Insert: {
          ativa?: boolean | null
          created_at?: string
          id?: string
          nome: string
          tenant_id: string
        }
        Update: {
          ativa?: boolean | null
          created_at?: string
          id?: string
          nome?: string
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "categorias_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      clientes: {
        Row: {
          created_at: string
          data_nascimento: string | null
          documento: string | null
          email: string | null
          endereco: Json | null
          id: string
          nome: string
          tenant_id: string
          ticket_medio: number | null
          total_compras: number | null
          ultima_compra: string | null
          updated_at: string
          whatsapp: string | null
        }
        Insert: {
          created_at?: string
          data_nascimento?: string | null
          documento?: string | null
          email?: string | null
          endereco?: Json | null
          id?: string
          nome: string
          tenant_id: string
          ticket_medio?: number | null
          total_compras?: number | null
          ultima_compra?: string | null
          updated_at?: string
          whatsapp?: string | null
        }
        Update: {
          created_at?: string
          data_nascimento?: string | null
          documento?: string | null
          email?: string | null
          endereco?: Json | null
          id?: string
          nome?: string
          tenant_id?: string
          ticket_medio?: number | null
          total_compras?: number | null
          ultima_compra?: string | null
          updated_at?: string
          whatsapp?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "clientes_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      comissoes: {
        Row: {
          created_at: string
          id: string
          status: string | null
          tenant_id: string
          valor: number
          venda_id: string
          vendedor_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          status?: string | null
          tenant_id: string
          valor: number
          venda_id: string
          vendedor_id: string
        }
        Update: {
          created_at?: string
          id?: string
          status?: string | null
          tenant_id?: string
          valor?: number
          venda_id?: string
          vendedor_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "comissoes_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "comissoes_venda_id_fkey"
            columns: ["venda_id"]
            isOneToOne: false
            referencedRelation: "vendas"
            referencedColumns: ["id"]
          },
        ]
      }
      contador_access_logs: {
        Row: {
          action: string
          contador_email: string
          created_at: string
          id: string
          ip: unknown
          tenant_id: string
        }
        Insert: {
          action: string
          contador_email: string
          created_at?: string
          id?: string
          ip?: unknown
          tenant_id: string
        }
        Update: {
          action?: string
          contador_email?: string
          created_at?: string
          id?: string
          ip?: unknown
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "contador_access_logs_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      credito_cliente: {
        Row: {
          cliente_id: string
          id: string
          saldo: number | null
          tenant_id: string
          updated_at: string
        }
        Insert: {
          cliente_id: string
          id?: string
          saldo?: number | null
          tenant_id: string
          updated_at?: string
        }
        Update: {
          cliente_id?: string
          id?: string
          saldo?: number | null
          tenant_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "credito_cliente_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "credito_cliente_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      credito_movimentos: {
        Row: {
          cliente_id: string
          created_at: string
          id: string
          motivo: string | null
          tenant_id: string
          tipo: string
          valor: number
          venda_id: string | null
        }
        Insert: {
          cliente_id: string
          created_at?: string
          id?: string
          motivo?: string | null
          tenant_id: string
          tipo: string
          valor: number
          venda_id?: string | null
        }
        Update: {
          cliente_id?: string
          created_at?: string
          id?: string
          motivo?: string | null
          tenant_id?: string
          tipo?: string
          valor?: number
          venda_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "credito_movimentos_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "credito_movimentos_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "credito_movimentos_venda_id_fkey"
            columns: ["venda_id"]
            isOneToOne: false
            referencedRelation: "vendas"
            referencedColumns: ["id"]
          },
        ]
      }
      encomendas: {
        Row: {
          cliente_id: string
          created_at: string
          detalhes: Json | null
          id: string
          prazo_entrega: string | null
          status: string | null
          tenant_id: string
          total_estimado: number | null
        }
        Insert: {
          cliente_id: string
          created_at?: string
          detalhes?: Json | null
          id?: string
          prazo_entrega?: string | null
          status?: string | null
          tenant_id: string
          total_estimado?: number | null
        }
        Update: {
          cliente_id?: string
          created_at?: string
          detalhes?: Json | null
          id?: string
          prazo_entrega?: string | null
          status?: string | null
          tenant_id?: string
          total_estimado?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "encomendas_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "encomendas_tenant_id_fkey"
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
      fidelidade_config: {
        Row: {
          ativa: boolean | null
          created_at: string
          id: string
          tenant_id: string
          tipo: string
          validade_dias: number | null
          valor_por_real: number | null
        }
        Insert: {
          ativa?: boolean | null
          created_at?: string
          id?: string
          tenant_id: string
          tipo: string
          validade_dias?: number | null
          valor_por_real?: number | null
        }
        Update: {
          ativa?: boolean | null
          created_at?: string
          id?: string
          tenant_id?: string
          tipo?: string
          validade_dias?: number | null
          valor_por_real?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "fidelidade_config_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      fidelidade_movimentos: {
        Row: {
          cliente_id: string
          created_at: string
          descricao: string | null
          id: string
          pontos: number
          tenant_id: string
          venda_id: string | null
        }
        Insert: {
          cliente_id: string
          created_at?: string
          descricao?: string | null
          id?: string
          pontos: number
          tenant_id: string
          venda_id?: string | null
        }
        Update: {
          cliente_id?: string
          created_at?: string
          descricao?: string | null
          id?: string
          pontos?: number
          tenant_id?: string
          venda_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "fidelidade_movimentos_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fidelidade_movimentos_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fidelidade_movimentos_venda_id_fkey"
            columns: ["venda_id"]
            isOneToOne: false
            referencedRelation: "vendas"
            referencedColumns: ["id"]
          },
        ]
      }
      fila_mensagens: {
        Row: {
          agendado_para: string
          cliente_id: string | null
          created_at: string
          enviado_em: string | null
          id: string
          mensagem: string
          prioridade: number | null
          status: string
          telefone: string
          tenant_id: string
          tentativas: number | null
        }
        Insert: {
          agendado_para?: string
          cliente_id?: string | null
          created_at?: string
          enviado_em?: string | null
          id?: string
          mensagem: string
          prioridade?: number | null
          status?: string
          telefone: string
          tenant_id: string
          tentativas?: number | null
        }
        Update: {
          agendado_para?: string
          cliente_id?: string | null
          created_at?: string
          enviado_em?: string | null
          id?: string
          mensagem?: string
          prioridade?: number | null
          status?: string
          telefone?: string
          tenant_id?: string
          tentativas?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "fila_mensagens_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fila_mensagens_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      funil_etapas: {
        Row: {
          created_at: string
          id: string
          nome: string
          ordem: number
          tenant_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          nome: string
          ordem: number
          tenant_id: string
        }
        Update: {
          created_at?: string
          id?: string
          nome?: string
          ordem?: number
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "funil_etapas_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      funil_leads: {
        Row: {
          cliente_id: string
          created_at: string
          etapa_id: string | null
          id: string
          origem: string | null
          produto_interesse_id: string | null
          tenant_id: string
          updated_at: string
          valor_estimado: number | null
        }
        Insert: {
          cliente_id: string
          created_at?: string
          etapa_id?: string | null
          id?: string
          origem?: string | null
          produto_interesse_id?: string | null
          tenant_id: string
          updated_at?: string
          valor_estimado?: number | null
        }
        Update: {
          cliente_id?: string
          created_at?: string
          etapa_id?: string | null
          id?: string
          origem?: string | null
          produto_interesse_id?: string | null
          tenant_id?: string
          updated_at?: string
          valor_estimado?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "funil_leads_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "funil_leads_etapa_id_fkey"
            columns: ["etapa_id"]
            isOneToOne: false
            referencedRelation: "funil_etapas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "funil_leads_produto_interesse_id_fkey"
            columns: ["produto_interesse_id"]
            isOneToOne: false
            referencedRelation: "produtos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "funil_leads_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      interacoes_cliente: {
        Row: {
          cliente_id: string
          created_at: string
          detalhes: string | null
          id: string
          tenant_id: string
          tipo: string
          vendedor_id: string
        }
        Insert: {
          cliente_id: string
          created_at?: string
          detalhes?: string | null
          id?: string
          tenant_id: string
          tipo: string
          vendedor_id: string
        }
        Update: {
          cliente_id?: string
          created_at?: string
          detalhes?: string | null
          id?: string
          tenant_id?: string
          tipo?: string
          vendedor_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "interacoes_cliente_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "interacoes_cliente_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      itens_venda: {
        Row: {
          created_at: string
          desconto: number | null
          id: string
          preco_unitario: number
          produto_id: string
          quantidade: number
          subtotal: number
          tenant_id: string
          total: number
          variante_id: string
          venda_id: string
        }
        Insert: {
          created_at?: string
          desconto?: number | null
          id?: string
          preco_unitario: number
          produto_id: string
          quantidade?: number
          subtotal: number
          tenant_id: string
          total: number
          variante_id: string
          venda_id: string
        }
        Update: {
          created_at?: string
          desconto?: number | null
          id?: string
          preco_unitario?: number
          produto_id?: string
          quantidade?: number
          subtotal?: number
          tenant_id?: string
          total?: number
          variante_id?: string
          venda_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "itens_venda_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "itens_venda_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "itens_venda_variante_id_fkey"
            columns: ["variante_id"]
            isOneToOne: false
            referencedRelation: "produto_variantes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "itens_venda_venda_id_fkey"
            columns: ["venda_id"]
            isOneToOne: false
            referencedRelation: "vendas"
            referencedColumns: ["id"]
          },
        ]
      }
      lancamentos_financeiros: {
        Row: {
          categoria: string | null
          created_at: string
          data_pagamento: string | null
          data_vencimento: string | null
          descricao: string | null
          id: string
          tenant_id: string
          tipo: string
          valor: number
        }
        Insert: {
          categoria?: string | null
          created_at?: string
          data_pagamento?: string | null
          data_vencimento?: string | null
          descricao?: string | null
          id?: string
          tenant_id: string
          tipo: string
          valor: number
        }
        Update: {
          categoria?: string | null
          created_at?: string
          data_pagamento?: string | null
          data_vencimento?: string | null
          descricao?: string | null
          id?: string
          tenant_id?: string
          tipo?: string
          valor?: number
        }
        Relationships: [
          {
            foreignKeyName: "lancamentos_financeiros_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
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
          cnpj_especifico: string | null
          created_at: string
          endereco: Json | null
          id: string
          is_principal: boolean
          nome: string
          responsavel_id: string | null
          slug: string
          telefone_contato: string | null
          tenant_id: string
        }
        Insert: {
          ativa?: boolean
          cnpj_especifico?: string | null
          created_at?: string
          endereco?: Json | null
          id?: string
          is_principal?: boolean
          nome: string
          responsavel_id?: string | null
          slug: string
          telefone_contato?: string | null
          tenant_id: string
        }
        Update: {
          ativa?: boolean
          cnpj_especifico?: string | null
          created_at?: string
          endereco?: Json | null
          id?: string
          is_principal?: boolean
          nome?: string
          responsavel_id?: string | null
          slug?: string
          telefone_contato?: string | null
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
      lubot_config: {
        Row: {
          ativo: boolean | null
          created_at: string
          horario_fim: string | null
          horario_inicio: string | null
          id: string
          instrucoes_extras: string | null
          mensagem_ausencia: string | null
          nome_bot: string | null
          produtos_destaque: string[] | null
          tenant_id: string
          tom: string | null
          updated_at: string
        }
        Insert: {
          ativo?: boolean | null
          created_at?: string
          horario_fim?: string | null
          horario_inicio?: string | null
          id?: string
          instrucoes_extras?: string | null
          mensagem_ausencia?: string | null
          nome_bot?: string | null
          produtos_destaque?: string[] | null
          tenant_id: string
          tom?: string | null
          updated_at?: string
        }
        Update: {
          ativo?: boolean | null
          created_at?: string
          horario_fim?: string | null
          horario_inicio?: string | null
          id?: string
          instrucoes_extras?: string | null
          mensagem_ausencia?: string | null
          nome_bot?: string | null
          produtos_destaque?: string[] | null
          tenant_id?: string
          tom?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "lubot_config_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: true
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      lubot_conversas: {
        Row: {
          cliente_id: string | null
          created_at: string
          id: string
          nome_contato: string | null
          status: string | null
          telefone: string
          tenant_id: string
          ultima_mensagem_em: string | null
        }
        Insert: {
          cliente_id?: string | null
          created_at?: string
          id?: string
          nome_contato?: string | null
          status?: string | null
          telefone: string
          tenant_id: string
          ultima_mensagem_em?: string | null
        }
        Update: {
          cliente_id?: string | null
          created_at?: string
          id?: string
          nome_contato?: string | null
          status?: string | null
          telefone?: string
          tenant_id?: string
          ultima_mensagem_em?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "lubot_conversas_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lubot_conversas_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      lubot_mensagens: {
        Row: {
          content: string
          conversa_id: string
          created_at: string
          id: string
          role: string
          tenant_id: string
        }
        Insert: {
          content: string
          conversa_id: string
          created_at?: string
          id?: string
          role: string
          tenant_id: string
        }
        Update: {
          content?: string
          conversa_id?: string
          created_at?: string
          id?: string
          role?: string
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "lubot_mensagens_conversa_id_fkey"
            columns: ["conversa_id"]
            isOneToOne: false
            referencedRelation: "lubot_conversas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lubot_mensagens_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      metas_config: {
        Row: {
          ano: number
          created_at: string
          id: string
          loja_id: string
          mes: number
          tenant_id: string
          valor_meta: number
          valor_realizado: number | null
        }
        Insert: {
          ano: number
          created_at?: string
          id?: string
          loja_id: string
          mes: number
          tenant_id: string
          valor_meta: number
          valor_realizado?: number | null
        }
        Update: {
          ano?: number
          created_at?: string
          id?: string
          loja_id?: string
          mes?: number
          tenant_id?: string
          valor_meta?: number
          valor_realizado?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "metas_config_loja_id_fkey"
            columns: ["loja_id"]
            isOneToOne: false
            referencedRelation: "lojas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "metas_config_tenant_id_fkey"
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
      movimentacoes_estoque: {
        Row: {
          created_at: string
          id: string
          loja_id: string
          motivo: string | null
          quantidade: number
          tenant_id: string
          tipo: string
          variante_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          loja_id: string
          motivo?: string | null
          quantidade: number
          tenant_id: string
          tipo: string
          variante_id: string
        }
        Update: {
          created_at?: string
          id?: string
          loja_id?: string
          motivo?: string | null
          quantidade?: number
          tenant_id?: string
          tipo?: string
          variante_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "movimentacoes_estoque_loja_id_fkey"
            columns: ["loja_id"]
            isOneToOne: false
            referencedRelation: "lojas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "movimentacoes_estoque_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "movimentacoes_estoque_variante_id_fkey"
            columns: ["variante_id"]
            isOneToOne: false
            referencedRelation: "produto_variantes"
            referencedColumns: ["id"]
          },
        ]
      }
      nps_respostas: {
        Row: {
          cliente_id: string | null
          comentario: string | null
          created_at: string
          id: string
          nota: number
          tenant_id: string
          venda_id: string | null
        }
        Insert: {
          cliente_id?: string | null
          comentario?: string | null
          created_at?: string
          id?: string
          nota: number
          tenant_id: string
          venda_id?: string | null
        }
        Update: {
          cliente_id?: string | null
          comentario?: string | null
          created_at?: string
          id?: string
          nota?: number
          tenant_id?: string
          venda_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "nps_respostas_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "nps_respostas_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "nps_respostas_venda_id_fkey"
            columns: ["venda_id"]
            isOneToOne: false
            referencedRelation: "vendas"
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
      pagamentos_venda: {
        Row: {
          created_at: string
          forma_pagamento: string
          id: string
          parcelas: number | null
          tenant_id: string
          valor: number
          venda_id: string
        }
        Insert: {
          created_at?: string
          forma_pagamento: string
          id?: string
          parcelas?: number | null
          tenant_id: string
          valor: number
          venda_id: string
        }
        Update: {
          created_at?: string
          forma_pagamento?: string
          id?: string
          parcelas?: number | null
          tenant_id?: string
          valor?: number
          venda_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "pagamentos_venda_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pagamentos_venda_venda_id_fkey"
            columns: ["venda_id"]
            isOneToOne: false
            referencedRelation: "vendas"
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
      platform_settings: {
        Row: {
          id: string
          maintenance_mode: boolean | null
          max_tenants: number | null
          platform_fee_percent: number | null
          signup_enabled: boolean | null
          support_whatsapp: string | null
          updated_at: string
        }
        Insert: {
          id?: string
          maintenance_mode?: boolean | null
          max_tenants?: number | null
          platform_fee_percent?: number | null
          signup_enabled?: boolean | null
          support_whatsapp?: string | null
          updated_at?: string
        }
        Update: {
          id?: string
          maintenance_mode?: boolean | null
          max_tenants?: number | null
          platform_fee_percent?: number | null
          signup_enabled?: boolean | null
          support_whatsapp?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      produto_variantes: {
        Row: {
          cor: string | null
          created_at: string
          estoque: number | null
          estoque_minimo: number | null
          id: string
          nome: string
          produto_id: string
          tamanho: string | null
          tenant_id: string
        }
        Insert: {
          cor?: string | null
          created_at?: string
          estoque?: number | null
          estoque_minimo?: number | null
          id?: string
          nome: string
          produto_id: string
          tamanho?: string | null
          tenant_id: string
        }
        Update: {
          cor?: string | null
          created_at?: string
          estoque?: number | null
          estoque_minimo?: number | null
          id?: string
          nome?: string
          produto_id?: string
          tamanho?: string | null
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "produto_variantes_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "produto_variantes_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      produtos: {
        Row: {
          ativo: boolean | null
          categoria_id: string | null
          created_at: string
          descricao: string | null
          ean: string | null
          id: string
          ncm: string | null
          nome: string
          preco_custo: number | null
          preco_venda: number | null
          sku: string | null
          tenant_id: string
          updated_at: string
        }
        Insert: {
          ativo?: boolean | null
          categoria_id?: string | null
          created_at?: string
          descricao?: string | null
          ean?: string | null
          id?: string
          ncm?: string | null
          nome: string
          preco_custo?: number | null
          preco_venda?: number | null
          sku?: string | null
          tenant_id: string
          updated_at?: string
        }
        Update: {
          ativo?: boolean | null
          categoria_id?: string | null
          created_at?: string
          descricao?: string | null
          ean?: string | null
          id?: string
          ncm?: string | null
          nome?: string
          preco_custo?: number | null
          preco_venda?: number | null
          sku?: string | null
          tenant_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "produtos_categoria_id_fkey"
            columns: ["categoria_id"]
            isOneToOne: false
            referencedRelation: "categorias"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "produtos_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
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
      security_rules: {
        Row: {
          created_at: string
          id: string
          reason: string | null
          type: string
          value: string
        }
        Insert: {
          created_at?: string
          id?: string
          reason?: string | null
          type: string
          value: string
        }
        Update: {
          created_at?: string
          id?: string
          reason?: string | null
          type?: string
          value?: string
        }
        Relationships: []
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
      system_health_logs: {
        Row: {
          created_at: string
          details: Json | null
          id: string
          latency_ms: number | null
          service: string
          status: string
        }
        Insert: {
          created_at?: string
          details?: Json | null
          id?: string
          latency_ms?: number | null
          service: string
          status: string
        }
        Update: {
          created_at?: string
          details?: Json | null
          id?: string
          latency_ms?: number | null
          service?: string
          status?: string
        }
        Relationships: []
      }
      tenant_members: {
        Row: {
          ativo: boolean
          avatar_url: string | null
          comissao_percentual: number | null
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
          comissao_percentual?: number | null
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
          comissao_percentual?: number | null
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
      vendas: {
        Row: {
          cliente_id: string | null
          created_at: string
          desconto: number
          id: string
          loja_id: string
          sessao_id: string | null
          status: string
          subtotal: number
          tenant_id: string
          total: number
          vendedor_id: string
        }
        Insert: {
          cliente_id?: string | null
          created_at?: string
          desconto?: number
          id?: string
          loja_id: string
          sessao_id?: string | null
          status?: string
          subtotal?: number
          tenant_id: string
          total?: number
          vendedor_id: string
        }
        Update: {
          cliente_id?: string | null
          created_at?: string
          desconto?: number
          id?: string
          loja_id?: string
          sessao_id?: string | null
          status?: string
          subtotal?: number
          tenant_id?: string
          total?: number
          vendedor_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "vendas_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "vendas_loja_id_fkey"
            columns: ["loja_id"]
            isOneToOne: false
            referencedRelation: "lojas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "vendas_sessao_id_fkey"
            columns: ["sessao_id"]
            isOneToOne: false
            referencedRelation: "caixa_sessoes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "vendas_tenant_id_fkey"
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
      zapi_logs: {
        Row: {
          created_at: string
          erro_msg: string | null
          external_id: string | null
          id: string
          mensagem: string | null
          status: string | null
          telefone: string
          tenant_id: string
          tipo: string
        }
        Insert: {
          created_at?: string
          erro_msg?: string | null
          external_id?: string | null
          id?: string
          mensagem?: string | null
          status?: string | null
          telefone: string
          tenant_id: string
          tipo: string
        }
        Update: {
          created_at?: string
          erro_msg?: string | null
          external_id?: string | null
          id?: string
          mensagem?: string | null
          status?: string | null
          telefone?: string
          tenant_id?: string
          tipo?: string
        }
        Relationships: [
          {
            foreignKeyName: "zapi_logs_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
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
      disparar_campanha: {
        Args: { _mensagem: string; _segmento: string; _tenant_id: string }
        Returns: Json
      }
      finalizar_venda: { Args: { _payload: Json }; Returns: Json }
      fn_processar_aniversariantes_dia: { Args: never; Returns: undefined }
      get_active_tenant_count: { Args: never; Returns: number }
      get_dre_consolidado: {
        Args: { _fim: string; _inicio: string; _tenant_id: string }
        Returns: Json
      }
      get_feature_limit: {
        Args: { _feature: string; _tenant_id: string }
        Returns: number
      }
      get_vendas_consolidadas: {
        Args: { _fim: string; _inicio: string; _tenant_id: string }
        Returns: {
          faturamento_total: number
          loja_nome: string
          total_vendas: number
        }[]
      }
      is_superadmin: { Args: never; Returns: boolean }
      job_limpeza_sistema: { Args: never; Returns: undefined }
      my_role: { Args: never; Returns: string }
      my_tenant_id: { Args: never; Returns: string }
      resgatar_beneficio: {
        Args: {
          _cliente_id: string
          _tenant_id: string
          _tipo: string
          _valor: number
        }
        Returns: Json
      }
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
