# Espaço Sistêmico — Liane Amaral

Protótipo navegável da estrutura inicial de uma plataforma de atendimento familiar com personagens em círculo. A linguagem visual foi criada a partir da marca fornecida de **Liane Amaral — Bióloga Sistêmica, A Serviço da Vida**, preservando um tom acolhedor, cristão e respeitoso.

## Executar localmente

Como a aplicação usa módulos JavaScript nativos, sirva a pasta por HTTP em vez de abrir o HTML diretamente. No VS Code, instale/ative a extensão **Live Server** e escolha **Open with Live Server** no `index.html`.

Para executar os testes, use Node.js 18 ou superior:

```bash
npm test
```

## Organização do código

- `src/domain/`: catálogo e regras independentes de interface e armazenamento.
- `src/application/`: casos de uso da sessão e registro do histórico.
- `src/infrastructure/`: persistência local no navegador.
- `src/ui/`: apresentação e templates HTML.
- `styles/`: estilos da aplicação.
- `tests/`: testes das regras da sessão.
- `assets/`: identidade visual e arquivos de personagens.
- `docs/`: documentação técnica e recomendações para produção.

## O que o protótipo demonstra

- entrada demonstrativa como cliente ou administradora;
- biblioteca com 20 personagens iniciais;
- adição, personalização e remoção de personagens pela cliente;
- posicionamento dentro de um círculo, por arrastar e soltar;
- acesso da administradora à mesma sessão demonstrativa;
- registro local de cada inclusão, personalização e movimento;
- retorno da cliente à última posição salva na demonstração.

Os dados são guardados apenas no navegador, usando `localStorage`. Assim, cliente e administradora devem usar o mesmo navegador/dispositivo para ver a mesma sessão neste protótipo.

## Limites importantes

Esta é uma estrutura de interface e fluxo; não há autenticação segura, cadastro real, banco de dados, permissões reais, atendimento por vídeo, sincronização entre dispositivos ou proteção de dados. Antes de usar com atendimentos reais, o projeto precisa de backend, banco de dados, política de privacidade/LGPD, controle de acesso por papel e revisão profissional de segurança.

## Próximos passos técnicos

Veja [docs/arquitetura.md](docs/arquitetura.md) para os limites da arquitetura atual e as recomendações de evolução. Os modelos 3D da biblioteca podem ser copiados para `assets/personagens/` e carregados por uma biblioteca WebGL, como Three.js, na próxima fase.
