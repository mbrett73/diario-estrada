# Diário de Estrada: como colocar no seu Android

O app precisa estar num endereço **https** para o celular liberar o GPS e a câmera.
O GitHub Pages hospeda de graça. Você faz isso uma vez só, uns 10 minutos.

## 1. Criar a conta no GitHub (grátis)
1. Acesse **github.com** e toque em **Sign up**.
2. Escolha um nome de usuário. Ele vai aparecer no endereço do app, por exemplo `seunome.github.io`.

## 2. Criar o repositório
1. Já logado, toque em **+** (canto superior direito) → **New repository**.
2. Em *Repository name* escreva: `diario-estrada`
3. Marque **Public** (exigido no plano grátis do GitHub Pages; só o código fica público, **seus dados e fotos nunca saem do celular**).
4. Toque em **Create repository**.

## 3. Enviar os arquivos (no computador)
1. Na página do repositório, clique em **uploading an existing file**.
2. Abra a pasta `motoviagem` e **arraste todo o conteúdo dela** (não a pasta em si) para a página:
   `index.html`, `app.js`, `sw.js`, `manifest.webmanifest` e as pastas `icons` e `lib`.
3. Clique em **Commit changes**.

> Confira se `index.html` aparece na raiz do repositório e as pastas `icons/` e `lib/` aparecem com os arquivos dentro.

## 4. Ligar o GitHub Pages
1. No repositório: **Settings** → **Pages** (menu lateral).
2. Em *Source* escolha **Deploy from a branch**.
3. Em *Branch* escolha **main** e a pasta **/ (root)** → **Save**.
4. Espere 1 a 2 minutos e recarregue a página. Vai aparecer o endereço, algo como
   `https://seunome.github.io/diario-estrada/`

## 5. Instalar no celular
1. No Android, abra esse endereço no **Chrome**.
2. Toque nos **três pontinhos** → **Adicionar à tela inicial** (ou **Instalar app**).
3. Abra pelo ícone verde. Quando pedir, **permita localização e câmera**.

Pronto. O app funciona offline depois da primeira abertura.

---

## Como usar na estrada

- **Viagem**: crie a viagem, adicione as paradas na ordem e informe os km de cada trecho. Com a moto cadastrada (tanque + consumo), o app calcula litros, custo de combustível e avisa trechos que passam de 80% da autonomia.
- **Paradas**: toque numa parada do roteiro para abrir a tela dela, com hotel e custo da hospedagem, gastos da parada e fotos da parada. Em **Editar**, informe o hotel e o custo: ele entra nos gastos da viagem (categoria Hospedagem) e no total da parada. Os botões **Câmera** e **Galeria** da parada guardam as fotos direto nela.
- **Gastos**: toque em **Gasto**. Escolha a **Parada** para o valor contar no total dela. Em *Combustível*, informe também **litros** e **odômetro**: é assim que o app calcula o consumo real (km/l). Dica: encha o tanque toda vez.
- **Mapa**:
  - **Foto**: abre a câmera e grava o ponto do GPS na hora.
  - **Da galeria → Escolher o ponto no trajeto**: escolha uma ou mais fotos e toque no mapa onde cada uma deve aparecer. O toque “gruda” na linha do trajeto mais próxima. Para mudar depois, abra a foto → **Mudar ponto no trajeto**.
  - **Da galeria → Usar o local gravado na foto**: usa a localização que a câmera gravou. Se a foto não tiver localização, toque em **“sem local · posicionar”** e toque no mapa.
  - **Botão redondo de baixo (●)**: grava o trajeto. **Deixe o app aberto na aba Mapa com a tela ligada** (pode baixar o brilho; use um suporte com carregador). Com a tela apagada, o navegador pausa o GPS.
  - Para as fotos da galeria terem local, ative **Câmera → Configurações → Tags de localização** no seu Android.
- **Moto**: odômetro, consumo médio, autonomia, aviso de troca de óleo e histórico de manutenção.

## Backup (importante)
Tudo fica guardado **só no seu celular**. Pelo menu **☰**:
- **Enviar backup** → mande para o Google Drive ou para você mesmo no WhatsApp/e-mail.
- **Restaurar backup** → em outro celular, ou depois de limpar o navegador.
- **Exportar gastos (CSV)** → abre no Excel ou no Google Planilhas.

Atenção: limpar os dados do Chrome ou desinstalar o app apaga tudo. Faça backup ao fim de cada viagem.

## Versões e atualizações
- A versão instalada aparece no menu **☰**, no fim: **“Versão 1.2 · o que mudou”**. Toque para ver o histórico.
- Para publicar uma versão nova: envie os arquivos de novo para o repositório (*Add file → Upload files*, arraste o conteúdo de `motoviagem`). Arquivos com o mesmo nome são substituídos; não precisa apagar nada.
- No celular, com internet, o app baixa a versão nova sozinho e mostra **“Nova versão disponível · Atualizar”**. Toque em **Atualizar**. Seus dados não são afetados.
- Se o aviso não aparecer, abra o menu **☰ → Versão → Procurar atualização**.
- Se estiver gravando o trajeto, a gravação para ao atualizar. Prefira atualizar parado.
