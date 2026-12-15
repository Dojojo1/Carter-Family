import { addMovement, setInventory } from '@/app/gestion/stock-actions';
import { ActionForm } from '@/components/gestion/ActionForm';
import { Field, Help, Select } from '@/components/gestion/bits';
import { DateTimeField } from '@/components/gestion/DateTimeField';
import { Section } from '@/components/gestion/Panel';
import { inputClass } from '@/components/gestion/styles';
import { requireDatabase } from '@/server/session';
import type { Item, Warehouse } from '@/server/stock';
import { toParisInput } from '@/server/week';

/** Ce que le bot n'a pas vu : un mouvement oublié, ou un inventaire qui corrige le stock. */
export async function ManualEntry({
  items,
  warehouses,
}: {
  items: Item[];
  warehouses: Warehouse[];
}) {
  const members = await requireDatabase().member.findMany({
    where: { status: { not: 'LEFT' } },
    orderBy: { rpName: 'asc' },
    select: { id: true, rpName: true },
  });
  const itemOptions = items.map((i) => ({ value: i.id, label: i.name }));
  const warehouseOptions = warehouses.map((w) => ({ value: w.id, label: w.name }));
  return (
    <Section title="Ajouter à la main">
      <Help>
        Pour un retrait ou dépôt que le bot n’a pas vu. Pour recompter un entrepôt, utilise
        l’inventaire : tu indiques ce qu’il y a vraiment, l’écart est corrigé tout seul.
      </Help>
      <div className="grid gap-6 xl:grid-cols-2">
        <ActionForm
          action={addMovement}
          title="Mouvement manqué par le bot"
          submit="Ajouter le mouvement"
          success="Mouvement ajouté."
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Membre">
              <Select
                name="memberId"
                required
                placeholder="—"
                options={members.map((m) => ({ value: m.id, label: m.rpName }))}
              />
            </Field>
            <Field label="Mouvement">
              <Select
                name="kind"
                options={[
                  { value: 'WITHDRAW', label: 'A retiré' },
                  { value: 'DEPOSIT', label: 'A déposé' },
                ]}
              />
            </Field>
            <Field label="Quantité">
              <input name="quantity" type="number" min={1} required className={inputClass} />
            </Field>
            <Field label="Objet">
              <Select name="itemId" required placeholder="—" options={itemOptions} />
            </Field>
            <Field label="Entrepôt">
              <Select name="warehouseId" required placeholder="—" options={warehouseOptions} />
            </Field>
            <Field label="Quand">
              <DateTimeField name="at" required defaultValue={toParisInput(new Date())} />
            </Field>
          </div>
        </ActionForm>
        <ActionForm
          action={setInventory}
          title="Inventaire (recompter)"
          submit="Corriger le stock"
          success="Stock corrigé."
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Entrepôt">
              <Select name="warehouseId" required placeholder="—" options={warehouseOptions} />
            </Field>
            <Field label="Objet">
              <Select name="itemId" required placeholder="—" options={itemOptions} />
            </Field>
            <Field label="Quantité réellement présente">
              <input name="count" type="number" min={0} required className={inputClass} />
            </Field>
          </div>
        </ActionForm>
      </div>
    </Section>
  );
}
