import React from 'react';
import ReactMarkdown from 'react-markdown';
import CodeBlock from './CodeBlock.tsx';

interface MarkdownRendererProps {
  content: string;
}

export default function MarkdownRenderer({ content }: MarkdownRendererProps) {
  return (
    <div className="prose dark:prose-invert max-w-none text-sm text-foreground/90 leading-relaxed space-y-4">
      <ReactMarkdown
        components={{
          // Render headers with clear sizes and margins
          h1: ({ children }) => <h1 className="text-xl font-bold border-b pb-1 mt-4 mb-2">{children}</h1>,
          h2: ({ children }) => <h2 className="text-lg font-bold mt-4 mb-2">{children}</h2>,
          h3: ({ children }) => <h3 className="text-base font-bold mt-3 mb-1.5">{children}</h3>,
          
          // Render lists with standard spacing and indicators
          ul: ({ children }) => <ul className="list-disc pl-5 my-2 space-y-1">{children}</ul>,
          ol: ({ children }) => <ol className="list-decimal pl-5 my-2 space-y-1">{children}</ol>,
          li: ({ children }) => <li className="my-0.5">{children}</li>,
          
          // Render formatting tags
          p: ({ children }) => <p className="mb-2.5 last:mb-0">{children}</p>,
          a: ({ href, children }) => (
            <a href={href} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">
              {children}
            </a>
          ),

          // Render code segments
          code({ className, children, ...props }) {
            const match = /language-(\w+)/.exec(className || '');
            const isBlockCode = !!match;

            if (isBlockCode) {
              return (
                <CodeBlock
                  language={match[1]}
                  value={String(children).replace(/\n$/, '')}
                />
              );
            }

            return (
              <code 
                className="bg-muted px-1.5 py-0.5 rounded border font-mono text-[13px] font-semibold text-indigo-500 dark:text-indigo-400 select-all" 
                {...props}
              >
                {children}
              </code>
            );
          }
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
}
