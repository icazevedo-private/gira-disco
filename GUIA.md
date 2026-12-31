# Gira Disco

[Jogar no GitHub Pages](https://icazevedo-private.github.io/gira-disco/)

Jogo de linha do tempo da música brasileira para uma a seis pessoas ou equipes. **Só cartas** também funciona com uma linha do tempo na mesa.

## Como ouvir

Toque em **YouTube Music** para abrir a faixa sorteada. O jogo escolhe um ponto com pelo menos 15 segundos de margem no início e no fim de cada gravação do baralho. Ao voltar, você pode repetir o trecho, sortear **Outro trecho** ou ouvir **Do início**.

- **Opções** dá acesso à Deezer, ao YouTube, aos demais serviços disponíveis e a **Virar e abrir**. O ponto sorteado vale para YouTube Music e YouTube. Os links do acervo abrem as faixas desde o começo.
- **QR do DJ** permite que outra pessoa use a câmera comum de um segundo celular. O DJ inicia a música e mantém a tela do player fora da vista dos jogadores. Toque em **Marcar 10 s** na tela do QR quando o áudio começar. O jogo dá um aviso para o DJ pausar. Mantenha o jogo visível durante a contagem.
- **Acervo → Vincular áudios** permite escolher arquivos locais identificados por artista e música. Confira as associações antes de salvar. Para selecionar um arquivo por vez, abra a carta no acervo. No baralho **Meus áudios**, toque em **Virar e tocar** e autorize o sensor ou use a contagem. O jogo toca 10 segundos do arquivo ou o conteúdo disponível se ele for mais curto.

## Pausa experimental no iPhone

O link normal abre o aplicativo externo e não controla a pausa. Para experimentar a pausa no iOS, crie no app Atalhos um atalho chamado **Gira Disco 10s**.

1. Adicione **Abrir URLs** usando a variável **Entrada do Atalho**.
2. Adicione **Aguardar** e selecione 10 segundos.
3. Adicione **Reproduzir/Pausar** no modo **Pausar**.

Na carta, toque em **Pausa de 10 s no iPhone** e ative a opção. O botão principal passa a chamar o atalho com o link da gravação. O comando pausa a mídia ativa do aparelho. O tempo conta a partir da abertura do link. Anúncios, carregamento, permissões e a execução em segundo plano podem afetar o resultado. Desative em **Configurar atalho**. Os QR codes continuam usando os links dos serviços.

## Acervo e datas

As 323 cartas de estúdio vão de 1917 a 2026. A seleção inicial, também com 323 cartas, contém a gravação original de DVD de Baby Me Atende no lugar de A Queda. As duas são de 2021. As cartas mantêm seus identificadores para preservar partidas e áudios salvos.

Cada carta traz título, intérprete, ano atribuído à gravação, edição digital, ISRC da referência na Deezer, ID da faixa de cada serviço e duração no YouTube Music. A verificação usou metadados de músicas e de álbuns, sem auditoria por audição. Coletâneas e remasterizações podem exibir uma data diferente da gravação. Disponibilidade e reprodução automática dependem do serviço, da região e do dispositivo.

A distribuição de referência foi calculada a partir dos anos de uma [lista independente da edição brasileira](https://hitify.app/en/hitster-editions/original-brazil). As quatro cartas anteriores a 1950 foram agrupadas. De 1950 até 2019 são 16, 41, 46, 52, 50, 42 e 47 cartas por década, respectivamente. De 2020 em diante são 25.

Arquivos pessoais ficam no IndexedDB do navegador, e cartas pessoais, preferências e partida ficam no armazenamento local. Limpar os dados do site apaga esses itens. Não há servidor de áudio nem integração com o aplicativo Hitster.

## Desenvolvimento

O site é estático e não exige compilação. Use Node 24, execute `npm install` e `npm test`. Os testes usam DOM, sensor e reprodutor simulados e um decodificador de QR independente. Para testar visualmente, sirva o diretório por HTTP e abra `layout-test.html`. Para o sensor, use um dispositivo com navegador compatível e HTTPS.

Atribuições das fontes e do gerador de QR em [licenses.txt](licenses.txt).

## Modo DJ

No celular que toca a música, abra [Modo DJ](https://icazevedo-private.github.io/gira-disco/?v=3#dj). Escolha o serviço e toque em **Abrir câmera**. Aponte para o **QR do DJ** da partida no outro aparelho. Os quadros da câmera e as fotos são processados no navegador, sem envio para um servidor. O leitor usa jsQR, com licença em licenses.txt.

O leitor tenta abrir o serviço preferido quando reconhece uma gravação do catálogo. Se o navegador exigir um toque, use o botão da faixa. Ao voltar, toque em **Ler próxima carta**. Desmarque a abertura automática para sempre revisar primeiro. Links fora do catálogo exigem abertura manual. O leitor foi projetado para os códigos do Gira Disco.

O ponto sorteado é preservado entre os links de YouTube Music e YouTube. Mantenha o QR padrão para transmitir o tempo. Deezer, Spotify e Apple Music usam links de faixa sem tempo. Se faltar o serviço preferido, escolha outro serviço ou abra a alternativa sugerida.

A configuração de pausa vale para os dois modos neste navegador. Por padrão o cronômetro só marca o tempo. Além do Atalhos, há uma [página de teste](https://icazevedo-private.github.io/gira-disco/teste-pausa.html) de interrupção por áudio. Se funcionar no seu aparelho, ative **Usar silêncio** ou **Usar bipe**. São tentativas experimentais. O navegador pode bloquear a abertura automática ou suspender a página durante o prazo de 10 segundos. O botão de abertura manual reinicia a contagem.

**No iPhone**, volte ao Safari assim que a música começar e mantenha o site visível até o final. O serviço precisa continuar tocando em segundo plano. O jogo evita tentar uma interrupção atrasada e oferece **Tentar pausar agora** para repetir a tentativa manualmente. O teste positivo no primeiro plano não garante que o áudio de outro app ficará pausado.
