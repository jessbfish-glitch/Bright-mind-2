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

// Crisis/phone numbers (988, 911, formatted 10-digit hotlines like the
// National Domestic Violence Hotline's 1-800-799-7233) sometimes show up as
// bare digits inside AI-generated guidance text. remark-gfm autolinks plain
// URLs already, but it does not autolink phone numbers — so without this,
// a crisis number can render as inert text a reader can't tap. This wraps
// only digit sequences that look like a phone number into a real tel: link,
// leaving every other character of the text untouched.
const PHONE_RE = /(?<![\d\w])((?:1[-.\s]?)?\(?800\)?[-.\s]?799[-.\s]?7233)(?![\d\w])|(?<![\d\w])(988)(?![\d\w])|(?<![\d\w])(911)(?![\d\w])/g;

function linkifyPhoneNumbers(text) {
  if (!text) return text;
  return text.replace(PHONE_RE, (match, ndvh, nine88, nine11) => {
    if (ndvh) return `[${ndvh}](tel:${ndvh.replace(/\D/g, '')})`;
    if (nine88) return '[988](tel:988)';
    if (nine11) return '[911](tel:911)';
    return match;
  });
}

// Avoid touching code — split on fenced blocks first, then inline code spans,
// and only linkify the plain-prose segments in between.
function linkifyOutsideCode(content) {
  if (!content) return content;
  return content
    .split(/(```[\s\S]*?```)/g)
    .map((chunk, i) => {
      if (i % 2 === 1) return chunk; // fenced code block — leave verbatim
      return chunk
        .split(/(`[^`]*`)/g)
        .map((piece, j) => (j % 2 === 1 ? piece : linkifyPhoneNumbers(piece)))
        .join('');
    })
    .join('');
}

export function Markdown({ content }) {
  return (
    <div className="bm-md">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        rehypePlugins={[rehypeHighlight]}
        components={MD_COMPONENTS}
      >
        {linkifyOutsideCode(content)}
      </ReactMarkdown>
    </div>
  );
}
