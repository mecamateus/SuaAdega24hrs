export type Canal = "balcao" | "pdv" | "totem" | "site" | "app" | "ifood" | "99food" | "uber";
export type StatusPedido = "pendente" | "confirmado" | "em_preparo" | "pronto" | "em_rota" | "entregue" | "cancelado";
export type FormaPagamento = "dinheiro" | "pix" | "credito" | "debito" | "nupay";
export type StatusPagamento = "nao_se_aplica" | "aguardando" | "pago" | "recusado" | "expirado" | "estornado";
export type StatusSolicitacao = "pendente" | "enviada" | "recebida" | "recusada" | "cancelada";
export type TipoMovimentacao = "entrada" | "saida" | "perda" | "ajuste" | "venda" | "estorno" | "transferencia";

export interface Endereco {
  logradouro?: string;
  numero?: string;
  complemento?: string;
  bairro?: string;
  cidade?: string;
  uf?: string;
  cep?: string;
  referencia?: string;
}

/** Matriz (centro de distribuição) ou filial (tem loja online própria) */
export interface Loja {
  id: string;
  slug: string;
  nome: string;
  tipo: "matriz" | "filial";
  whatsapp: string | null;
  chave_pix: string | null;
  taxa_entrega: number;
  pedido_minimo: number;
  endereco: Endereco;
  ativo: boolean;
}

export interface ItemPedido {
  produto_id: string;
  nome: string;
  preco_unitario: number;
  quantidade: number;
  gelada: boolean;
  /** unidades vendidas a preço de promoção apontam para o lote */
  promocao_id?: string | null;
}

export interface Pedido {
  id: string;
  numero: number;
  loja_id: string;
  canal: Canal;
  status: StatusPedido;
  status_pagamento: StatusPagamento;
  forma_pagamento: FormaPagamento;
  tipo_entrega: "retirada" | "entrega";
  cliente_nome: string | null;
  cliente_telefone: string | null;
  endereco_entrega: Endereco | null;
  troco_para: number | null;
  subtotal: number;
  taxa_entrega: number;
  total: number;
  observacao: string | null;
  pix_copia_cola: string | null;
  created_at: string;
  pago_em: string | null;
  expira_em: string | null;
  itens: ItemPedido[];
}

export interface ItemSolicitacao {
  produto_id: string;
  nome: string;
  sku: string | null;
  quantidade: number;
  enviada: number | null;
}

export interface Solicitacao {
  id: string;
  numero: number;
  loja_id: string;
  status: StatusSolicitacao;
  observacao: string | null;
  resposta: string | null;
  created_at: string;
  enviada_em: string | null;
  recebida_em: string | null;
  /** quem pediu, enviou e recebeu */
  autores?: { pedido?: string | null; envio?: string | null; recebimento?: string | null };
  itens: ItemSolicitacao[];
}

export interface Adega {
  id: string;
  slug: string;
  nome: string;
  whatsapp: string | null;
  logo_url: string | null;
  aberto_24h: boolean;
  taxa_entrega: number;
  pedido_minimo: number;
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
  sku: string | null;
  ean: string | null;
  categoria_id: string | null;
  volume_ml: number | null;
  teor_alcoolico: number | null;
  embalagem: string | null;
  vende_gelada: boolean;
  retornavel: boolean;
  preco: number;
  preco_promocional: number | null;
  imagem_url: string | null;
  imagem_credito: string | null;
  imagem_credito_url: string | null;
  destaque: boolean;
  /** fora de linha: some da loja (o histórico continua) */
  ativo?: boolean;
  /** produto cadastrado por uma filial (compra local): só aparece na loja dela */
  loja_exclusiva_id?: string | null;
  /** promoção vigente nesta filial (preco_promocional = promocao.preco) */
  promocao?: PromocaoVigente | null;
  /** saldo na filial exibida */
  estoque: number;
  estoque_minimo: number;
}

export interface Vitrine {
  adega: Adega;
  /** filial cuja loja online está sendo exibida (estoque e taxas são dela) */
  loja: Loja;
  categorias: Categoria[];
  produtos: Produto[];
  /** true quando o Supabase não está configurado e os dados vêm do catálogo de demonstração */
  demo: boolean;
}

export interface ItemCarrinho {
  produto_id: string;
  nome: string;
  preco: number;
  quantidade: number;
  gelada: boolean;
}

export const precoFinal = (p: Pick<Produto, "preco" | "preco_promocional">) => p.preco_promocional ?? p.preco;
export const temAlcool = (p: Pick<Produto, "teor_alcoolico">) => (p.teor_alcoolico ?? 0) > 0.5;

export const ROTULO_CANAL: Record<Canal, string> = {
  balcao: "Balcão",
  pdv: "PDV",
  totem: "Totem",
  site: "Site",
  app: "App",
  ifood: "iFood",
  "99food": "99Food",
  uber: "Uber",
};

export const ROTULO_STATUS: Record<StatusPedido, string> = {
  pendente: "Aguardando confirmação",
  confirmado: "Confirmado",
  em_preparo: "Separando",
  pronto: "Pronto",
  em_rota: "Saiu para entrega",
  entregue: "Entregue",
  cancelado: "Cancelado",
};

