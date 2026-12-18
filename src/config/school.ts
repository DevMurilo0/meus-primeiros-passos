// Dados associados ao perfil fornecido. Ver docs/VALIDACAO_DADOS.md.
const mapSearch = (place: string) => ({
  mapsUrl: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(place)}`,
  mapsEmbedUrl: `https://maps.google.com/maps?q=${encodeURIComponent(place)}&z=16&output=embed`,
});
export const schoolLocations = [
  {
    id: "boa-vista",
    name: "Escola 01",
    neighborhood: "Boa Vista",
    address: "Rua São Sebastião, 59 · Boa Vista",
    reference: "",
    ...mapSearch("Rua São Sebastião, 59, Boa Vista, Gravatá, Pernambuco, Brasil"),
  },
  {
    id: "village-da-serra",
    name: "Escola 02",
    neighborhood: "Village da Serra",
    address: "Loteamento Village da Serra",
    reference: "Próximo ao Bar da Salada",
    ...mapSearch("Bar da Salada, Loteamento Village da Serra, Gravatá, Pernambuco, Brasil"),
  },
] as const;
export type SchoolLocation = (typeof schoolLocations)[number];
export const school = {
  name: "Escola Meus Primeiros Passos",
  instagram: "https://www.instagram.com/escola_meus_primeiros_passos/",
  location: "Gravatá, Pernambuco",
  stages: ["Educação Infantil", "Ensino Fundamental · 1º ao 5º ano"],
  positioning: "Aprender com amor e propósito.",
  locations: schoolLocations,
  phone: "+55 81 99421-9573",
  whatsapp: "https://wa.me/5581994219573",
  email: null,
};
export const explorePaths = [
  {
    name: 'Conhecer a escola',
    eyebrow: '01 · Nossas unidades',
    title: 'Estamos mais perto de você.',
    description: 'Conheça a localização das duas unidades da escola em Gravatá e encontre o caminho para uma visita.',
    photo: 'projeto-telas-turma',
    alt: 'Turma apresentando um projeto sobre o impacto das telas na infância.',
    to: '#localizacao',
    action: 'Conhecer a escola',
    icon: 'map',
  },
  {
    name: 'Ver momentos reais',
    eyebrow: '02 · Nosso dia a dia',
    title: 'Memórias que merecem ser vistas.',
    description: 'Acompanhe as atividades, os encontros e as descobertas das crianças no Instagram da escola.',
    photo: 'projeto-telas-infantil',
    alt: 'Criança do Infantil 02 em exposição sobre o uso de telas.',
    to: school.instagram,
    action: 'Ver no Instagram',
    icon: 'camera',
  },
  {
    name: 'Informações sobre matrículas',
    eyebrow: '03 · Seu próximo passo',
    title: 'Uma nova história começa aqui.',
    description: 'Converse com a equipe para tirar dúvidas sobre vagas, turmas, matrículas e conhecer melhor a escola.',
    photo: 'confraternizacao-quinto-ano',
    alt: 'Turma do 5º ano reunida com educadores na confraternização.',
    to: school.whatsapp,
    action: 'Conversar pelo WhatsApp',
    icon: 'message',
  },
] as const;
export const discoveries = [
  {
    id: "imaginar",
    title: "Imaginar",
    subtitle: "Um mundo cabe em uma história.",
    text: "Entre palavras, cores e possibilidades, a imaginação abre caminhos para novas descobertas.",
    color: "pink",
    art: "book",
  },
  {
    id: "explorar",
    title: "Explorar",
    subtitle: "Toda pergunta é um começo.",
    text: "Observar, experimentar e se encantar com as pequenas coisas: há tanto para descobrir ao nosso redor.",
    color: "sage",
    art: "plant",
  },
  {
    id: "conviver",
    title: "Conviver",
    subtitle: "Crescer também é estar junto.",
    text: "Compartilhar experiências e construir memórias dá um significado especial a cada novo passo.",
    color: "yellow",
    art: "boat",
  },
] as const;
export const questions = [
  {
    question: "Quais etapas de ensino a escola apresenta?",
    answer:
      "O perfil público da escola apresenta Educação Infantil e Ensino Fundamental até o 5º ano. Consulte a equipe pelo WhatsApp para informações sobre turmas e disponibilidade.",
    contact: true,
  },
  {
    question: "Como conhecer melhor a escola?",
    answer:
      "Acompanhe as publicações no Instagram e fale diretamente com a equipe pelo WhatsApp para combinar uma visita.",
    contact: true,
  },
  {
    question: "Como saber mais sobre matrículas?",
    answer:
      "Entre em contato com a escola pelo WhatsApp para consultar a disponibilidade de vagas, os documentos necessários e as informações sobre matrículas.",
    contact: true,
  },
];

