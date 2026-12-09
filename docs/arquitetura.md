# Arquitetura sugerida para produção

## Estrutura atual do protótipo

O código do protótipo está separado por responsabilidade:

- `src/domain/` contém o catálogo e regras puras, como os limites do círculo.
- `src/application/` coordena inclusão, edição, remoção, movimento e histórico.
- `src/infrastructure/` implementa o armazenamento local usado pela aplicação.
- `src/ui/` transforma os dados em apresentação HTML; `src/main.js` conecta a interface aos casos de uso.

Os cinco princípios SOLID aparecem nesta estrutura de forma proporcional ao escopo:

1. **Responsabilidade única (SRP):** catálogo, regras, casos de uso, persistência e apresentação ficam em módulos distintos.
2. **Aberto/fechado (OCP):** uma nova forma de persistência pode ser adicionada como outro repositório, sem alterar os casos de uso da sessão.
3. **Substituição de Liskov (LSP):** qualquer repositório que cumpra o contrato `load`, `save` e `clear` pode substituir o armazenamento local mantendo o comportamento esperado.
4. **Segregação de interfaces (ISP):** o contrato do repositório é pequeno e contém somente as operações de persistência usadas pela aplicação.
5. **Inversão de dependência (DIP):** `SessionService` recebe um repositório por injeção; somente o ponto de entrada escolhe `LocalSessionRepository`.

O protótipo continua sendo uma demonstração local, não uma arquitetura de produção.

## Papéis

- **Cliente:** cria conta, entra, escolhe e personaliza personagens da própria sessão; vê o último estado liberado.
- **Administradora:** acessa somente sessões atribuídas a ela; reposiciona personagens e registra movimentos do atendimento.
- **Administradora principal:** opcionalmente gerencia biblioteca, agenda e permissões.

## Dados mínimos

`usuarios`: id, nome, email, senha protegida pelo provedor de identidade, papel, criadoEm.

`sessoes`: id, clienteId, administradoraId, status, criadoEm, atualizadoEm.

`personagensDaSessao`: id, sessaoId, modeloId, nomeExibicao, personalizacao JSON, posicaoX, posicaoY, rotacao, escala, atualizadoEm.

`movimentos`: id, personagemDaSessaoId, sessaoId, autorId, papelDoAutor, tipo, estadoAnterior JSON, estadoNovo JSON, criadoEm.

## Regras essenciais

1. Nunca confiar apenas no navegador para identificar cliente ou administradora.
2. No servidor, validar se a pessoa tem acesso à sessão antes de ler ou alterar dados.
3. Salvar cada movimento como evento e atualizar a posição atual na mesma operação.
4. Limitar as coordenadas ao círculo e registrar data, autor e estado anterior/novo.
5. Tratar conteúdo e dados de atendimento como sensíveis: usar HTTPS, logs de acesso, backups e política LGPD.
6. Definir previamente, com orientação jurídica e profissional adequada, consentimento, retenção e exclusão de dados.

## Caminho de implementação

1. Backend com autenticação e banco de dados.
2. API de sessão, personagens e movimentos com regras por papel.
3. Tela web com Three.js/React Three Fiber para carregar os arquivos GLB.
4. Registro transacional de movimento e, se necessário, atualização em tempo real.
5. Testes de permissões, auditoria e revisão de privacidade antes do uso com clientes.
