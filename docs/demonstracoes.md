# Demonstrações de exercícios (botão ⓘ no app do aluno)

Cada exercício do catálogo pode ter uma demonstração, escolhida em **Configurações › Exercícios › Demonstração (app)**:

- **Vídeo da biblioteca** (`Exercise.demoKey`): vídeo curto em loop, sem som, servido pelo próprio site em `frontend/public/demos/<chave>.mp4` (capa em `.jpg`). Abre dentro do app, numa janela.
- **Link externo** (`Exercise.demoUrl`, só `https://`): SmartWorkout, YouTube, vídeo próprio. Abre em outra aba. Se houver vídeo da biblioteca, o link aparece como “Ver mais sobre a execução”.

O catálogo (nomes em português, grupo e termos de busca) fica em `frontend/src/lib/demoLibrary.js`.

## Fontes e licenças

| Fonte | Vídeos | Licença | Chaves |
|---|---|---|---|
| [namnq/workout-free-videos](https://github.com/namnq/workout-free-videos) | 57 | CC0 1.0 (domínio público): uso livre, sem crédito obrigatório | nome do arquivo original, ex.: `leg-press` |
| [YMove free-videos](https://github.com/ymove-app/exercise-api/tree/main/free-videos) | 25 | Uso comercial livre em app/site; crédito apreciado, não obrigatório; **proibido revender ou redistribuir como produto ou biblioteca avulsa** | prefixo `ym-`, ex.: `ym-leg-extension` |

O app mostra “Vídeo: YMove” com link nos vídeos da YMove. Não publique a pasta `demos/` separadamente como pacote de vídeos.

Os vídeos foram reduzidos para celular (640 px no lado maior, H.264, CRF 30, sem áudio, `faststart`), de ~78 MB para ~12 MB no total.

Não use GIFs de bancos que vêm de terceiros sem licença (ex.: os da Gym visual que circulam em repositórios e na ExerciseDB): o direito é do autor e exige licença própria.

## Adicionar vídeos próprios do personal

1. Coloque o MP4 (curto, em loop, sem som) e uma capa JPG em `frontend/public/demos/` com a mesma chave (`[a-z0-9-]`).
2. Reduza com: `ffmpeg -i entrada.mp4 -an -vf "scale=640:-2" -c:v libx264 -preset veryfast -crf 30 -pix_fmt yuv420p -movflags +faststart chave.mp4`
3. Inclua a linha no catálogo em `demoLibrary.js` (nome em português, grupo, termos de busca).
