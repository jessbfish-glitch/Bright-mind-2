import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import rehypeHighlight from 'rehype-highlight';
import 'highlight.js/styles/github-dark.css';
import { CodeBlock } from '@/components/CodeBlock';

export function Markdown({ content }) {
  return (
    <div className="bm-md">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        rehypePlugins={[rehypeHighlight]}
        components={{
          pre: ({ node, children, ...props }) => {
            // children is a <code> element; extract its text & lang class
            const codeEl = Array.isArray(children) ? children[0] : children;
            const codeProps = codeEl?.props || {};
            const className = codeProps.className || '';
            const langMatch = className.match(/language-([\w-]+)/);
            const lang = langMatch ? langMatch[1] : '';
            const rawCode = extractText(codeProps.children);
            return <CodeBlock language={lang} code={rawCode} className={className} />;
          },
          a: ({ node, ...props }) => (
            <a target="_blank" rel="noopener noreferrer" {...props} />
          ),
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
}

function extractText(children) {
  if (children == null) return '';
  if (typeof children === 'string') return children;
  if (Array.isArray(children)) return children.map(extractText).join('');
  if (children.props?.children) return extractText(children.props.children);
  return '';
}
