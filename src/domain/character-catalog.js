export const availableSentimentos = [
  '',
  'Em paz',
  'Acolhido(a)',
  'Grato(a)',
  'Triste',
  'Com medo',
  'Com raiva',
  'Ansioso(a)',
  'Distante',
  'Sobrecarregado(a)',
  'Confuso(a)',
  'Esperançoso(a)',
];

const people = [
  ['ana', 'Ana', '#b97855', '#b84f62'],
  ['bia', 'Bia', '#f0c4a0', '#8d5fce'],
  ['caio', 'Caio', '#6f422c', '#25875e'],
  ['davi', 'Davi', '#b77850', '#d37a2d'],
  ['elisa', 'Elisa', '#e4b899', '#3f82b8'],
  ['felipe', 'Felipe', '#d49a70', '#63758a'],
  ['gabi', 'Gabi', '#8f573c', '#d36888'],
  ['henrique', 'Henrique', '#c17f58', '#375a9e'],
  ['iris', 'Íris', '#75432d', '#4d9b86'],
  ['joao', 'João', '#e5b28b', '#b64842'],
  ['lara', 'Lara', '#d99872', '#5e5db5'],
  ['miguel', 'Miguel', '#a86643', '#2e75a0'],
  ['nina', 'Nina', '#f1c8a8', '#6f9c3a'],
  ['otavio', 'Otávio', '#81503a', '#8c6b49'],
  ['paula', 'Paula', '#c98963', '#9f4a72'],
  ['tiago', 'Tiago', '#70412d', '#4e6684'],
].map(([id, nome, pele, roupa]) => ({
  id,
  nome,
  tipo: 'humano',
  icone: 'humano',
  pele,
  roupa,
  altura: 1,
  porte: 'medio',
  sentimento: '',
}));

const animals = [
  ['cachorro', 'Cachorro', '#a47148', '🐶'],
  ['gato', 'Gato', '#6c757d', '🐱'],
  ['passaro', 'Pássaro', '#3f82b8', '🕊️'],
  ['cavalo', 'Cavalo', '#7f4f24', '🐴'],
].map(([id, nome, cor, icone]) => ({
  id,
  nome,
  tipo: 'animal',
  icone,
  pele: cor,
  roupa: cor,
  altura: 1,
  porte: 'medio',
  sentimento: '',
}));

const structures = [
  ['casa', 'Casa / Lar', '#b5651d', '🏠'],
  ['arvore', 'Árvore / Raízes', '#2d6a4f', '🌳'],
  ['carro', 'Carro / Caminho', '#375a9e', '🚗'],
  ['igreja', 'Fé / Altar', '#8c6b49', '⛪'],
  ['ponte', 'Ponte / Vínculo', '#6c584c', '🌉'],
].map(([id, nome, cor, icone]) => ({
  id,
  nome,
  tipo: 'estrutura',
  icone,
  pele: cor,
  roupa: cor,
  altura: 1,
  porte: 'medio',
  sentimento: '',
}));

export const characterCatalog = [...people, ...animals, ...structures];