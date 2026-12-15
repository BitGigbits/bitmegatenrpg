# Publicar o COMP na internet (GitHub Pages) e ligar ao Google Sites

O site é atualizado sozinho: cada vez que você roda `node tools/publicar.mjs`, o GitHub compila, roda todos os testes e publica em cerca de 1 minuto. Se algum teste falhar, nada é publicado e o site continua na versão anterior.

## Uma vez só

1. **Crie uma conta no GitHub:** https://github.com/signup.
2. **Crie o repositório:** botão **New** (ou https://github.com/new).
   - Nome: por exemplo `megaten-comp`.
   - Marque **Public**: no plano grátis, o GitHub Pages só funciona com repositório público.
   - **Não** marque "Add a README".
3. **Ligue o Pages:** no repositório, vá em **Settings → Pages → Build and deployment → Source** e escolha **GitHub Actions**.
4. **Ligue este projeto ao repositório:** copie o endereço que o GitHub mostra (`https://github.com/SEU-USUARIO/megaten-comp.git`) e rode na pasta MegaTen:
   ```
   git remote add origin https://github.com/SEU-USUARIO/megaten-comp.git
   ```
   Se preferir, mande o endereço para o Claude que ele faz isso.
5. **Troque a senha do mestre:** o site é público, e o botão de dados do site recusa a senha padrão. Use uma frase longa em **ÁREA DO MESTRE → SENHA E DADOS**.

## Toda vez que quiser atualizar o site

- **Mudou dados** (livro, compêndio, preços, fusão):
  1. No app, em modo mestre, vá em **ÁREA DO MESTRE → SENHA E DADOS → SITE (GITHUB PAGES) → BAIXAR DADOS DO SITE**. O arquivo `site-pacote.json` vai para Downloads.
  2. Rode `node tools/publicar.mjs`. Ele pega o arquivo mais novo da pasta Downloads.
- **Só mudou o programa:** rode `node tools/publicar.mjs --so-codigo`.

Na primeira vez que você enviar, abre uma janela do navegador para entrar na sua conta do GitHub. Depois, ele lembra.

O endereço do site fica assim: `https://SEU-USUARIO.github.io/megaten-comp/`. O andamento da publicação aparece na aba **Actions** do repositório.

## No Google Sites

Recomendado: em **Inserir → Botão**, escreva "Abrir o COMP" e coloque o link do site.

Também dá para usar **Incorporar → Por URL**, mas dentro da moldura do Sites o app fica apertado. Além disso, alguns navegadores (Brave, Safari) podem impedir que as fichas sejam salvas ali dentro.

## O que fica público e o que não

- **Vai para o site:** o programa, o livro e o banco editados, o compêndio (com imagens e preços), a tabela de fusão, as receitas e o código de verificação da senha do mestre (não a senha em si).
- **Nunca vai:** as fichas. Cada jogador guarda as dele no próprio navegador ou celular.
- **Jogador que já usava o arquivo HTML:** os dados não passam sozinhos para o site. No arquivo antigo, ele vai em **MENU → BACKUP RÁPIDO → FICHAS → TODAS**; no site, em **CARREGAR ARQUIVO**.
