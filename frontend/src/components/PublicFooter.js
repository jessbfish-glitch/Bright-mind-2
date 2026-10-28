import { Link } from 'react-router-dom';

// Minimal public-page footer — exactly 4 links, per spec. Rendered on every
// logged-out/public page (auth, privacy, terms, help).
export function PublicFooter() {
  return (
    <footer className="w-full py-6 px-6 text-center text-xs text-muted-foreground border-t border-border" data-testid="public-footer">
      <nav className="flex items-center justify-center gap-5 flex-wrap">
        <Link to="/privacy" className="hover:text-foreground underline-offset-2 hover:underline" data-testid="footer-link-privacy">Privacy</Link>
        <Link to="/terms" className="hover:text-foreground underline-offset-2 hover:underline" data-testid="footer-link-terms">Terms</Link>
        <a href="mailto:support@brightmind.dev" className="hover:text-foreground underline-offset-2 hover:underline" data-testid="footer-link-contact">Contact</a>
        <Link to="/delete-account" className="hover:text-foreground underline-offset-2 hover:underline" data-testid="footer-link-delete-account">Delete my account</Link>
      </nav>
    </footer>
  );
}

export default PublicFooter;
