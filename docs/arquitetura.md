# Arquitetura e banco de dados

## Estrutura atual

- `src/domain/` contém o catálogo e regras puras, como os limites do círculo.
- `src/application/` coordena inclusão, edição, remoção, movimento, retornos e histórico.
- `src/infrastructure/supabase-repository.js` integra a aplicação ao Supabase: autenticação da administradora, clientes, sessões e upload de mídia.
- `src/ui/` transforma os dados em apresentação HTML; `src/main.js` conecta a interface aos casos de uso.

`SessionService` recebe um repositório, mantendo os casos de uso independentes do fornecedor de persistência. O repositório Supabase carrega os dados para uma sessão em memória e persiste o estado da sessão como JSON. O ponto de entrada atual instancia `SupabaseSessionRepository`.

Os princípios SOLID aparecem de forma proporcional ao escopo:

1. **Responsabilidade única (SRP):** catálogo, regras, casos de uso, persistência e apresentação ficam em módulos distintos.
2. **Aberto/fechado (OCP):** outra implementação de repositório pode ser adicionada sem concentrar a lógica de negócio na interface.
3. **Substituição de Liskov (LSP):** implementações que respeitem as operações usadas pelo serviço podem substituí-lo, observando o comportamento síncrono de `load`, `save` e `clear`.
4. **Segregação de interfaces (ISP):** a persistência expõe operações pequenas para o caso de uso.
5. **Inversão de dependência (DIP):** `SessionService` recebe o repositório por injeção; `src/main.js` escolhe o Supabase.

## Modelo esperado no Supabase

O código atual depende destas tabelas e colunas:

### `clientes`

- `id`: identificador do cliente, retornado após criação e usado nas sessões.
- `nome`: nome pesquisado sem diferenciar maiúsculas/minúsculas.
- `telefone`: telefone opcional na busca e no cadastro.
- `email`: e-mail opcional.
- `observacoes`: texto da ficha de acolhimento ou anotações.
- `criado_em`: data usada para ordenar a lista de clientes.

### `sessoes`

- `cliente_id`: referência ao cliente; precisa ter restrição `UNIQUE`, pois o repositório faz `upsert` por este campo.
- `dados`: objeto JSON/JSONB contendo os arrays `personagens`, `historico` e `retornos`.
- `atualizado_em`: data atualizada a cada gravação.

O repositório também espera um bucket de Supabase Storage chamado `retornos`, para anexos de áudio e vídeo. Atualmente os arquivos são lidos através de URLs públicas. A definição implantada das tabelas, constraints, bucket e políticas RLS não está incluída no repositório; confirme esses itens diretamente no painel do projeto antes de usar.

## Fluxos atuais e limites de acesso

- **Cliente:** fornece nome e telefone; esse par é usado para localizar ou criar um registro, sem autenticar uma conta individual.
- **Administradora:** autentica por e-mail e senha com Supabase Auth; a interface carrega a lista de clientes e permite escolher qual sessão visualizar.
- **Sessão:** personagens, posições, histórico e retornos são salvos no campo JSON `sessoes.dados`.
- **Mídia:** a administradora pode enviar áudio ou vídeo para o bucket `retornos`; a sessão guarda as URLs para exibição.

Esses fluxos descrevem o comportamento da interface, não constituem autorização segura por si só. As políticas de leitura e gravação do banco e do Storage devem validar o usuário e o acesso à sessão. O acesso do cliente baseado em nome/telefone não comprova identidade, e URLs públicas podem expor arquivos.

## Requisitos para produção

1. Exigir autenticação adequada para clientes e administradora; não usar nome/telefone como credencial.
2. Aplicar e testar RLS em todas as tabelas e políticas do Storage, limitando cada usuário às sessões autorizadas.
3. Preferir anexos privados e URLs assinadas com validade limitada em vez de URLs públicas.
4. Validar autorização no servidor; nunca confiar apenas no estado enviado pelo navegador.
5. Avaliar se a sessão deve ser normalizada em tabelas, com relações e histórico transacional, em vez de armazenar todo o estado em um único JSON.
6. Definir consentimento, retenção e exclusão com orientação jurídica e profissional adequada; proteger dados sensíveis e configurar backups e logs de acesso.
7. Testar permissões, auditoria, recuperação de falhas de persistência e privacidade antes de atender clientes.
