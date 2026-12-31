# Gira Disco

[Jogar no GitHub Pages](https://icazevedo-private.github.io/gira-disco/)

Jogo independente de linha do tempo da música brasileira para um a seis jogadores ou equipes. A modalidade Só cartas também funciona com uma linha do tempo na mesa.

## Como ouvir

- Para usar dois aparelhos, toque em **QR do DJ** e escaneie com a câmera comum do outro dispositivo. O DJ inicia a música e mantém o player fora da vista de quem joga.
- **Abrir faixa** leva ao serviço indicado. **Virar e abrir** tenta abrir esse mesmo link ao detectar a tela virada para baixo. O player pode exigir autenticação e um toque para começar.
- Para ouvir sem sair do jogo, vá a **Acervo → Vincular áudios**, selecione seus arquivos locais identificados por artista e música e confira as associações. Também é possível vincular um arquivo abrindo uma carta no acervo. Escolha o baralho **Meus áudios**. Toque em **Virar e tocar** e autorize o sensor ou use a contagem regressiva. Mantenha a tela ligada.

Os arquivos vinculados ficam no IndexedDB do navegador. As cartas pessoais e a partida ficam no armazenamento local. Limpar os dados do site apaga esses itens. Não há servidor de áudio. Links e códigos QR abrem serviços externos, que podem mudar a disponibilidade das faixas. Não há integração com o aplicativo Hitster.

## Acervo e datas

As 323 cartas registram o primeiro lançamento atribuído à gravação, o artista, a edição digital, o ISRC e o identificador de faixa da Deezer. O ano do álbum exibido pelo player pode ser o de uma reedição. O catálogo prioriza gravações de estúdio. Links adicionais foram selecionados comparando os metadados dos serviços, incluindo duração. Não houve auditoria por audição.

A distribuição de referência foi calculada a partir dos anos de uma [lista independente da edição brasileira](https://hitify.app/en/hitster-editions/original-brazil). As quatro cartas anteriores a 1950 foram agrupadas. De 1950 até 2019 são 16, 41, 46, 52, 50, 42 e 47 cartas por década, respectivamente. De 2020 em diante são 25.

## Desenvolvimento

O site é estático e não exige compilação. Use Node 24, execute `npm install` e `npm test`. Os testes usam um DOM simulado, um sensor e um reprodutor simulados e um decodificador de QR independente. Para testar visualmente, sirva o diretório por HTTP e abra `layout-test.html`. Para o sensor, use um dispositivo com navegador compatível e HTTPS.

Atribuições das fontes e do gerador de QR em [licenses.txt](licenses.txt).
