import type { PillarDetail } from "./pillarDetails";

/**
 * Full "Ver mais" copy for each "O que fazemos?" area (client text,
 * 2026-11-19), keyed by the service id in content/services.ts. Shown in the
 * same popup as the home-hero pillars (PillarDetailModal), each over that
 * area's own background photo.
 *
 * Portuguese only for now — /en and /fr get it through the page-wide
 * machine translation (components/layout/AutoTranslate.tsx).
 */
export const serviceDetails: Record<string, PillarDetail> = {
  // client text 2026-12-03
  events: {
    title: "01. Eventos corporativos e plataformas de influência",
    intro: [
      "Um evento começa a comunicar antes de alguém subir ao palco. Quem a organização consegue reunir, o lugar que ocupa no debate e a qualidade da experiência que proporciona aos participantes dizem muito sobre a sua posição no sector.",
      "A Media Craft Mozambique concebe e produz conferências, fóruns sectoriais, mesas-redondas executivas, encontros institucionais e experiências de marca. Trabalhamos com organizações que querem dar visibilidade a uma prioridade, afirmar a sua liderança num tema ou aprofundar relações com os interlocutores que podem dar-lhe seguimento.",
    ],
    outro: [],
    sections: [
      {
        title: "Convocação estratégica e influência institucional",
        text: "Definimos com o cliente a agenda do encontro, mapeamos os interlocutores e articulamos a participação de decisores, empresas, instituições públicas e parceiros. O nosso conhecimento do contexto moçambicano orienta a escolha do formato. Um fórum público pode dar projecção a uma prioridade sectorial. Uma mesa-redonda reservada ou uma reunião bilateral pode criar espaço para discutir uma proposta concreta ou explorar uma parceria.",
      },
      {
        title: "Experiência dos participantes e produção executiva",
        text: "Desenhamos a experiência desde o convite até à participação no encontro. O acolhimento, o protocolo, a cenografia e a realização audiovisual são pensados em função do que as pessoas precisam de ver, ouvir e fazer. Isso pode passar por acompanhar uma demonstração, intervir num debate ou encontrar um interlocutor numa conversa reservada.",
      },
      {
        title: "Comunicação e seguimento",
        text: "Desenvolvemos a narrativa do encontro, preparamos oradores e porta-vozes e coordenamos a cobertura mediática e os conteúdos. Quando o mandato inclui seguimento, produzimos sínteses para decisores, documentamos os compromissos assumidos e identificamos as relações e oportunidades que merecem continuidade.",
      },
    ],
  },
  content: {
    title: "02. Conteúdo, Media & Produção",
    intro: [],
    outro: [],
    sections: [
      {
        title: "Produção Audiovisual",
        text: "Concebemos e produzimos conteúdos audiovisuais para empresas, instituições, marcas e organizações, incluindo vídeos institucionais, documentários, reportagens e produções promocionais. Acompanhamos todo o processo criativo e técnico, desde a conceptualização e elaboração dos guiões até à filmagem, edição e finalização.",
      },
      {
        title: "Produção de Conteúdos Digitais",
        text: "Desenvolvemos conteúdos criativos e estratégicos para redes sociais, websites e outras plataformas digitais, adaptados à identidade e aos objectivos de cada organização. Criamos soluções visuais e textuais que reforçam a presença digital, promovem o envolvimento dos públicos e valorizam a comunicação das marcas.",
      },
      {
        title: "Concepção Editorial e Formatos Mediáticos",
        text: "Desenvolvemos conceitos editoriais, linhas de conteúdo, guiões, entrevistas, reportagens e formatos de comunicação para diferentes meios e plataformas. Trabalhamos na estruturação de narrativas e projectos mediáticos que asseguram clareza, consistência e relevância na transmissão de mensagens.",
      },
      {
        title: "Fotografia e Cobertura de Eventos",
        text: "Disponibilizamos serviços de fotografia e cobertura audiovisual para eventos corporativos, institucionais, culturais e promocionais. Asseguramos o registo dos principais momentos e experiências, através de conteúdos visuais de qualidade que permitem documentar, divulgar e valorizar cada iniciativa.",
      },
    ],
  },
  campaigns: {
    title: "03. Campanhas e Engajamento Público",
    intro: [],
    outro: [],
    sections: [
      {
        title: "Desenvolvimento de Campanhas de Comunicação",
        text: "Concebemos e implementamos campanhas de comunicação orientadas para diferentes públicos, objectivos e contextos de intervenção. Desenvolvemos conceitos criativos, mensagens e estratégias de divulgação que fortalecem a visibilidade das iniciativas e promovem uma comunicação eficaz.",
      },
      {
        title: "Campanhas de Sensibilização e Mobilização",
        text: "Criamos iniciativas de sensibilização e educação pública que incentivam a participação e promovem a consciencialização sobre temas de interesse social e institucional. Desenvolvemos abordagens que aproximam as mensagens das comunidades, estimulando o envolvimento e a adopção de comportamentos positivos.",
      },
      {
        title: "Promoção Turística, Cultural e Institucional",
        text: "Desenvolvemos campanhas e iniciativas destinadas à valorização de destinos turísticos, património cultural, produtos, serviços e potencialidades locais. Trabalhamos na criação de narrativas e experiências promocionais que reforçam a identidade dos destinos e contribuem para a sua visibilidade junto de diferentes públicos.",
      },
      {
        title: "Activação de Marcas e Engajamento Público",
        text: "Criamos experiências e acções de activação que aproximam marcas, instituições e organizações dos seus públicos através de iniciativas presenciais e digitais. Desenvolvemos estratégias de envolvimento que estimulam a interacção, fortalecem a relação com os consumidores e ampliam o impacto das campanhas.",
      },
    ],
  },
  // client text 2026-12-03
  communication: {
    title: "04. Comunicação estratégica e influência",
    intro: [
      "Anunciar um investimento, conduzir uma mudança institucional ou responder a um tema sensível exige uma posição clara e uma leitura cuidada do contexto. A Media Craft Mozambique trabalha com empresas, instituições públicas e organizações de desenvolvimento na definição dessa posição e na execução da comunicação que a sustenta.",
      "O nosso conhecimento de Moçambique orienta esse trabalho. Analisamos como uma decisão pode ser recebida, quem precisa de ser envolvido e que relações devem ser estabelecidas ou aprofundadas para que uma agenda avance.",
    ],
    outro: [],
    sections: [
      {
        title: "Posicionamento",
        text: "Definimos o posicionamento de organizações e lideranças e desenvolvemos a narrativa que o sustenta. Apoiamos a preparação de porta-vozes, a comunicação de decisões e a gestão de temas sensíveis que possam afectar a reputação ou a confiança na instituição.",
      },
      {
        title: "Relações institucionais e envolvimento de stakeholders",
        text: "Identificamos os interlocutores relevantes, analisamos os seus interesses e preparamos a relação com decisores públicos, empresas, associações sectoriais, parceiros de desenvolvimento e comunidades. Quando uma agenda exige a participação de várias instituições, estruturamos o diálogo e apoiamos a construção de pontos de entendimento.",
      },
      {
        title: "Media, conteúdos e campanhas",
        text: "Desenvolvemos estratégias de relações com a imprensa, produzimos conteúdos editoriais e audiovisuais e implementamos campanhas de comunicação e mobilização pública. A escolha dos canais e formatos depende do que cada público precisa de compreender e da forma como pode participar.",
      },
      {
        title: "Implementação e acompanhamento",
        text: "Coordenamos programas de comunicação da definição da estratégia à execução. Conforme o mandato, o trabalho pode incluir uma campanha pública, uma consulta a parceiros ou um encontro com decisores. Acompanhamos a resposta dos públicos e ajustamos a execução à medida que o contexto evolui.",
      },
    ],
  },
  programs: {
    title: "05. Implementação de Projectos & Programas",
    intro: [],
    outro: [],
    sections: [
      {
        title: "Concepção e Desenvolvimento de Projectos",
        text: "Transformamos ideias e oportunidades em projectos estruturados, através da identificação de necessidades, definição de objectivos e elaboração de propostas de intervenção. Trabalhamos na construção de soluções ajustadas às prioridades de cada organização, considerando a viabilidade, os recursos e os resultados pretendidos.",
      },
      {
        title: "Planeamento, Gestão e Coordenação",
        text: "Asseguramos o planeamento e a coordenação de projectos e programas, definindo actividades, cronogramas, responsabilidades e mecanismos de execução. Acompanhamos os processos de implementação, promovendo uma gestão organizada dos recursos e garantindo o alinhamento entre as actividades e os objectivos estabelecidos.",
      },
      {
        title: "Parcerias e Articulação Institucional",
        text: "Promovemos a identificação, mobilização e articulação de parceiros estratégicos para o desenvolvimento e implementação de projectos e programas. Facilitamos a cooperação entre instituições públicas, organizações privadas, parceiros de desenvolvimento e outros intervenientes, criando oportunidades para iniciativas conjuntas.",
      },
      {
        title: "Monitorização, Avaliação e Resultados",
        text: "Desenvolvemos mecanismos de acompanhamento e avaliação que permitem analisar o progresso, medir resultados e identificar oportunidades de melhoria durante a execução dos projectos. Elaboramos relatórios técnicos e de desempenho que apoiam a tomada de decisões, a transparência e a avaliação do impacto das iniciativas.",
      },
    ],
  },
};
