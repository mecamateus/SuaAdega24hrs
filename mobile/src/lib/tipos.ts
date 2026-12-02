export type StatusPedido = "pendente" | "confirmado" | "em_preparo" | "pronto" | "em_rota" | "entregue" | "cancelado";
export type StatusPagamento = "nao_se_aplica" | "aguardando" | "pago" | "recusado" | "expirado" | "estornado";
export type FormaPagamento = "pix" | "credito" | "nupay" | "debito" | "dinheiro";
export type Papel = "dono" | "gerente" | "estoquista" | "vendedor" | "admin_matriz" | "admin_filial";

export interface Loja {
  id: string;
  slug: string;
  nome: string;
  tipo: "matriz" | "filial";
  whatsapp: string | null;
  taxa_entrega: number;
  pedido_minimo: number;
  ativo: boolean;
}

export interface Categoria {
  id: string;
  slug: string;
  nome: string;
  icone: string | null;
}

export interface Produto {
  id: string;
  slug: string;
  nome: string;
  marca: string | null;
  ean: string | null;
  sku: string | null;
  categoria_id: string | null;
  volume_ml: number | null;
  teor_alcoolico: number | null;
  embalagem: string | null;
  vende_gelada: boolean;
  preco: number;
  preco_promocional: number | null;
  imagem_url: string | null;
  destaque: boolean;
  estoque: number;
  promocao: { preco: number; restantes: number } | null;
}

export interface ItemCarrinho {
  produto_id: string;
  nome: string;
  preco: number;
  imagem_url: string | null;
  quantidade: number;
  gelada: boolean;
}

export interface SituacaoPedido {
  id: string;
  numero: number;
  status: StatusPedido;
  status_pagamento: StatusPagamento;
  forma_pagamento: FormaPagamento;
  tipo_entrega: "retirada" | "entrega";
  subtotal: number;
  taxa_entrega: number;
  total: number;
  pix_copia_cola: string | null;
  expira_em: string | null;
  created_at: string;
  itens: { nome: string; quantidade: number; preco_unitario: number; gelada: boolean }[];
  loja: { nome: string; whatsapp: string | null } | null;
}

export interface PedidoEquipe {
  id: string;
  numero: number;
  status: StatusPedido;
  status_pagamento: StatusPagamento;
  canal: string;
  tipo_entrega: "retirada" | "entrega";
  cliente_nome: string | null;
  total: number;
  created_at: string;
  itens_pedido: { nome: string; quantidade: number }[];
}

export interface Membro {
  papel: Papel;
  nome: string;
  loja_id: string | null;
  tenant_id: string;
}
