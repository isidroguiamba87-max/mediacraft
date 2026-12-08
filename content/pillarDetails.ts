/**
 * Full "Ver mais" copy for the three home-hero pillars (client text,
 * 2026-11-19). Indexed the same way as `showcase.pillars` in
 * messages/*.json (stored order: Comunicação, Reputação, Eventos).
 *
 * Portuguese only for now — on /en and /fr the page-wide machine
 * translation (components/layout/AutoTranslate.tsx) translates it on the
 * fly, popup included.
 */
export interface PillarDetail {
  title: string;
  /** Paragraphs before the list. */
  intro: string[];
  /** Sentence introducing the list (ends with ":"). */
  listLead?: string;
  points?: { label: string; text: string }[];
  /** Paragraphs after the list. */
  outro: string[];
  /** Numbered sub-areas, each a heading + paragraph ("O que fazemos?"). */
  sections?: { title: string; text: string }[];
}

export const pillarDetails: PillarDetail[] = [
  {
    title: "Comunicação estratégica: da intenção à execução.",
    intro: [
      "A comunicação não começa com uma publicação, uma campanha ou um evento. Começa pela compreensão do contexto, dos objectivos e daquilo que precisa de acontecer.",
      "Construir confiança, posicionar uma instituição ou liderança, mobilizar partes interessadas, dar visibilidade a uma agenda, criar espaços de diálogo ou proteger a reputação são objectivos distintos, que exigem abordagens e estratégias adequadas a cada realidade.",
      "Na Media Craft Mozambique, entendemos a comunicação como um instrumento estratégico ao serviço dos objectivos institucionais e empresariais. O nosso trabalho começa pela análise do contexto e pela identificação dos resultados pretendidos, permitindo definir o que comunicar, a quem, porquê e através de que meios.",
    ],
    listLead:
      "A partir dessa compreensão, desenvolvemos e implementamos estratégias que articulam diferentes áreas de intervenção, nomeadamente:",
    points: [
      {
        label: "Comunicação Estratégica e Institucional",
        text: "desenvolvimento de estratégias de comunicação alinhadas com os objectivos e prioridades institucionais.",
      },
      {
        label: "Reputação e Influência",
        text: "posicionamento e fortalecimento da credibilidade e reputação de organizações e lideranças.",
      },
      {
        label: "Envolvimento de Partes Interessadas",
        text: "identificação, mobilização e relacionamento com públicos e interlocutores estratégicos.",
      },
      {
        label: "Campanhas e Mobilização Pública",
        text: "concepção e implementação de campanhas e iniciativas de mobilização e participação pública.",
      },
      {
        label: "Conteúdos, Media e Produção",
        text: "desenvolvimento de conteúdos, relacionamento com os media e produção de materiais de comunicação.",
      },
      {
        label: "Conferências, Eventos e Encontros Estratégicos",
        text: "utilização de encontros e eventos como plataformas de comunicação, relacionamento e influência.",
      },
      {
        label: "Projectos e Implementação de Programas",
        text: "implementação e coordenação de iniciativas e programas de comunicação.",
      },
    ],
    outro: [
      "A nossa intervenção não se limita à definição de estratégias ou à produção de mensagens. Procuramos assegurar a ligação entre o que se pretende alcançar, o que se comunica, quem precisa de ser envolvido e aquilo que efectivamente acontece.",
      "É nesta articulação entre contexto, estratégia, comunicação e execução que assenta a nossa abordagem.",
    ],
  },
  {
    title: "Reputação: aquilo que os outros encontram, percebem e acreditam sobre si.",
    intro: [
      "Antes de uma reunião, parceria, contratação, entrevista ou decisão de investimento, alguém pode pesquisar pela sua organização ou liderança. O que encontra nos motores de pesquisa, nos media, nas plataformas digitais e nas referências de terceiros contribui para formar uma percepção sobre quem é, o que representa e a confiança que inspira.",
      "A reputação começa antes de uma organização decidir comunicar. É construída através das suas acções, decisões, relações, presença pública e das narrativas que circulam sobre si.",
      "Ter visibilidade não significa, necessariamente, ter credibilidade, autoridade ou um posicionamento reconhecido. Uma organização pode estar presente nos diferentes canais de comunicação e, ainda assim, não transmitir uma percepção clara sobre a sua identidade, competência e valor.",
      "É neste contexto que a gestão estratégica da reputação assume particular importância. Não se trata apenas de aumentar a exposição pública, mas de compreender as percepções existentes, fortalecer a confiança e construir uma narrativa institucional coerente, credível e sustentada.",
      "Na Media Craft Mozambique, trabalhamos com organizações, empresas e lideranças na construção e gestão da sua reputação, através de estratégias de comunicação orientadas para o posicionamento, a autoridade e o relacionamento com os públicos relevantes.",
      "A nossa abordagem integra análise reputacional, desenvolvimento de narrativas, comunicação institucional, presença nos media, posicionamento de lideranças e relacionamento com stakeholders.",
    ],
    outro: [
      "Porque a reputação não se constrói apenas pelo que uma organização diz sobre si. Constrói-se pela coerência entre aquilo que diz, aquilo que faz e aquilo que os outros passam a acreditar.",
    ],
  },
  {
    title: "Eventos: plataformas de reputação, relacionamento, influência e resultados.",
    intro: [
      "Um evento começa a comunicar antes mesmo de alguém subir ao palco. A escolha dos convidados, as instituições representadas, o nível dos oradores, o programa, o protocolo e a experiência proporcionada aos participantes transmitem sinais sobre a organização que o realiza e influenciam a forma como esta é percebida.",
      "Uma conferência, um fórum, uma reunião executiva ou um encontro institucional não são apenas operações logísticas. São plataformas onde reputação, comunicação, relacionamento institucional, conteúdo, experiência e objectivos estratégicos se encontram.",
      "O valor de um encontro não se mede exclusivamente pelo número de participantes ou pela execução do programa. Depende também da capacidade de reunir os interlocutores certos, criar condições para conversas relevantes, aproximar stakeholders, facilitar decisões e estabelecer relações que possam produzir resultados.",
      "Na Media Craft Mozambique, abordamos os eventos numa perspectiva estratégica, integrando concepção, planeamento, produção executiva, protocolo, comunicação e gestão de stakeholders. Trabalhamos para que cada encontro corresponda aos objectivos da organização e esteja alinhado com o seu posicionamento institucional.",
    ],
    listLead: "A nossa abordagem considera cinco dimensões fundamentais:",
    points: [
      {
        label: "Objectivo e estratégia",
        text: "definição dos resultados que o encontro pretende alcançar e do seu enquadramento institucional.",
      },
      {
        label: "Stakeholders e participantes",
        text: "identificação das pessoas, instituições e organizações cuja presença e envolvimento são relevantes para o propósito do evento.",
      },
      {
        label: "Protocolo e experiência",
        text: "coordenação do acolhimento, precedências, tratamento institucional, organização e experiência dos participantes.",
      },
      {
        label: "Conteúdo e comunicação",
        text: "desenvolvimento de programas, narrativas e estratégias de comunicação que reforcem o posicionamento e prolonguem o alcance do encontro.",
      },
      {
        label: "Continuidade e legado",
        text: "acompanhamento das relações, decisões, compromissos, conteúdos e oportunidades que resultam do evento.",
      },
    ],
    outro: [
      "O trabalho não termina quando o último convidado sai da sala. O verdadeiro valor de um encontro também está naquilo que começa, muda ou avança depois da sua realização.",
      "Na Media Craft Mozambique, trabalhamos para que cada evento seja concebido e executado em função do seu propósito, protegendo a reputação da organização e criando condições para resultados que ultrapassem o momento da realização.",
    ],
  },
];

