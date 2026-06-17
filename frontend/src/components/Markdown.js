import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import rehypeHighlight from 'rehype-highlight';
import 'highlight.js/styles/github-dark.css';
import { CodeBlock } from '@/components/CodeBlock';

function extractText(children) {
  if (children == null) return '';
  if (typeof children === 'string') return children;
  if (Array.isArray(children)) return children.map(extractText).join('');
  if (children.props?.children) return extractText(children.props.children);
  return '';
}

// Defined OUTSIDE Markdown so React reconciles cleanly across renders
// (fixes react/no-unstable-nested-components perf issue).
function PreBlock({ children }) {
  const codeEl = Array.isArray(children) ? children[0] : children;
  const codeProps = codeEl?.props || {};
  const className = codeProps.className || '';
  const langMatch = className.match(/language-([\w-]+)/);
  const lang = langMatch ? langMatch[1] : '';
  const rawCode = extractText(codeProps.children);
  return <CodeBlock language={lang} code={rawCode} className={className} />;
}

function MdAnchor(props) {
  return <a target="_blank" rel="noopener noreferrer" {...props} />;
}

const MD_COMPONENTS = { pre: PreBlock, a: MdAnchor };

export function Markdown({ content }) {
  return (
    <div className="bm-md">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        rehypePlugins={[rehypeHighlight]}
        components={MD_COMPONENTS}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
}
