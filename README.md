# Hotel Oblívio

Site institucional do **Hotel Oblívio** (Samambaia, Brasília — DF), reformulado com arquitetura front-end modular, fotografia editorial coesa, simulador interativo de estadia e suporte completo a três idiomas (PT-BR, ES e EN).

## Link de hospedagem

**[https://maycon-vep.github.io/hotel_oblivio/](https://maycon-vep.github.io/hotel_oblivio/)**

## Principais melhorias

- **Identidade visual e direção de arte**: paleta inspirada no logotipo oficial (linho quente, verde botânico profundo e latão antigo), tipografia editorial (`Cormorant Garamond` + `Plus Jakarta Sans`) e logotipo extraído com fundo transparente para versões claras e escuras.
- **Arquitetura modular**: estilos separados por responsabilidade (`reset.css`, `variaveis.css`, `header.css`, `sections.css`, `modais.css` e `rodape.css`) e scripts organizados (`i18n.js`, `reservas-model.js` e `main.js`).
- **Experiência de reserva**: seções curvas alternadas, filtro por perfil de suíte, simulador lateral *sticky* com cálculo ao vivo de diárias e serviços opcionais, modal de detalhes da acomodação e checkout multi-etapas (Estadia → Pagamento → Confirmação).
- **Integração com POO**: o fluxo real de reservas utiliza as classes de domínio (`Hospede`, `ReservaBase`, `ReservaPadrao`, `ReservaPremium`, `FabricaReserva` e `GerenciadorReservas`).
- **Acessibilidade e usabilidade**: tema claro/escuro persistido, tradução dinâmica por chaves (`data-i18n`), menu *drawer* mobile responsivo, FAQ em acordeão animado, máscaras de formulário e aviso de privacidade/LGPD.

> O envio de mensagens e o fluxo de reserva/pagamento funcionam como demonstração no front-end. Para uso em produção, é necessário integrar um back-end e um gateway de pagamento.

## Estrutura do projeto

```text
hotel_oblivio/
├── index.html               # Estrutura semântica e conteúdo
├── css/
│   ├── reset.css            # Base e acessibilidade
│   ├── variaveis.css        # Design tokens e temas (claro/escuro)
│   ├── header.css           # Cabeçalho translúcido/fosco e drawer mobile
│   ├── sections.css         # Hero, blocos curvos, simulador e seções
│   ├── modais.css           # Modais multi-etapas, cookies e toast
│   └── rodape.css           # Rodapé escuro com logo transparente
├── js/
│   ├── i18n.js              # Dicionário PT-BR, ES e EN
│   ├── reservas-model.js    # Classes POO de reserva integradas à UI
│   └── main.js              # Interações, tema, filtros e validações
├── assets/img/              # Logotipos transparentes, favicon e fotos
├── poo-reservas-hotel.js    # Versão original standalone do exemplo de POO
└── README.md
```

## Como executar

1. Clone ou baixe este repositório.
2. Abra `index.html` no navegador ou inicie um servidor local (por exemplo, Live Server no VS Code ou `python3 -m http.server`).
