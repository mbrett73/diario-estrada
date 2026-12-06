# Diário de Aventuras - Moto: como colocar no seu Android

(Até a versão 1.4 o app se chamava Diário de Estrada. É o mesmo app: a versão nova instala por cima e mantém os dados.)

Há duas formas de usar o app. Escolha uma e fique nela, porque os dados de uma não aparecem na outra (dá para passar de uma para a outra pelo backup).

| | App Android (APK) | App pelo navegador (GitHub Pages) |
|---|---|---|
| Grava o trajeto com a tela desligada | Sim | Não |
| Alarmes de manutenção com o app fechado | Sim | Não (só aviso dentro do app) |
| Como instala | Arquivo `DiarioDeAventuras-x.y.apk` copiado para o celular | Endereço aberto no Chrome |
| Como atualiza | Instalar o APK novo por cima | Aviso “Nova versão disponível” |

## App Android (APK)

### Instalar
1. Passe o arquivo `DiarioDeAventuras-1.9.apk` (pasta `Apps`) para o celular: pelo Google Drive, por cabo USB ou mandando para você mesmo no WhatsApp.
2. No celular, toque no arquivo. O Android vai pedir para **permitir instalar apps desta fonte** (Drive, Arquivos ou WhatsApp): permita e volte.
3. Se o Play Protect avisar que não conhece o app, toque em **Instalar mesmo assim**. É o esperado para apps que não vêm da Play Store.
4. Abra o **Diário de Aventuras - Moto** pelo ícone do capacete laranja.

### Trazer os dados do app antigo (navegador)
1. No app antigo: menu **☰ → Enviar backup** e salve no Google Drive.
2. No app novo: menu **☰ → Restaurar backup** e escolha esse arquivo.
3. Confira se está tudo lá e só então remova o app antigo da tela inicial.

### Tela inicial
A aba **Viagens** mostra suas viagens da mais nova para a mais antiga, com data, dias, km, gasto e fotos. Toque numa viagem para abri-la; **‹ Viagens** volta para a lista. O botão redondo **+** embaixo à direita oferece:
- **Iniciar viagem agora**: cria a viagem com a data de hoje, começa a gravar e abre o painel.
- **Planejar viagem**: monta antes o roteiro, as datas, os hotéis e o orçamento.

### Painel (celular no suporte da moto)
Aba **Painel** → **Iniciar pilotagem**. Mostra em letras grandes a velocidade e a distância, e também o tempo, a velocidade máxima, a média em movimento, a inclinação nas curvas (com a máxima para cada lado), o tanque restante, a altitude, **quanto falta até a próxima parada** (ou até o destino final, se não houver paradas no meio) e o andamento da viagem.
- A distância que falta usa o **km do trecho** de cada parada, menos o que você já rodou na viagem. Preencha o km do trecho das paradas para ela aparecer.
- A tela fica ligada enquanto o painel estiver aberto. Trocar de aba ou apagar a tela não para a gravação.
- **Encerrar pilotagem** guarda o resumo (km, tempo, máxima, média, inclinação) na viagem, na seção **Pilotagens**.
- A inclinação é estimada pelo giroscópio e pelo GPS: numa curva feita de forma constante, ela fica perto da real. Não precisa calibrar, e funciona com o celular em pé ou deitado no suporte.
- O tanque restante usa o último abastecimento lançado com odômetro e o consumo médio da moto.
- Durante a gravação, o **odômetro da moto avança sozinho** com o GPS. Corrija em **Moto → Atualizar km** quando quiser.

### Manutenção com alarmes
Aba **Moto → Plano de manutenção**. Toque em **Usar plano sugerido** ou adicione itens próprios (inclusive Seguro, Licenciamento etc.). Cada item tem:
- intervalo em **km** e/ou em **meses** (vale o que chegar primeiro);
- a **última vez** (km e data);
- com quanto de antecedência **avisar** (km e dias).