/**
 * Client's own English copy for the same three popups (2026-12-08), same
 * order as `pillarDetails`. Shown verbatim on /en — the popup is marked
 * translate="no" there so the page-wide machine translation leaves it alone.
 */
export const pillarDetailsEn: PillarDetail[] = [
  {
    title: "Strategic communications and influence",
    intro: [
      "Announcing an investment, leading an institution through change or responding to a sensitive issue calls for a clear position and a sound understanding of how people are likely to respond. Media Craft Mozambique helps businesses, public institutions and development organisations decide where they stand, explain their decisions and engage the people those decisions affect.",
      "Our advice draws on knowledge of Mozambique’s business, institutional and social context. We consider how a decision may be received, who needs a voice in the discussion and which relationships a client needs to build or strengthen to take its priorities forward.",
    ],
    outro: [],
    sections: [
      {
        title: "Positioning",
        text: "What does an organisation want to be known for, and how can its leaders make that position credible? We help clients articulate their position and develop a clear account of the decisions and priorities behind it. This includes preparing spokespeople to explain decisions, answer difficult questions and address issues that could affect reputation or public confidence.",
      },
      {
        title: "Institutional relations and stakeholder engagement",
        text: "A public official, an industry association and a community affected by a project may each bring different priorities to the same discussion. We identify whose involvement matters, understand their interests and help clients plan how to engage them. Where progress depends on several parties, we structure discussions so that businesses, public institutions, development partners and communities can identify common ground.",
      },
      {
        title: "Media relations, content and campaigns",
        text: "What people need to understand, and how they can take part, guides the choice of channel and format. We develop media relations strategies, produce editorial and audiovisual content, and design and deliver campaigns that inform the public and encourage participation.",
      },
      {
        title: "Programme delivery and follow-up",
        text: "We coordinate communications programmes from strategy through to delivery. Depending on the brief, that may involve running a public campaign, consulting partners or convening decision-makers. We track how audiences respond and adjust the work as circumstances change.",
      },
    ],
  },
  {
    title: "Reputation takes shape before the first meeting",
    intro: [
      "By the time a prospective partner sits down with you, they may already have a view of your organisation and its leaders. A search result, an interview with your managing director or a conversation with a former client can influence what they expect of you and how much confidence they bring to the discussion.",
      "At Media Craft Mozambique, our reputation work starts with two questions. How do the people who matter to your organisation see you today? What do you want them to know and trust you for? A company may have a high public profile while its strongest expertise remains largely unknown. A leader may want to shape debate on an issue but have had few opportunities to put their experience on the record.",
      "We help companies, institutions and leaders understand where those gaps lie. We look at media coverage and digital presence, listen to stakeholders and examine what the organisation’s own decisions and relationships say about it. That assessment informs how we advise clients on positioning, corporate and institutional communications, media relations and engagement with key stakeholders.",
      "Sometimes the priority is to give a leader a stronger voice on an issue they know well. At other times, it is to explain a difficult decision directly to the people it affects. In both cases, the aim is a reputation that reflects what the organisation wants to be known for and what people can recognise in its conduct.",
    ],
    outro: [],
  },
  {
    title: "Corporate and institutional events",
    intro: [
      "Hosting an event is a public expression of what matters to an organisation. The subject it puts on the agenda, the people it invites and the room it gives them to contribute all influence how others see its role in the sector.",
      "Media Craft Mozambique designs and produces conferences, industry forums, executive roundtables, institutional meetings and brand experiences. Each starts with a conversation about what the client wants to achieve and whose participation will make a difference.",
    ],
    outro: [],
    sections: [
      {
        title: "Strategic convening and institutional influence",
        text: "Some issues need a public forum where business leaders, public institutions and industry partners can examine a shared priority. Others call for a smaller table, where a proposal can be tested in confidence or two parties can explore a partnership. Our knowledge of Mozambique’s business and institutional landscape helps us advise on the format, shape the agenda with the client and secure the participation of people who can move the discussion forward.",
      },
      {
        title: "Participant experience and event production",
        text: "The invitation should make clear why someone has been asked to attend and what they can contribute. That same care runs through the welcome, protocol, stage design and audiovisual production. A delegate following a live demonstration needs a clear view of the detail. A chair leading a sensitive discussion needs time for an exchange. Those practical considerations guide how we design the space and run the programme.",
      },
      {
        title: "Communications and follow-up",
        text: "The purpose of the event guides the speaker briefings, the stories we develop and the media coverage we coordinate. Where the brief extends beyond the event, we prepare concise summaries for decision-makers, record commitments and identify who needs to reconnect and why. This gives the host a clear basis for its next conversation with participants and partners.",
      },
    ],
  },
];
