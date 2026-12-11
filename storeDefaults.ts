import { AcaiGroup, DaySchedule, Product, StoreStateConfig } from '../types/store';

export const STORE_INFO = {
  brandName: 'Josi Doces Gourmet',
  siteUrl: 'https://josigourmet.github.io',
  city: 'Venâncio Aires - RS',
  pickupAddress: 'Rua Marechal Floriano, 3197, Coronel Brito, Venâncio Aires - RS',
  whatsappNumber: '5551989324150',
  whatsappFormatted: '(51) 9 8932-4150',
  instagramHandle: '@josigourmet',
  instagramUrl: 'https://www.instagram.com/josigourmet',
  mercadoPagoUrl: 'https://link.mercadopago.com.br/josidocesgoumert',
  pixKey: '00431179026',
  pixReceiver: 'JOSI DOCES',
  pixCity: 'VENANCIO AIRES',
  firebaseRtdbUrl: 'https://josigourmet-af3ff-default-rtdb.firebaseio.com',
  deliveryFee: 5,
} as const;

export const STORE_IMAGES = {
  logo: '/src/assets/real/logo_josi.png',
  gal1: '/src/assets/real/gal_1.jpg',
  gal2: '/src/assets/real/gal_2.jpg',
  gal3: '/src/assets/real/gal_3.jpg',
  tortaBolacha1kg: '/src/assets/real/prod_p2.jpg',
  boloGrande: '/src/assets/real/prod_p3.jpg',
  boloPote: '/src/assets/real/prod_p4.jpg',
  tortaGrande: '/src/assets/real/prod_p5.jpg',
  boloPotePudim: '/src/assets/real/prod_p6.jpg',
  docinhos: '/src/assets/real/prod_-P7jm7Uh7XaMJZjy0l8g.jpg',
  bombomUva: '/src/assets/real/prod_-P7lefx_OoSe2kVe5BcH.jpg',
  bombomMorango: '/src/assets/real/prod_-P7lfwkmN3P5AqTkzTXp.jpg',
  tortaPudim: '/src/assets/real/prod_-P7lgSSfj14G2ra9zB-r.jpg',
  pudim: '/src/assets/real/prod_-P7nEe70Fn3Yjg1FF3lm.jpg',
  acai250: '/src/assets/real/prod_-P7wwuAdkAb-UONCDfYa.jpg',
  acai400: '/src/assets/real/prod_-P7xJvPGEv04BTpnLv9-.jpg',
} as const;

export const DAY_NAMES = [
  'Domingo',
  'Segunda-feira',
  'Terça-feira',
  'Quarta-feira',
  'Quinta-feira',
  'Sexta-feira',
  'Sábado',
] as const;

export const DEFAULT_SCHEDULES: DaySchedule[] = DAY_NAMES.map(() => ({
  ativo: true,
  abre: '08:00',
  fecha: '17:00',
}));

export const DEFAULT_ACAI_GROUPS: AcaiGroup[] = [
  {
    titulo: 'Frutas',
    itens: ['Banana', 'Morango', 'Manga', 'Uva verde'],
  },
  {
    titulo: 'Complementos',
    itens: [
      'Granola',
      'Leite em pó',
      'Leite condensado',
      'Granulado',
      'Suspiro (merengue)',
      'Mel',
      'Sucrilhos',
      'Paçoca',
    ],
  },
  {
    titulo: 'Cremes',
    itens: ['Alpino', 'Ninho', 'Brigadeiro'],
  },
];

export const DEFAULT_STORE_CONFIG: StoreStateConfig = {
  atendimentoBloqueado: false,
  atendimentoMensagem:
    'Hoje não teremos atendimento. Pedimos desculpas pelo transtorno!',
  avisoTexto: 'Atendimento este mês, somente nos dias ímpares',
  avisoAtivo: false,
  faixaTexto: 'Ganhe desconto + Frete Grátis em compras a partir de R$ 50,00',
  faixaAtiva: true,
  regras: {
    freteGratisMin: 50,
    descontoPct: 2,
    descontoMinimo: 50,
  },
  cupons: {},
  horarios: DEFAULT_SCHEDULES,
  acaiGrupos: DEFAULT_ACAI_GROUPS,
};

