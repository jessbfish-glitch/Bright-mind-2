/**
 * ProductsPage (Skin Studio) — "My Products": a running shelf of what you
 * actually use. Simple add/list/delete, cloud-synced via /api/skin/products.
 */
import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Package, Plus, Trash2, Loader2 } from 'lucide-react';
import ThemedStudioShell from '@/components/ThemedStudioShell';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { SkinAPI } from '@/lib/api';
import { logSwallowed } from '@/lib/devlog';

const CATEGORIES = ['Cleanser', 'Toner', 'Serum', 'Moisturizer', 'SPF', 'Treatment', 'Mask', 'Other'];

export default function SkinProductsPage() {
  const [loading, setLoading] = useState(true);
  const [products, setProducts] = useState([]);
  const [name, setName] = useState('');
  const [category, setCategory] = useState('');
  const [notes, setNotes] = useState('');
  const [adding, setAdding] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const { data } = await SkinAPI.products.list();
      setProducts(data.products || []);
    } catch (err) {
      logSwallowed('SkinProductsPage: load', err);
      toast.error('Could not load your products');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const addProduct = async () => {
    if (!name.trim()) { toast.error('Give the product a name first'); return; }
    setAdding(true);
    try {
      const { data } = await SkinAPI.products.add({ name: name.trim(), category: category || null, notes: notes.trim() });
      setProducts((prev) => [data, ...prev]);
      setName(''); setCategory(''); setNotes('');
      toast.success('Added to your shelf');
    } catch (e) {
      toast.error(e?.response?.data?.detail || 'Could not add');
    } finally {
      setAdding(false);
    }
  };

  const removeProduct = async (id) => {
    try {
      await SkinAPI.products.remove(id);
      setProducts((prev) => prev.filter((p) => p.id !== id));
    } catch {
      toast.error('Could not remove');
    }
  };

  return (
    <ThemedStudioShell slug="skinstudio/products" backTo="/studio/skinstudio" backLabel="Skin Studio" testId="skin-products-page">
      <Card className="mt-4 magical-card" data-testid="skin-products-add-card">
        <CardHeader className="pb-2">
          <CardTitle className="flex items-center gap-2 text-lg"><Package className="h-4 w-4" /> Add a product</CardTitle>
          <CardDescription>Whatever's actually in your bathroom right now.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <Label className="text-[11px] uppercase tracking-wider">Product name</Label>
              <Input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. CeraVe Foaming Cleanser"
                onKeyDown={(e) => { if (e.key === 'Enter') addProduct(); }}
                data-testid="skin-product-name-input"
              />
            </div>
            <div>
              <Label className="text-[11px] uppercase tracking-wider">Category</Label>
              <Select value={category} onValueChange={setCategory}>
                <SelectTrigger data-testid="skin-product-category-select"><SelectValue placeholder="Pick one (optional)" /></SelectTrigger>
                <SelectContent>
                  {CATEGORIES.map((c) => <SelectItem key={c} value={c} data-testid={`skin-product-category-${c.toLowerCase()}`}>{c}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div>
            <Label className="text-[11px] uppercase tracking-wider">Notes (optional)</Label>
            <Input
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. AM only, makes skin tingle a little"
              onKeyDown={(e) => { if (e.key === 'Enter') addProduct(); }}
              data-testid="skin-product-notes-input"
            />
          </div>
          <Button disabled={adding || !name.trim()} onClick={addProduct} className="w-full magical-btn" data-testid="skin-product-add-button">
            {adding ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Plus className="h-4 w-4 mr-2" />}
            Add to my shelf
          </Button>
        </CardContent>
      </Card>

      <Card className="mt-4" data-testid="skin-products-list-card">
        <CardHeader className="pb-2">
          <CardTitle className="text-base">My shelf {products.length > 0 ? `(${products.length})` : ''}</CardTitle>
        </CardHeader>
        <CardContent>
          {loading && (
            <div className="flex items-center justify-center py-10 text-muted-foreground" data-testid="skin-products-loading">
              <Loader2 className="h-4 w-4 animate-spin mr-2" /> Loading…
            </div>
          )}
          {!loading && products.length === 0 && (
            <div className="text-center py-10 text-sm text-muted-foreground" data-testid="skin-products-empty">
              Nothing on your shelf yet — add the first product above.
            </div>
          )}
          {!loading && products.length > 0 && (
            <div className="space-y-2">
              {products.map((p) => (
                <div
                  key={p.id}
                  className="flex items-start justify-between gap-2 rounded-xl border p-3"
                  style={{ borderColor: 'var(--studio-border, hsl(var(--border)))' }}
                  data-testid={`skin-product-row-${p.id}`}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="text-sm font-medium">{p.name}</p>
                      {p.category && <Badge variant="outline" className="text-[10px]">{p.category}</Badge>}
                    </div>
                    {p.notes && <p className="text-xs text-muted-foreground mt-0.5">{p.notes}</p>}
                  </div>
                  <Button
                    size="icon" variant="outline" className="h-8 w-8 shrink-0 text-destructive hover:bg-destructive/10"
                    onClick={() => removeProduct(p.id)}
                    aria-label={`Remove ${p.name}`}
                    data-testid={`skin-product-remove-${p.id}`}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </ThemedStudioShell>
  );
}
