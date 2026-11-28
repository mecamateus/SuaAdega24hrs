export type Canal = "balcao" | "pdv" | "totem" | "site" | "app" | "ifood" | "99food" | "uber";
export type StatusPedido = "pendente" | "confirmado" | "em_preparo" | "pronto" | "em_rota" | "entregue" | "cancelado";
export type FormaPagamento = "dinheiro" | "pix" | "credito" | "debito";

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
  /** saldo na loja principal */
  estoque: number;
  estoque_minimo: number;
}

export interface Vitrine {
  adega: Adega;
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
