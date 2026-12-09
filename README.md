# Espaço Sistêmico — Liane Amaral

Aplicação web de apoio visual a atendimentos familiares. A família organiza pessoas, animais e elementos em um círculo; a administradora acompanha a sessão e pode enviar orientações por texto, áudio ou vídeo.

## Executar localmente

A aplicação usa módulos JavaScript nativos e precisa ser servida por HTTP. No VS Code, use a extensão **Live Server** e escolha **Open with Live Server** no `index.html`.

Para executar os testes, use Node.js 18 ou superior:

```bash
npm test
```

## Funcionalidades

- Criação de conta de cliente com e-mail e senha, ficha de acolhimento e acesso posterior com essas credenciais.
- Login da administradora via Supabase Auth e seleção de clientes cadastrados.
- Cadastro manual de clientes pela administradora, com telefone, e-mail e anotações iniciais.
- Biblioteca de personagens, personalização de nome, cores, porte, tamanho e sentimento.
- Posicionamento dos elementos por arrastar e soltar, limitado ao círculo.
- Histórico de alterações e movimentos da sessão.
- Envio de retornos da administradora por texto, áudio gravado/enviado ou vídeo.
- Persistência de clientes e sessões no Supabase; arquivos de áudio e vídeo no Supabase Storage.

## Banco de dados e Supabase

A aplicação se conecta ao Supabase pelo cliente JavaScript. O repositório espera que o projeto tenha as seguintes tabelas e campos:

| Tabela | Campos usados pela aplicação | Observações |
| --- | --- | --- |
| `clientes` | `id`, `auth_user_id`, `nome`, `telefone`, `email`, `observacoes`, `criado_em` | `auth_user_id` associa a ficha à conta em Supabase Auth e deve ser único; pode ficar nulo para clientes cadastrados manualmente pela administradora. `criado_em` ordena a lista. |
| `sessoes` | `cliente_id`, `dados`, `atualizado_em` | Deve haver uma restrição `UNIQUE` em `cliente_id`, usada pelo `upsert`. `dados` é JSON/JSONB com `personagens`, `historico` e `retornos`. |

No cadastro próprio, a aplicação cria uma conta no Supabase Auth e grava o ID retornado em `clientes.auth_user_id`, junto aos dados pessoais e às respostas da ficha em `clientes.observacoes`. No acesso seguinte, autentica por e-mail e senha e busca a ficha pelo ID autenticado. A administradora também pode cadastrar clientes manualmente; esse fluxo cria apenas o registro em `clientes`, sem conta de autenticação associada. Os movimentos, personagens e retornos são persistidos dentro do JSON `sessoes.dados`.

O login da administradora usa **Supabase Auth**. Os anexos são enviados ao bucket de Storage `retornos`; a implementação atual gera URLs públicas para reprodução. A estrutura exata do banco e as políticas RLS do projeto Supabase hospedado não são versionadas neste repositório. Verifique as tabelas, a restrição única, o bucket e as permissões no painel Supabase antes de executar a aplicação.

Se a confirmação de e-mail estiver habilitada no Supabase Auth, confirme a conta antes de tentar entrar. O fluxo atual não associa automaticamente uma conta criada pelo próprio cliente a um cadastro manual feito anteriormente pela administradora.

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

O Supabase Auth autentica clientes e administradora, mas isso não configura, por si só, a autorização de acesso aos dados. A chave pública do cliente não substitui políticas RLS: configure e teste as permissões para que clientes só acessem a própria ficha e sessão, e a administradora acesse somente os dados autorizados. Os arquivos estão configurados para URLs públicas no código atual.

Antes de usar com atendimentos reais, proteja os dados sensíveis da ficha, restrinja o acesso às sessões e aos arquivos, revise a autenticação e autorização no servidor, defina retenção/exclusão e valide os requisitos de privacidade e LGPD. Nunca coloque uma chave `service_role` no código do navegador.

Veja [docs/arquitetura.md](docs/arquitetura.md) para o modelo de dados atual e os próximos passos de segurança e evolução.