export const DEFAULT_PRODUCTS: Product[] = [
  {
    id: 'p1',
    nome: 'Torta de bolacha no pote',
    descricao:
      'Receita tradicional intercalando biscoito crocante e cremes artesanais.',
    categoria: 'potes',
    preco: 10,
    sabores: [
      'Nata e Ninho',
      'Doce de leite com chocolate amargo',
      'Bombom',
    ],
    ordem: 1,
    ativo: true,
  },
  {
    id: 'p2',
    nome: 'Torta de Bolacha Grande 1 kg',
    descricao:
      'Torta inteira de 1 kg para compartilhar, com cobertura rica e cremosa.',
    categoria: 'tortas',
    preco: 55,
    imagem: STORE_IMAGES.tortaBolacha1kg,
    ordem: 2,
    ativo: true,
  },
  {
    id: 'p3',
    nome: 'Bolo grande',
    descricao:
      'Bolo caseiro fofinho com cobertura artesanal feita na hora.',
    categoria: 'tortas',
    preco: 35,
    imagem: STORE_IMAGES.boloGrande,
    qtdPorSabor: true,
    sabores: [
      'Brigadeiro',
      'Beijinho e Brigadeiro',
      'Cenoura com brigadeiro',
      'Ninho',
      'Doce de leite',
      'Morango com Brigadeiro',
      'Morango com Ninho',
    ],
    ordem: 3,
    ativo: true,
  },
  {
    id: 'p4',
    nome: 'Bolo no pote',
    descricao:
      'Camadas generosas de massa fofinha molhadinha e recheio cremoso artesanal.',
    categoria: 'potes',
    preco: 10,
    imagem: STORE_IMAGES.boloPote,
    qtdPorSabor: true,
    sabores: [
      'Beijinho',
      'Ninho',
      'Doce de leite',
      'Brigadeiro',
      'Cenoura com brigadeiro',
    ],
    ordem: 4,
    ativo: true,
  },
  {
    id: 'p5',
    nome: 'Torta grande (A partir de 1 kg)',
    descricao:
      'Tortas confeitadas sob encomenda com recheio artesanal e acabamento fino.',
    categoria: 'tortas',
    preco: 60,
    aPartir: true,
    imagem: STORE_IMAGES.tortaGrande,
    ordem: 5,
    ativo: true,
  },
  {
    id: 'p6',
    nome: 'Bolo no Pote com Pudim',
    descricao:
      'União irresistível de bolo de chocolate cremoso com pudim de leite condensado.',
    categoria: 'potes',
    preco: 14,
    imagem: STORE_IMAGES.boloPotePudim,
    ordem: 6,
    ativo: true,
  },
  {
    id: '-P7jQ_SKJBo2NLxuySEq',
    nome: 'COMBO FAMÍLIA - 4 Bolos no Pote',
    descricao:
      'Escolha 4 sabores na hora de adicionar. Economia de R$ 4,00 ideal para a família.',
    categoria: 'combos',
    preco: 36,
    precoOriginal: 40,
    comboQtd: 4,
    destaqueLabel: 'Mais vendido',
    qtdPorSabor: true,
    sabores: [
      'Beijinho',
      'Doce de Leite',
      'Brigadeiro',
      'Cenoura com Brigadeiro',
    ],
    ordem: 7,
    ativo: true,
  },
  {
    id: '-P7jm7Uh7XaMJZjy0l8g',
    nome: 'Docinhos',
    descricao:
      'Docinhos tradicionais enrolados à mão. Disponível por unidade, 10 un ou cento.',
    categoria: 'docinhos',
    preco: 1.3,
    qtdPorSabor: true,
    pacotes: [
      { qtd: 10, preco: 13 },
      { qtd: 100, preco: 130 },
    ],
    sabores: ['Brigadeiro', 'Ninho', 'Beijinhos', '2 Amores'],
    imagem: STORE_IMAGES.docinhos,
    ordem: 8,
    ativo: true,
  },
  {
    id: '-P7lefx_OoSe2kVe5BcH',
    nome: 'Bombom de uva',
    descricao:
      'Uvas verdes selecionadas cobertas com creme de Ninho e chocolate gourmet.',
    categoria: 'docinhos',
    preco: 12,
    sabores: ['Creme de Ninho Cobertura de Chocolate'],
    imagem: STORE_IMAGES.bombomUva,
    ordem: 9,
    ativo: true,
  },
  {
    id: '-P7lfwkmN3P5AqTkzTXp',
    nome: 'Bombom de Morango',
    descricao:
      'Morango fresco inteiro envolvido em creme de Ninho e casquinha de chocolate.',
    categoria: 'docinhos',
    preco: 12,
    sabores: ['Creme de Ninho com Cobertura de Chocolate'],
    imagem: STORE_IMAGES.bombomMorango,
    ordem: 10,
    ativo: true,
  },
  {
    id: '-P7lgSSfj14G2ra9zB-r',
    nome: 'Torta de Pudim',
    descricao:
      'Torta especial recheada com pudim cremoso e doce de leite artesanal.',
    categoria: 'tortas',
    preco: 60,
    imagem: STORE_IMAGES.tortaPudim,
    sabores: ['Pudim com doce de Leite'],
    ordem: 11,
    ativo: true,
  },
  {
    id: '-P7nEe70Fn3Yjg1FF3lm',
    nome: 'Pudim + ou - 700 G',
    descricao:
      'Pudim clássico de leite condensado sem furinhos com calda dourada de caramelo.',
    categoria: 'tortas',
    preco: 40,
    imagem: STORE_IMAGES.pudim,
    ordem: 12,
    ativo: true,
  },
  {
    id: '-P7wwuAdkAb-UONCDfYa',
    nome: 'Açaí Copo 250 ml',
    descricao:
      'Copo de 250 ml na medida certa com até 4 adicionais inclusos.',
    categoria: 'acai',
    preco: 12,
    isAcai: true,
    imagem: STORE_IMAGES.acai250,
    ordem: 13,
    ativo: true,
  },
  {
    id: '-P7xJvPGEv04BTpnLv9-',
    nome: 'Açaí Copo 400 ml',
    descricao:
      'Açaí cremoso de 400 ml com até 4 adicionais à sua escolha sem custo extra.',
    categoria: 'acai',
    preco: 18,
    isAcai: true,
    imagem: STORE_IMAGES.acai400,
    ordem: 14,
    ativo: true,
  },
];

export const FAQ_ITEMS = [
  {
    pergunta: 'Qual o prazo mínimo para agendar entrega ou retirada?',
    resposta:
      'Pedimos pelo menos 2 horas de antecedência para preparar, finalizar e embalar seu pedido com frescor. Nosso atendimento regular é das 08h às 17h.',
  },
  {
    pergunta: 'Quando ganho frete grátis e desconto?',
    resposta:
      'Pedidos em Venâncio Aires têm taxa única de R$ 5,00. Atingindo R$ 50,00 no carrinho, o frete sai grátis automaticamente e você ainda ganha o desconto vigente.',
  },
  {
    pergunta: 'Quais formas de pagamento são aceitas?',
    resposta:
      'Aceitamos Pix (com geração instantânea de QR Code e código Copia e Cola aqui mesmo), Cartão de Crédito/Débito via link Mercado Pago e Dinheiro na entrega ou retirada.',
  },
  {
    pergunta: 'Como funciona o Combo Família de Bolos no Pote?',
    resposta:
      'O Combo Família inclui 4 Bolos no Pote por R$ 36,00 (economia de R$ 4,00 em relação ao valor avulso de R$ 40,00), podendo escolher os sabores no momento de adicionar.',
  },
];
