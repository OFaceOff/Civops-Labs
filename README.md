# CIVOPS Labs

**Um laboratório forense digital, 100% client-side, sem contas e sem backend.**

CIVOPS Labs é uma coleção de ferramentas de perícia digital, OSINT e criptografia que rodam inteiramente no navegador. Não há servidor, não há cadastro e nenhum arquivo enviado pelo usuário sai do dispositivo: tudo é processado localmente em JavaScript puro.

> Interface "mainframe retrô", com tema dark, efeitos de terminal e monitoramento de módulos, pensada para parecer (e funcionar como) uma central de operações forense.

---

## Índice

- [Visão geral](#visão-geral)
- [Ferramentas](#ferramentas)
- [Como usar](#como-usar)
- [Stack técnica](#stack-técnica)
- [Estrutura do projeto](#estrutura-do-projeto)
- [Privacidade e segurança](#privacidade-e-segurança)
- [Roadmap](#roadmap)
- [Aviso legal](#aviso-legal)
- [Licença](#licença)

---

## Visão geral

O CIVOPS Labs reúne, em uma única interface ("Mainframe"), doze módulos independentes de análise forense, OSINT e segurança da informação. Cada módulo é uma página HTML autossuficiente, com sua própria lógica em JavaScript, sem dependência de frameworks de build, bundlers ou APIs externas pagas.

Todas as bibliotecas usadas (Tailwind CSS, Lucide Icons e Cytoscape.js) são carregadas via CDN, e os únicos serviços de terceiros consultados são APIs públicas e gratuitas (ex: geolocalização de IP e DNS-over-HTTPS), usadas apenas nos módulos que precisam delas.

## Ferramentas

| Módulo | Descrição |
|---|---|
| 🔎 **Photo Reveal** | Realce de imagens para revelar detalhes ocultos (texto fraco, marcas d'água, tatuagens sob roupas, documentos carbonizados) através de canais de cor, curvas de exposição/gama/contraste, nitidez, detecção de bordas (Sobel/Laplaciano), limiarização e visualização de planos de bits (LSB) para esteganografia. Inclui presets prontos e controles manuais completos. |
| 🎵 **Audio Spectre** | Player de áudio com forma de onda e espectrograma em tempo real (FFT própria, sem dependências), com zoom de frequência, navegação por clique e exportação do espectrograma como imagem. |
| 🌍 **Geo-INT Lookup** | Geolocalização de IP (próprio ou de terceiros) e resolução de DNS (A, AAAA, MX, NS) via DNS-over-HTTPS, com visualização em mapa estático. |
| #️⃣ **Hash Lab** | Geração de hashes (MD5, SHA-1, SHA-256, SHA-384, SHA-512) a partir de texto ou arquivo, comparação e verificação de integridade, identificação de algoritmo pelo formato do hash, e ataque de dicionário educacional 100% local. |
| 👆 **Digital Fingerprint** | Coleta e exibe o "fingerprint" do navegador/dispositivo (User-Agent, tela, fontes instaladas, WebGL, Canvas, hardware, timezone) e calcula um hash combinado com estimativa de unicidade. |
| 📁 **Metadata Forensics** | Identifica o tipo real de um arquivo pela assinatura de bytes (magic numbers), extrai metadados EXIF/GPS de imagens JPEG, calcula hashes e exibe hex dump navegável. |
| 🔐 **Encrypted Vault** | Criptografia e descriptografia de texto ou arquivos com AES-256-GCM e derivação de chave via PBKDF2 (250.000 iterações), inteiramente no navegador via Web Crypto API. |
| 💤 **Idle Mode** | Modo protetor de tela estilizado, com janelas de terminal simuladas, ativado manualmente ou após inatividade. |
| 🔎 **Dork Builder** | Monta consultas de busca avançada (Google dorks) a partir de operadores básicos e avançados (`site:`, `intext:`, `intitle:`, `inurl:`, `filetype:`, `allintext:`/`allintitle:`/`allinurl:`, `inanchor:`, `before:`/`after:`, faixas numéricas) ou de mais de 30 modelos prontos organizados por categoria (redes sociais, documentos, painéis e infra, exposição de dados, avançado). Inclui referência completa de operadores e histórico local das últimas consultas. Não faz nenhuma requisição: apenas monta o texto e abre no buscador escolhido. |
| 🕵️ **Username Intelligence** | Gera links de perfil prováveis em mais de quinze redes a partir de um username (modo MVP, sem checagem automática). Cabe ao investigador abrir e confirmar manualmente cada perfil. |
| 🗂️ **Investigation Workspace** | Central de achados da investigação: histórico com distinção clara entre *confirmado* e *possível correspondência*, busca/filtro, exportação e importação em JSON. Tudo salvo apenas no `localStorage` do navegador. |
| 🕸️ **Relation Graph** | Desenha, como grafo interativo (Cytoscape.js), as conexões entre consultas e achados já registrados no Investigation Workspace; útil para notar quando investigações diferentes convergem para o mesmo resultado. |

> Os cards **Packet Sniffer**, **Drone Link**, **Network Topology** e **Satellite Uplink** aparecem na tela inicial como módulos planejados e ainda não implementados.

## Como usar

Não há instalação, build ou dependências de servidor.

1. Clone o repositório:
   ```bash
   git clone https://github.com/OFaceOff/Civops-Labs.git
   ```
2. Abra `index.html` diretamente no navegador, **ou** sirva a pasta com um servidor estático simples (recomendado):
   ```bash
   npx serve .
   # ou
   python -m http.server 8080
   ```

> **Nota:** os módulos **Hash Lab** e **Encrypted Vault** usam a Web Crypto API (`SubtleCrypto`) para SHA-1/256/384/512 e para AES-GCM/PBKDF2. Por restrição dos navegadores, essa API só funciona em **contexto seguro** (`https://` ou `localhost`). Abrindo os arquivos direto via `file://`, apenas o MD5 (implementação própria) estará disponível no Hash Lab, e o Vault ficará indisponível; um aviso aparece automaticamente na interface quando isso ocorre.

### Instalar como app (PWA)

Servido por HTTPS ou `localhost`, o CIVOPS Labs pode ser instalado como aplicativo (ícone próprio, janela sem barra de navegador) pelo menu do navegador ("Instalar app" / "Adicionar à tela inicial"). Depois da primeira visita, um service worker mantém as páginas e os scripts em cache, então o app continua funcionando offline; só os módulos que dependem de consulta externa (Geo-INT Lookup, Digital Fingerprint) precisam de internet para novas buscas.

## Stack técnica

- **HTML5 + CSS3**: páginas estáticas, sem bundler
- **JavaScript (ES6+) puro**: nenhum framework de UI
- **[Tailwind CSS](https://tailwindcss.com/)** (via CDN): estilização utilitária
- **[Lucide Icons](https://lucide.dev/)** (via CDN, versão fixada): ícones
- **[Cytoscape.js](https://js.cytoscape.org/)** (via CDN, licença MIT, versão fixada): visualização de grafos no Relation Graph
- **Web Crypto API**: hashing (SHA-family) e criptografia (AES-GCM, PBKDF2)
- **Canvas API / Web Audio API**: processamento de imagem e áudio
- `localStorage`: persistência local do Investigation Workspace e do histórico do Dork Builder (nenhum dado sai do navegador)
- Implementações próprias (sem dependências externas) de **MD5** e **FFT** (Transformada Rápida de Fourier)
- **Web App Manifest** (`manifest.json`) e **Service Worker** (`sw.js`): instalação como app e uso offline

## Estrutura do projeto

```
Civops-Labs/
├── index.html               # Tela principal ("Mainframe") com acesso a todos os módulos
├── photorev.html             # Photo Reveal
├── audiospectre.html         # Audio Spectre
├── geoint.html                # Geo-INT Lookup
├── hashlab.html               # Hash Lab
├── fingerprint.html          # Digital Fingerprint
├── metaforensics.html        # Metadata Forensics
├── vault.html                 # Encrypted Vault
├── dorkbuilder.html           # Dork Builder
├── usernameintel.html         # Username Intelligence (MVP)
├── workspace.html             # Investigation Workspace
├── relationgraph.html         # Relation Graph
├── assets/
│   ├── scripts/               # Lógica JS de cada módulo
│   └── styles/                # CSS (estilo global + estilos específicos)
├── favicon.ico / favicon-*.png / apple-touch-icon.png
├── LICENSE
└── README.md
```

## Privacidade e segurança

- **Nenhum dado sai do navegador.** Arquivos, textos e senhas são processados localmente; nada é enviado a servidores do CIVOPS Labs (não existem).
- **Sem contas, sem cookies de rastreamento, sem analytics.**
- Os módulos **Geo-INT Lookup** e **Digital Fingerprint** consultam diretamente, do navegador do usuário, serviços públicos de terceiros (ipapi.co, Cloudflare DNS, ipify, OpenStreetMap, RDAP), necessários para a própria função da ferramenta (ex: descobrir o IP público). Nenhuma chave de API é usada ou exposta.
- No **Encrypted Vault**, a senha nunca é armazenada; apenas usada para derivar a chave de criptografia em tempo real. Perder a senha torna os dados irrecuperáveis.
- O **Investigation Workspace** e o **Dork Builder** são os módulos que guardam dados entre sessões, cada um no seu próprio `localStorage`, só no navegador do usuário, sem conta e sem sincronização automática. O Workspace tem exportação/importação em JSON para levar um caso entre dispositivos, e ambos têm botão para limpar o histórico local.

## Roadmap

- [ ] Packet Sniffer (interceptação Wi-Fi)
- [ ] Drone Link (vigilância aérea)
- [ ] Network Topology (mapeamento de rede)
- [ ] Satellite Uplink (conexão orbital)

## Aviso legal

As ferramentas deste projeto têm fins **educacionais e de pesquisa em segurança da informação**. O módulo de dicionário do Hash Lab, por exemplo, deve ser usado apenas em hashes de sua própria autoria ou para os quais você tem autorização explícita de teste. O uso indevido de qualquer ferramenta aqui presente é de responsabilidade exclusiva do usuário.

## Licença

Distribuído sob a licença MIT. Veja [`LICENSE`](LICENSE) para mais detalhes.

---

<p align="center">Desenvolvido por <strong>Face Off</strong></p>
