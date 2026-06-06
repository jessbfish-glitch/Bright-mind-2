import { useState } from 'react';
import { Copy, Check } from 'lucide-react';
import { toast } from 'sonner';

export function CodeBlock({ language, code, className }) {
  const [copied, setCopied] = useState(false);
  const onCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      toast.success('Copied to clipboard');
      setTimeout(() => setCopied(false), 1400);
    } catch {
      toast.error('Could not copy');
    }
  };
  return (
    <div className="rounded-xl border border-[hsl(var(--gold))]/30 bg-[#0A0A0A] overflow-hidden my-2 shadow-lg shadow-black/20">
      <div className="flex items-center justify-between px-3 py-1.5 bg-black/70 border-b border-[hsl(var(--gold))]/20">
        <span className="text-[11px] uppercase tracking-[0.16em] text-[hsl(var(--gold-light))]">{language || 'code'}</span>
        <button
          onClick={onCopy}
          className="inline-flex items-center gap-1 text-xs text-[hsl(var(--gold-light))] hover:text-white transition-colors"
          data-testid="codeblock-copy-button"
        >
          {copied ? <><Check className="h-3.5 w-3.5" /> Copied</> : <><Copy className="h-3.5 w-3.5" /> Copy</>}
        </button>
      </div>
      <pre className="m-0 p-3 overflow-auto text-sm leading-relaxed">
        <code className={className}>{code}</code>
      </pre>
    </div>
  );
}
