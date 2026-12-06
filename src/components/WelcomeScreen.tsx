import React from 'react';
import { Code2, Calculator, Terminal, Cpu, ArrowUpRight } from 'lucide-react';
import { NovaLogo } from './NovaLogo.tsx';

interface WelcomeScreenProps {
  onSelectPrompt: (prompt: string) => void;
  disabled?: boolean;
}

interface SuggestedPrompt {
  title: string;
  description: string;
  prompt: string;
  icon: React.FC<{ className?: string }>;
}

const SUGGESTED_PROMPTS: SuggestedPrompt[] = [
  {
    title: 'Explain a programming concept.',
    description: 'Learn recursion, closures, or asynchronous programming step by step.',
    prompt: 'Explain a programming concept such as recursion with clear examples.',
    icon: Code2,
  },
  {
    title: 'Help me solve a mathematical problem.',
    description: 'Work through algebra, calculus, or probability with structured steps.',
    prompt: 'Help me solve a mathematical problem step by step: find the derivative of f(x) = 3x^3 - 5x^2 + 2x - 7.',
    icon: Calculator,
  },
  {
    title: 'Write a Python program.',
    description: 'Generate clean, well-commented Python code with usage examples.',
    prompt: 'Write a Python program to check if a string is a palindrome and explain how it works.',
    icon: Terminal,
  },
  {
    title: 'Explain artificial intelligence.',
    description: 'Understand how machine learning, neural networks, and LLMs work.',
    prompt: 'Explain artificial intelligence, machine learning, and how large language models work in simple terms.',
    icon: Cpu,
  },
];

export const WelcomeScreen: React.FC<WelcomeScreenProps> = ({ onSelectPrompt, disabled = false }) => {
  return (
    <div className="flex flex-col items-center justify-center min-h-full px-4 sm:px-6 py-12 sm:py-16">
      <div className="w-full max-w-2xl mx-auto text-center">
        <div className="inline-flex mb-6 p-1 rounded-2xl ring-1 ring-blue-600/15 dark:ring-blue-400/20 bg-blue-50/50 dark:bg-blue-950/20">
          <NovaLogo className="w-12 h-12 rounded-xl shadow-xs" />
        </div>

        <h1 className="text-3xl sm:text-[38px] font-bold tracking-[-0.025em] leading-[1.15] text-slate-900 dark:text-white text-balance">
          Hello! How can I help you today?
        </h1>
        <p className="mt-3 text-[15px] sm:text-base text-slate-500 dark:text-slate-400 max-w-md mx-auto leading-relaxed">
          Ask me anything. Let&apos;s explore ideas together.
        </p>

        <div className="mt-9 sm:mt-11 grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-left">
          {SUGGESTED_PROMPTS.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.title}
                type="button"
                disabled={disabled}
                onClick={() => onSelectPrompt(item.prompt)}
                className="group flex flex-col justify-between p-4 sm:p-5 rounded-xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900/80 hover:border-slate-300 dark:hover:border-slate-700 hover:shadow-[0_2px_8px_rgba(15,23,42,0.05)] dark:hover:bg-slate-800/75 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="inline-flex items-center justify-center w-9 h-9 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 group-hover:bg-blue-50 dark:group-hover:bg-blue-950/60 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors shrink-0">
                    <Icon className="w-4 h-4" />
                  </div>
                  <ArrowUpRight className="w-4 h-4 text-slate-300 dark:text-slate-600 group-hover:text-blue-600 dark:group-hover:text-blue-400 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all duration-150 shrink-0" />
                </div>

                <div className="mt-4">
                  <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {item.title}
                  </div>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                    {item.description}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