export const ROTULO_PAGAMENTO: Record<FormaPagamento, string> = {
  pix: "Pix",
  credito: "Cartão de crédito",
  nupay: "NuPay",
  debito: "Débito",
  dinheiro: "Dinheiro",
};

export const ROTULO_STATUS_PAGAMENTO: Record<StatusPagamento, string> = {
  nao_se_aplica: "No balcão",
  aguardando: "Aguardando pagamento",
  pago: "Pago",
  recusado: "Recusado",
  expirado: "Expirado",
  estornado: "Estornado",
};

export const ROTULO_SOLICITACAO: Record<StatusSolicitacao, string> = {
  pendente: "Aguardando a matriz",
  enviada: "Em trânsito",
  recebida: "Recebida",
  recusada: "Recusada pela matriz",
  cancelada: "Cancelada",
};

export type TipoNota = "image/jpeg" | "image/png" | "image/webp" | "application/pdf";

export interface ItemCompra {
  produto_id: string;
  nome: string;
  quantidade: number;
  custo_unitario: number;
  produto_novo: boolean;
}

/** Compra local de uma filial, sempre com a nota fiscal anexada */
export interface Compra {
  id: string;
  numero: number;
  loja_id: string;
  fornecedor: string;
  fornecedor_cnpj: string | null;
  numero_nota: string | null;
  data_compra: string;
  valor_total: number;
  nota_tipo: TipoNota;
  observacao: string | null;
  created_at: string;
  /** quem registrou (id do usuário; na demonstração, o perfil) */
  autor?: string | null;
  itens: ItemCompra[];
}

/** Campos do produto novo cadastrado numa compra local */
export interface ProdutoNovo {
  nome: string;
  categoria_id: string;
  marca?: string;
  volume_ml?: number | null;
  teor_alcoolico?: number | null;
  embalagem?: string;
  vende_gelada?: boolean;
  preco: number;
  ean?: string;
}

export interface PromocaoVigente {
  id: string;
  preco: number;
  quantidade: number;
  restantes: number;
  fim: string | null;
  /** null = vale para todas as filiais */
  loja_id: string | null;
}

export type MotivoEncerramento = "esgotada" | "prazo" | "manual" | "substituida";

/** Promoção cadastrada (painéis): lote de unidades a preço promocional, com prazo opcional */
export interface Promocao {
  id: string;
  produto_id: string;
  produto: string;
  sku: string | null;
  preco_normal: number;
  preco: number;
  loja_id: string | null;
  quantidade: number;
  vendidas: number;
  inicio: string;
  fim: string | null;
  encerrada_em: string | null;
  motivo_encerramento: MotivoEncerramento | null;
  created_at: string;
}

export const ROTULO_MOTIVO: Record<MotivoEncerramento, string> = {
  esgotada: "Lote esgotado",
  prazo: "Prazo encerrado",
  manual: "Encerrada manualmente",
  substituida: "Substituída por outra",
};

/** A promoção está valendo agora? (fechada, esgotada ou fora do prazo = não) */
export const promocaoAtiva = (p: Pick<Promocao, "encerrada_em" | "vendidas" | "quantidade" | "inicio" | "fim">, agora = new Date().toISOString()) =>
  !p.encerrada_em && p.vendidas < p.quantidade && p.inicio <= agora && (!p.fim || p.fim > agora);

/** Linha curta para a vitrine: urgência do lote ou prazo da promoção */
export function avisoPromocao(p: PromocaoVigente | null | undefined): string | null {
  if (!p) return null;
  if (p.restantes <= Math.max(10, p.quantidade * 0.25)) return `Só mais ${p.restantes} nesse preço`;
  if (p.fim) return `Oferta até ${new Date(p.fim).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit", timeZone: "America/Sao_Paulo" })}`;
  return "Oferta enquanto durar o lote";
}

export type PapelEquipe = "admin_matriz" | "admin_filial" | "gerente" | "vendedor" | "estoquista" | "entregador" | "dono";

export const ROTULO_PAPEL: Record<PapelEquipe, string> = {
  dono: "Dono",
  admin_matriz: "Admin da matriz",
  admin_filial: "Admin da filial",
  gerente: "Gerente",
  vendedor: "Vendedor / caixa",
  estoquista: "Estoquista",
  entregador: "Entregador",
};

/** O que cada papel faz (mostrado no cadastro da equipe) */
export const DESCRICAO_PAPEL: Record<PapelEquipe, string> = {
  dono: "Acesso total à empresa",
  admin_matriz: "Vê e opera todas as filiais, catálogo, equipe e promoções da rede",
  admin_filial: "Gerencia tudo da filial: pedidos, estoque, compras, promoções e equipe",
  gerente: "Pedidos, estoque, compras e promoções da filial",
  vendedor: "Caixa (PDV) e fila de pedidos",
  estoquista: "Estoque, compras locais e reposição",
  entregador: "Aceita e conclui entregas",
};

export interface Membro {
  user_id: string;
  nome: string;
  email: string | null;
  papel: PapelEquipe;
  /** null = matriz (empresa toda) */
  loja_id: string | null;
  ativo: boolean;
  created_at: string;
  /** convite enviado e senha ainda não definida */
  pendente?: boolean;
}
