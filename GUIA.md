# Gira Disco

[Jogar no GitHub Pages](https://icazevedo-private.github.io/gira-disco/)

Jogo de linha do tempo da música brasileira para uma a seis pessoas ou equipes. **Só cartas** também funciona com uma linha do tempo na mesa.

## Primeira vez no iPhone

1. Abra [Gira Disco](https://icazevedo-private.github.io/gira-disco/) no Safari. Em **Compartilhar → Adicionar à Tela de Início**, mantenha **Abrir como App da Web** ativado. Abra pelo ícone do jogo.
2. [Baixe o atalho](https://icazevedo-private.github.io/gira-disco/Gira%20Disco%2030s.shortcut), abra em **Arquivos → Downloads** e adicione **Gira Disco 30s** sem renomear. Se o nome terminar em `.html`, [baixe o ZIP](https://icazevedo-private.github.io/gira-disco/Gira-Disco-30s.zip) e toque nele em **Arquivos** para extrair o atalho.
3. Toque em **Ver código no Atalhos**. Memorize os quatro dígitos e permita abrir o Gira Disco. Digite o código no jogo e toque em **Ativar e jogar**.

Cada iPhone precisa dessa configuração. O código exibido pelo atalho sem entrada serve para orientar a instalação. Fica salvo localmente que a etapa foi concluída. O site não consegue consultar os atalhos instalados. Em Android, iPad e computador, jogue diretamente pelo navegador.

Com o link da faixa, o atalho assinado via Shortcuty abre o player, aguarda 30 segundos, envia **Pausar** à mídia ativa e chama `webapp://icazevedo-private.github.io/gira-disco/`. Permissões, anúncios e carregamento podem encurtar o trecho ouvido. Se o iOS não retornar sozinho, use o ícone na Tela de Início. Mesmo se o processo for recarregado em até cinco minutos, o jogo tenta restaurar a carta ou a leitura do DJ sem iniciar a música de novo.

Em outros aparelhos, a pausa em apps externos é manual. O jogo pode abrir sem internet após o primeiro carregamento completo. O streaming e a instalação do atalho precisam de conexão.

## Configurações

**Nova partida** e **Só cartas** começam com os últimos ajustes salvos neste navegador. Se já houver uma partida salva, confirme antes de substituí-la ou escolha **Continuar** para retomá-la.

Use a engrenagem no cabeçalho para mudar o player ou o gesto a qualquer momento. A carta, o trecho sorteado e a posição selecionada ficam como estavam. Em **Partida e baralho**, escolha quantas pessoas ou equipes vão jogar, a meta, o baralho e a década. Essas escolhas valem para a próxima partida. **Só cartas** usa apenas o baralho e a década.

## Como ouvir

**Virar para abrir** vem ligado em Nova partida e Só cartas. Selecione o player preferido e permita o acesso ao movimento ao começar, se solicitado. A preferência fica salva no navegador. Quando surgir uma carta, mantenha a tela ligada, olhe para ela e vire o celular com a tela para baixo por cerca de meio segundo. Se o navegador pedir outra interação ou o sensor estiver indisponível, toque no botão da faixa.

Cada carta recebe um início aleatório, mantido ao retomar. O jogo tenta abrir a faixa uma vez por carta. Para repetir, toque no botão do player. Se faltar um link para o serviço escolhido, a carta mostra a alternativa disponível. A preferência do modo DJ é independente.

- O ponto sorteado vale para YouTube Music e YouTube. Os links do acervo abrem as faixas desde o começo.
- **QR do DJ** permite que outra pessoa use a câmera comum de um segundo celular. O DJ inicia a música e mantém a tela do player fora da vista dos jogadores. Toque em **Marcar 15 s** na tela do QR quando o áudio começar. O jogo dá um aviso para o DJ pausar. Mantenha o jogo visível durante a contagem.
- **Acervo → Vincular áudios** permite escolher arquivos locais identificados por artista e música. Confira as associações antes de salvar. Para selecionar um arquivo por vez, abra a carta no acervo. Para usar os arquivos em uma nova partida, selecione o baralho **Meus áudios**. Vire a tela para baixo ou toque em **Ouvir agora**. O jogo toca 15 segundos do arquivo ou o conteúdo disponível se ele for mais curto.

## Acervo e datas

As 323 cartas de estúdio vão de 1917 a 2026. A seleção inicial, também com 323 cartas, contém a gravação original de DVD de Baby Me Atende no lugar de A Queda. As duas são de 2021. As cartas mantêm seus identificadores para preservar partidas e áudios salvos.

Cada carta traz título, intérprete, ano atribuído à gravação, edição digital, ISRC da referência na Deezer, ID da faixa de cada serviço e duração no YouTube Music. A verificação usou metadados de músicas e de álbuns, sem auditoria por audição. Coletâneas e remasterizações podem exibir uma data diferente da gravação. Disponibilidade e reprodução automática dependem do serviço, da região e do dispositivo.

A distribuição de referência foi calculada a partir dos anos de uma [lista independente da edição brasileira](https://hitify.app/en/hitster-editions/original-brazil). As quatro cartas anteriores a 1950 foram agrupadas. De 1950 até 2019 são 16, 41, 46, 52, 50, 42 e 47 cartas por década, respectivamente. De 2020 em diante são 25.

Arquivos pessoais ficam no IndexedDB do navegador, e cartas pessoais, preferências e partida ficam no armazenamento local. Limpar os dados do site apaga esses itens. Não há servidor de áudio nem integração com o aplicativo Hitster.

## Desenvolvimento

O site é estático e não exige compilação. Use Node 24, execute `npm install` e `npm test`. Os testes usam DOM, sensor e reprodutor simulados e um decodificador de QR independente. Para testar visualmente, sirva o diretório por HTTP e abra `layout-test.html`. Para o sensor, use um dispositivo com navegador compatível e HTTPS.

Atribuições das fontes e do gerador de QR em [licenses.txt](licenses.txt).

## Modo DJ

No celular que toca a música, abra **Modo DJ** no Gira Disco. Se quiser mudar o serviço, toque na engrenagem e escolha **Player do DJ**. Toque em **Abrir câmera**. Aponte para o **QR do DJ** da partida no outro aparelho. Os quadros da câmera e as fotos são processados no navegador, sem envio para um servidor. O leitor usa jsQR, com licença em licenses.txt.

O leitor tenta abrir o serviço preferido quando reconhece uma gravação do catálogo. Se o navegador exigir um toque, use o botão da faixa. Ao voltar, toque em **Ler próxima carta**. Desmarque a abertura automática para sempre revisar primeiro. Links fora do catálogo exigem abertura manual. O leitor foi projetado para os códigos do Gira Disco.

O ponto sorteado é preservado entre os links de YouTube Music e YouTube. Mantenha o QR padrão para transmitir o tempo. Deezer, Spotify e Apple Music usam links de faixa sem tempo. Se faltar o serviço preferido, escolha outro serviço ou abra a alternativa sugerida.
