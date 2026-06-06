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
    <div className="rounded-xl border border-border bg-[#0B1220] overflow-hidden my-2">
      <div className="flex items-center justify-between px-3 py-1.5 bg-black/40">
        <span className="text-[11px] uppercase tracking-wider text-[#9FB0C6]">{language || 'code'}</span>
        <button
          onClick={onCopy}
          className="inline-flex items-center gap-1 text-xs text-[#9FB0C6] hover:text-white"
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
