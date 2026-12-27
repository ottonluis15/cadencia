import { useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Download,
  Dumbbell,
  FileSpreadsheet,
  History,
  ListChecks,
  Play,
  Timer,
} from 'lucide-react';
import styles from './HelpPage.module.css';

const STEPS = [
  {
    icon: FileSpreadsheet,
    title: 'Importar a planilha',
    body: 'Na aba Exercícios, toque em Importar planilha e escolha o arquivo .xlsx no seu aparelho. A leitura roda localmente e leva poucos segundos.',
  },
  {
    icon: ListChecks,
    title: 'Criar ou escolher exercícios',
    body: 'Use a busca e os filtros combinados para encontrar exercícios. Você também pode criar os seus, definindo se são por repetições ou por tempo.',
  },
  {
    icon: Dumbbell,
    title: 'Montar um treino e escolher os dias',
    body: 'Na aba Treinos, clique em Novo treino, dê um nome, marque os dias da semana (ou deixe em branco para aparecer todos os dias) e adicione os exercícios.',
  },
  {
    icon: Play,
    title: 'Iniciar e concluir séries',
    body: 'Toque em Iniciar no treino do dia. Em exercícios por tempo, use o cronômetro antes de concluir. Ao terminar a série, toque em Concluir série.',
  },
  {
    icon: Timer,
    title: 'Usar o descanso',
    body: 'Entre as séries, o anel amarelo mostra o tempo restante. Você pode pausar, ajustar em 15 segundos para mais ou menos, ou pular para a próxima série.',
  },
  {
    icon: History,
    title: 'Ver o histórico',
    body: 'Depois da última série, o treino é salvo automaticamente na aba Histórico com a data, o tempo levado e uma cópia fixa dos exercícios.',
  },
  {
    icon: Download,
    title: 'Fazer backup',
    body: 'Em Perfil, use Exportar backup para gerar um arquivo JSON com tudo o que você cadastrou e concluiu. Use Importar backup para restaurar em outro aparelho.',
  },
];

const FAQS = [
  {
    question: 'Onde ficam meus dados?',
    answer:
      'Tudo fica salvo localmente no próprio navegador do seu celular ou computador, usando IndexedDB. Não há conta, servidor ou envio de dados para terceiros.',
  },
  {
    question: 'Como passo para outro celular?',
    answer:
      'No aparelho antigo, abra Perfil e toque em Exportar backup. Envie o arquivo JSON gerado para o novo aparelho e importe pela opção Importar backup.',
  },
  {
    question: 'O que acontece se eu não marcar dias?',
    answer:
      'Um treino sem nenhum dia da semana marcado aparece em todos os dias do calendário semanal.',
  },
  {
    question: 'Funciona sem internet?',
    answer:
      'Sim. Depois do primeiro acesso, o aplicativo funciona offline e pode ser instalado na tela inicial. Apenas miniaturas e vídeos do YouTube exigem conexão.',
  },
  {
    question: 'Como adiciono um vídeo?',
    answer:
      'Abra os detalhes de um exercício ou clique em Editar. Cole um link do YouTube (youtu.be, watch?v= ou /shorts/) nos campos de demonstração ou explicação.',
  },
  {
    question: 'Posso editar um exercício importado?',
    answer:
      'Sim. Ao salvar uma edição, o exercício fica marcado como editado por você. Reimportar a planilha depois não sobrescreve suas alterações.',
  },
  {
    question: 'Por que um nome está em inglês?',
    answer:
      'A tradução dos nomes usa um glossário offline para manter frases naturais. Quando não há tradução segura para algum termo, o nome original é mantido em inglês para evitar frases sem sentido. A busca encontra tanto o nome em português quanto o original.',
  },
];

export function HelpPage() {
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <h1 className={styles.title}>Ajuda</h1>
      </header>

      <section className={styles.section} aria-labelledby="passo-a-passo-title">
        <h2 id="passo-a-passo-title" className={styles.sectionTitle}>
          Como usar o Cadência
        </h2>
        <ol className={styles.stepList}>
          {STEPS.map(({ icon: Icon, title, body }, index) => (
            <li key={title} className={styles.stepRow}>
              <div className={styles.stepNumber} aria-hidden="true">
                <span className="tabular">{index + 1}</span>
              </div>
              <div className={styles.stepContent}>
                <div className={styles.stepTitleRow}>
                  <Icon size={20} className={styles.stepIcon} aria-hidden="true" />
                  <h3 className={styles.stepTitle}>{title}</h3>
                </div>
                <p className={styles.stepBody}>{body}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section className={styles.section} aria-labelledby="faq-title">
        <h2 id="faq-title" className={styles.sectionTitle}>
          Perguntas frequentes
        </h2>
        <div className={styles.faqList}>
          {FAQS.map((item, idx) => {
            const isOpen = openFaq === idx;
            const panelId = `faq-panel-${idx}`;
            return (
              <div key={item.question} className={styles.faqItem}>
                <button
                  type="button"
                  className={styles.faqTrigger}
                  aria-expanded={isOpen}
                  aria-controls={panelId}
                  onClick={() => setOpenFaq(isOpen ? null : idx)}
                >
                  <span>{item.question}</span>
                  {isOpen ? (
                    <ChevronUp size={20} aria-hidden="true" />
                  ) : (
                    <ChevronDown size={20} aria-hidden="true" />
                  )}
                </button>
                {isOpen ? (
                  <div id={panelId} className={styles.faqPanel}>
                    <p>{item.answer}</p>
                  </div>
                ) : null}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