// Fotografias verificadas no embed público do perfil exato. Inventário em public/assets/school.
export const schoolPhotos = [
  { id: 'projeto-telas-apresentacao', title: 'Aprender e compartilhar', alt: 'Alunos apresentando um projeto sobre telas e redes sociais.', event: 'Atividades em sala', source: 'https://www.instagram.com/escola_meus_primeiros_passos/p/Dg05VkXjcQz/', width: 960, height: 1200 },
  { id: 'semana-maluca-sorrisos', title: 'A imaginação ganhou vida', alt: 'Colagem publicada pela escola com crianças e seus cabelos criativos na Semana Maluca.', event: 'Semana Maluca', source: 'https://www.instagram.com/p/DeeZjW_IN4A/', width: 899, height: 1200 },
  { id: 'projeto-telas-terceiro-ano', title: 'Descobertas para a vida', alt: 'Aluno do 3º ano apresenta o projeto O Prejuízo das Telas.', event: 'Atividades em sala', source: 'https://www.instagram.com/escola_meus_primeiros_passos/p/Dg04FhtjXq0/', width: 960, height: 1200 },
  { id: 'semana-maluca-criacoes', title: 'Criar é uma aventura', alt: 'Colagem oficial de crianças e criações coloridas da Semana Maluca.', event: 'Semana Maluca', source: 'https://www.instagram.com/p/DeeZjW_IN4A/', width: 899, height: 1200 },
  { id: 'semana-maluca-mochilas', title: 'Ideias fora da mochila', alt: 'Mochilas decoradas e crianças em uma colagem oficial da Semana Maluca.', event: 'Semana Maluca', source: 'https://www.instagram.com/p/DeeZjW_IN4A/', width: 899, height: 1200 },
  { id: 'comunidade-reunida', title: 'Juntos, vamos mais longe', alt: 'Famílias reunidas ao ar livre durante a Corrida do Dia dos Pais da escola.', event: 'Corrida do Dia dos Pais', source: 'https://www.instagram.com/p/DcHT8nZCUxI/', width: 1200, height: 1126 },
] as const;
// Capa já verificada no projeto: o vídeo é assistido no Instagram, não simulado localmente.
export const schoolFeaturedVideo = {
  title: 'Descobrindo a cor azul',
  event: 'Atividades em sala',
  group: 'Infantil I',
  description: 'Uma das descobertas compartilhadas pela turma do Infantil I: a atividade “Cor Azul”.',
  photo: 'infantil-cor-azul',
  alt: 'Capa do vídeo Cor Azul, do Infantil I, com a ilustração de um tubarão.',
  source: 'https://www.instagram.com/p/DJ6myLjgebw/',
} as const;
export const schoolEditorial = {
  community: 'A Corrida do Dia dos Pais reuniu crianças e famílias em uma manhã de movimento e convivência. Passos compartilhados, memórias que ficam.',
  intro: 'Da Educação Infantil ao 5º ano, uma história que começa em Gravatá e se enche de possibilidades.',
  about: 'Aprender com amor e propósito é o convite da Escola Meus Primeiros Passos. Uma escola para conhecer de perto, uma história para construir juntos.',
  discoveries: [
    { title: 'Imaginar', subtitle: 'Criatividade de cabelo em pé.', text: 'Cores, cabelos criativos e ideias que saíram da rotina. A Semana Maluca reuniu experiências para guardar na memória.', photo: 'semana-maluca-imaginacao', alt: 'Criança com um grande laço rosa no cabelo, em recorte da colagem da Semana Maluca.', source: 'https://www.instagram.com/p/DeeZjW_IN4A/' },
    { title: 'Explorar', subtitle: 'Toda pergunta é um começo.', text: 'A publicação “Cor Azul”, do Infantil I, é um convite para acompanhar as descobertas da turma. Veja o registro original no perfil da escola.', photo: 'infantil-cor-azul', alt: 'Capa azul da publicação Cor Azul, identificada como Infantil I, do perfil da escola.', source: 'https://www.instagram.com/p/DJ6myLjgebw/' },
    { title: 'Conviver', subtitle: 'O melhor caminho é junto.', text: 'Na Corrida do Dia dos Pais, crianças e famílias compartilharam uma manhã de movimento, encontros e alegria.', photo: 'corrida-em-familia', alt: 'Criança e adulto participam da Corrida do Dia dos Pais.', source: 'https://www.instagram.com/p/DcHT8nZCUxI/' },
  ],
};
