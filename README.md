# Espaço Sistêmico — Liane Amaral

Aplicação web de apoio visual a atendimentos familiares. A família organiza pessoas, animais e elementos em um círculo; a administradora acompanha a sessão e pode enviar orientações por texto, áudio ou vídeo.

## Executar localmente

A aplicação usa módulos JavaScript nativos e precisa ser servida por HTTP. No VS Code, use a extensão **Live Server** e escolha **Open with Live Server** no `index.html`.

Para executar os testes, use Node.js 18 ou superior:

```bash
npm test
```

## Funcionalidades

- Cadastro de cliente com ficha de acolhimento familiar e emocional.
- Acesso à sessão do cliente a partir do nome e, quando informado, telefone.
- Login da administradora via Supabase Auth e seleção de clientes cadastrados.
- Biblioteca de personagens, personalização de nome, cores, porte, tamanho e sentimento.
- Posicionamento dos elementos por arrastar e soltar, limitado ao círculo.
- Histórico de alterações e movimentos da sessão.
- Envio de retornos da administradora por texto, áudio gravado/enviado ou vídeo.
- Persistência de clientes e sessões no Supabase; arquivos de áudio e vídeo no Supabase Storage.

## Banco de dados e Supabase

A aplicação se conecta ao Supabase pelo cliente JavaScript. O repositório espera que o projeto tenha as seguintes tabelas e campos:

| Tabela | Campos usados pela aplicação | Observações |
| --- | --- | --- |
| `clientes` | `id`, `nome`, `telefone`, `email`, `observacoes`, `criado_em` | `id` identifica o cliente; `criado_em` ordena a lista da administradora. |
| `sessoes` | `cliente_id`, `dados`, `atualizado_em` | Deve haver uma restrição `UNIQUE` em `cliente_id`, usada pelo `upsert`. `dados` é JSON/JSONB com `personagens`, `historico` e `retornos`. |

O fluxo de cadastro procura um cliente por nome (sem diferenciar maiúsculas/minúsculas) e, se fornecido, telefone. Para um novo cliente, grava os dados pessoais e as respostas da ficha em `clientes.observacoes`, cria uma sessão vazia e a salva em `sessoes`. Os movimentos e personagens são persistidos dentro do JSON `sessoes.dados`. Os retornos incluem texto e/ou URLs de áudio e vídeo.

O login da administradora usa **Supabase Auth**. Os anexos são enviados ao bucket de Storage `retornos`; a implementação atual gera URLs públicas para reprodução. A estrutura exata do banco e as políticas RLS do projeto Supabase hospedado não são versionadas neste repositório. Verifique as tabelas, a restrição única, o bucket e as permissões no painel Supabase antes de executar a aplicação.

## Organização do código

- `src/domain/`: catálogo e regras independentes de interface e armazenamento.
- `src/application/`: casos de uso da sessão e registro do histórico.
- `src/infrastructure/`: integração com Supabase para clientes, sessões e mídia.
- `src/ui/`: apresentação e templates HTML.
- `styles/`: estilos da aplicação.
- `tests/`: testes das regras da sessão.
- `assets/`: identidade visual e arquivos de personagens.
- `docs/`: arquitetura, modelo de dados e recomendações para produção.

## Segurança e limites

O Supabase já está integrado, mas isso não significa que o fluxo esteja pronto para guardar dados reais com segurança. O acesso do cliente é identificado por nome e telefone, não por uma conta autenticada; a chave pública do cliente não substitui regras de acesso. As operações e o Storage precisam de políticas RLS/permissões adequadas, e os arquivos estão configurados para URLs públicas no código atual.

Antes de usar com atendimentos reais, proteja os dados sensíveis da ficha, restrinja o acesso às sessões e aos arquivos, revise a autenticação e autorização no servidor, defina retenção/exclusão e valide os requisitos de privacidade e LGPD. Nunca coloque uma chave `service_role` no código do navegador.

Veja [docs/arquitetura.md](docs/arquitetura.md) para o modelo de dados atual e os próximos passos de segurança e evolução.