O app mostra quanto falta, pinta de amarelo quando está perto e de vermelho quando vence. O celular avisa com notificação:
- **por data**: no dia do aviso e no dia do vencimento, às 9h, mesmo com o app fechado;
- **por km**: quando o odômetro chega perto ou passa, seja pela gravação do trajeto, por um abastecimento ou por Atualizar km.

Ao fazer o serviço, abra o item → **Registrar serviço feito**. O item recomeça a contar.

### Gravar o trajeto com a tela desligada
1. Aba **Painel → Iniciar pilotagem**, ou aba **Mapa** → botão redondo **●**.
2. Na primeira vez o Android pede **localização** (escolha **Durante o uso do app** e **Precisa**) e **notificações** (permita: é o aviso fixo que mantém a gravação viva).
3. Pode apagar a tela ou abrir outro app. Enquanto grava, fica o aviso **“Gravando o trajeto”** na barra de notificações.
4. Para parar: abra o app e toque no botão **■**.

Cuidados:
- **Não feche o app pela lista de apps recentes** (arrastar para fora) durante a gravação: isso para o registro.
- Se a gravação parar sozinha depois de um tempo, o celular está economizando bateria: **Configurações → Apps → Diário de Aventuras - Moto → Bateria → Sem restrições**. Em Xiaomi, Samsung e Motorola isso costuma ser necessário.

### Atualizar
A cada versão nova é gerado um APK novo na pasta `Apps`. Instale por cima do atual; **seus dados continuam**. Não desinstale antes: desinstalar apaga os dados.

### Gerar o APK no PC
Na pasta `Apps`, clique com o botão direito em `gerar-apk.ps1` → **Executar com o PowerShell**. O arquivo `DiarioDeAventuras-x.y.apk` aparece na mesma pasta. O projeto Android e a **chave de assinatura** ficam em `C:\Users\mbret\DiarioEstradaAndroid`. Guarde uma cópia de `diario-estrada.keystore` e `keystore.properties`: sem eles não dá para gerar atualizações que instalem por cima.

---

# App pelo navegador (GitHub Pages)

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
3. Abra pelo ícone do capacete laranja. Quando pedir, **permita localização e câmera**.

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
  - **Botão redondo de baixo (●)**: grava o trajeto. **Deixe o app aberto na aba Mapa com a tela ligada** (pode baixar o brilho; use um suporte com carregador). Com a tela apagada, o navegador pausa o GPS. No **app Android (APK)** isso não é preciso: a gravação segue com a tela desligada.
  - Para as fotos da galeria terem local, ative **Câmera → Configurações → Tags de localização** no seu Android.
- **Moto**: odômetro, consumo médio, autonomia, aviso de troca de óleo e histórico de manutenção.

## Backup (importante)
Tudo fica guardado **só no seu celular**. Pelo menu **☰**:
- **Enviar backup** → mande para o Google Drive ou para você mesmo no WhatsApp/e-mail.
- **Restaurar backup** → em outro celular, ou depois de limpar o navegador.
- **Exportar gastos (CSV)** → abre no Excel ou no Google Planilhas.

Atenção: limpar os dados do Chrome ou desinstalar o app apaga tudo. Faça backup ao fim de cada viagem.

## Versões e atualizações
- A versão instalada aparece no menu **☰**, no fim: **“Versão 1.9 · o que mudou”**. Toque para ver o histórico.
- Para publicar uma versão nova: envie os arquivos de novo para o repositório (*Add file → Upload files*, arraste o conteúdo de `motoviagem`). Arquivos com o mesmo nome são substituídos; não precisa apagar nada.
- No celular, com internet, o app baixa a versão nova sozinho e mostra **“Nova versão disponível · Atualizar”**. Toque em **Atualizar**. Seus dados não são afetados.
- Se o aviso não aparecer, abra o menu **☰ → Versão → Procurar atualização**.
- Se estiver gravando o trajeto, a gravação para ao atualizar. Prefira atualizar parado.
