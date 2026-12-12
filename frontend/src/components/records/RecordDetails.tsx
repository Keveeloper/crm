import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { Section } from '@/components/PageHeader'
import { fmtDateTime, fmtDay, fmtMoney } from '@/lib/format'
import { RELATED_TYPE_LABELS } from '@/lib/labels'
import type { RelatedType } from '@/types/api'
import type { FieldDef, FieldSection } from './fields'

type AnyRecord = Record<string, unknown> & {
  owner?: { name: string } | null
  account?: { id: string; name: string } | null
  contact?: { id: string; name: string } | null
  priceBook?: { id: string; name: string } | null
}

/** Valor legible de un campo. */
function fieldValue(field: FieldDef, record: AnyRecord): ReactNode {
  const value = record[field.key]
  if (field.type === 'user') return record.owner?.name ?? 'Sin asignar'
  if (field.type === 'account') {
    return record.account ? (
      <Link to={`/accounts/${record.account.id}`} className="font-semibold text-brand hover:underline">
        {record.account.name}
      </Link>
    ) : null
  }
  if (field.type === 'contact') {
    return record.contact ? (
      <Link to={`/contacts/${record.contact.id}`} className="font-semibold text-brand hover:underline">
        {record.contact.name}
      </Link>
    ) : null
  }
  if (field.type === 'pricebook') {
    return record.priceBook ? (
      <Link to={`/pricebooks/${record.priceBook.id}`} className="font-semibold text-brand hover:underline">
        {record.priceBook.name}
      </Link>
    ) : (
      'Precios base'
    )
  }
  if (field.type === 'related') {
    return record.relatedId ? (
      <>
        <span className="text-muted-foreground">{RELATED_TYPE_LABELS[record.relatedType as RelatedType]} · </span>
        <Link to={`/${record.relatedType}/${record.relatedId}`} className="font-semibold text-brand hover:underline">
          {(record.relatedName as string) ?? 'Ver registro'}
        </Link>
      </>
    ) : null
  }
  if (field.type === 'checkbox') return value ? '✅' : '❌'
  if (value === null || value === undefined || value === '') return null
  if (field.type === 'select') return field.options?.find((o) => o.value === value)?.label ?? String(value)
  if (field.type === 'money') return fmtMoney(value as number)
  if (field.type === 'number') return `${value}${field.suffix ?? ''}`
  if (field.type === 'date') return fmtDay(value as string)
  if (field.type === 'datetime') return fmtDateTime(value as string)
  if (field.type === 'email') {
    return <a href={`mailto:${value}`} className="text-brand hover:underline">{String(value)}</a>
  }
  if (field.type === 'tel') {
    return <a href={`tel:${value}`} className="text-brand hover:underline">{String(value)}</a>
  }
  if (field.type === 'url' || field.key === 'website' || (field.key === 'location' && /^https?:\/\//.test(value as string))) {
    const href = String(value).startsWith('http') ? String(value) : `https://${value}`
    return (
      <a href={href} target="_blank" rel="noreferrer" className="break-all text-brand hover:underline">
        {field.key === 'driveFolderUrl' ? 'Abrir carpeta en Drive' : String(value)}
      </a>
    )
  }
  return <span className="whitespace-pre-wrap">{String(value)}</span>
}

/** Secciones de detalle de un registro, en dos columnas, como la vista de registro de Salesforce. */
export function RecordDetails({ sections, record }: { sections: FieldSection[]; record: AnyRecord }) {
  return (
    <Section title="Detalles">
      <div className="flex flex-col gap-5 px-5 pb-5">
        {sections.map((section) => (
          <div key={section.title}>
            <h3 className="mb-2 text-[13px] font-bold tracking-wide text-muted-foreground uppercase">{section.title}</h3>
            <dl className="grid grid-cols-1 gap-x-6 gap-y-3 sm:grid-cols-2">
              {section.fields.map((field) => (
                <div
                  key={field.key}
                  className={`border-b border-[#F0F1F4] pb-2 ${field.wide || field.type === 'textarea' ? 'sm:col-span-2' : ''}`}
                >
                  <dt className="text-xs font-medium text-muted-foreground">{field.label}</dt>
                  <dd className="mt-0.5 min-h-5">{fieldValue(field, record) ?? <span className="text-[#9CA3AF]">—</span>}</dd>
                </div>
              ))}
            </dl>
          </div>
        ))}
      </div>
    </Section>
  )
}

